'use strict';
// App Factory · formulario público.
// - Borrador en IndexedDB («af-borrador»): respuestas, audios (Blob) e idCliente, guardado en cada cambio.
// - Envío en una sola cola: POST /tickets y después un POST por audio pendiente.
//   Cada POST /tickets repetido (mismo idCliente) devuelve el mismo ticket con un token NUEVO que invalida
//   el anterior, así que nunca hay dos envíos a la vez (ni en esta pestaña ni entre pestañas, con Web Locks)
//   y siempre se guarda el token de la última respuesta.
// - Sin red o con 5xx: mensaje de «guardada» y reintentos con «online», al abrir la página y a los 30 s, 2 min y 10 min.

(function () {
  const { t } = window.AF;
  const $ = (s, r = document) => r.querySelector(s);

  // Identificadores exactos de app-factory/validar.js (OPCIONES y PREGUNTAS_AUDIO).
  const PREGUNTAS = [
    { clave: 'tipo', tipo: 'chips', multi: true, opciones: ['app', 'web', 'tienda', 'negocio', 'marca', 'concepto', 'otro'] },
    { clave: 'problema', tipo: 'abierta' },
    { clave: 'funciones', tipo: 'abierta' },
    { clave: 'publico', tipo: 'abierta' },
    { clave: 'paises', tipo: 'paises' },
    { clave: 'pagos', tipo: 'chips', multi: false, opciones: ['un_pais', 'varios_paises', 'todavia_no', 'no_se'] },
    { clave: 'alojamiento', tipo: 'chips', multi: false, opciones: ['forzinova', 'propio', 'aconsejar'] },
    { clave: 'presupuesto', tipo: 'chips', multi: false, opciones: ['<1000', '1000-3000', '3000-8000', '8000-20000', '>20000', 'no_se'] },
    { clave: 'plazo', tipo: 'chips', multi: false, opciones: ['urgente', '1-3m', '3-6m', 'sin_prisa'] },
    { clave: 'contacto', tipo: 'contacto' },
  ];
  const PREGUNTAS_AUDIO = ['problema', 'funciones', 'publico'];
  const MAX_TEXTO = 4000;
  const PAISES = { min: 1, max: 12, largoMin: 2, largoMax: 40 };
  const MAX_AUDIO_S = 180;
  const MAX_BYTES = 8 * 1024 * 1024;
  const ALIAS_TIPO = {
    'audio/x-m4a': 'audio/mp4', 'audio/m4a': 'audio/mp4', 'video/mp4': 'audio/mp4',
    'video/webm': 'audio/webm', 'audio/x-wav': 'audio/wav', 'audio/wave': 'audio/wav', 'audio/vnd.wave': 'audio/wav',
    'audio/mp3': 'audio/mpeg', 'audio/x-mpeg': 'audio/mpeg', 'audio/x-mp3': 'audio/mpeg', 'application/ogg': 'audio/ogg',
  };
  const POR_EXTENSION = { webm: 'audio/webm', ogg: 'audio/ogg', oga: 'audio/ogg', opus: 'audio/ogg', m4a: 'audio/mp4', mp4: 'audio/mp4', mp3: 'audio/mpeg', wav: 'audio/wav' };
  const ESPERAS = [30e3, 120e3, 600e3]; // 30 s, 2 min y 10 min (después, cada 10 min)
  const PASO_DE_ERROR = { tipo: 0, problema: 1, funciones: 2, publico: 3, paises: 4, pagos: 5, alojamiento: 6, presupuesto: 7, plazo: 8,
    nombre: 9, correo: 9, whatsapp: 9, pais: 9, zonaHoraria: 9, consentimiento: 9 };
  const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  // Valores de los países sugeridos (en español; en inglés solo cambia la etiqueta, por posición).
  const PAISES_ES = 'Venezuela|Colombia|México|España|EE. UU.|Latinoamérica|Europa|Todo el mundo'.split('|');

  // ───────────── IndexedDB ─────────────
  // Solo se pasa a «memoria» si IndexedDB no se puede ABRIR (modo privado, navegador sin soporte).
  // Un fallo de escritura (p. ej. QuotaExceededError) se devuelve al que llama: IndexedDB sigue siendo la fuente
  // y lo que ya estaba guardado no se pierde.
  const BD = (() => {
    const memoria = new Map();
    let soloMemoria = false;
    let abierta = null;
    function abrir() {
      if (!abierta) {
        abierta = new Promise((ok, mal) => {
          if (!window.indexedDB) { mal(new Error('sin indexedDB')); return; }
          let r;
          try { r = indexedDB.open('af-borrador', 1); } catch (e) { mal(e); return; }
          r.onupgradeneeded = () => r.result.createObjectStore('datos');
          r.onsuccess = () => ok(r.result);
          r.onerror = () => mal(r.error);
          r.onblocked = () => mal(new Error('bloqueada'));
        });
      }
      return abierta;
    }
    async function base() {
      if (soloMemoria) return null;
      try { return await abrir(); } catch (e) { soloMemoria = true; return null; }
    }
    function tx(db, modo, fn) {
      return new Promise((ok, mal) => {
        let t;
        let req;
        try {
          t = db.transaction('datos', modo);
          req = fn(t.objectStore('datos'));
        } catch (e) {
          try { if (t) t.abort(); } catch (e2) { /* ya cerrada */ }
          mal(e);
          return;
        }
        t.oncomplete = () => ok(req ? req.result : undefined);
        t.onerror = () => mal(t.error);
        t.onabort = () => mal(t.error || new DOMException('Transacción abortada', 'AbortError'));
      });
    }
    return {
      disponible: () => !soloMemoria,
      async leer(k) {
        const db = await base();
        if (!db) return memoria.get(k);
        try { return await tx(db, 'readonly', (st) => st.get(k)); } catch (e) { return undefined; }
      },
      async escribir(k, v) { // los errores de escritura se propagan
        const db = await base();
        if (!db) { memoria.set(k, v); return; }
        await tx(db, 'readwrite', (st) => st.put(v, k));
      },
      async borrar(k) {
        memoria.delete(k);
        const db = await base();
        if (db) await tx(db, 'readwrite', (st) => st.delete(k));
      },
      async vaciar() {
        memoria.clear();
        const db = await base();
        if (db) await tx(db, 'readwrite', (st) => st.clear());
      },
    };
  })();

  // ───────────── ideas ya enviadas (marca persistente por idCliente, compartida entre pestañas) ─────────────
  const CLAVE_ENVIADOS = 'af-enviados';
  function enviados() {
    try { const o = JSON.parse(localStorage.getItem(CLAVE_ENVIADOS) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; }
  }
  function enviado(idCliente) {
    const e = idCliente ? enviados()[idCliente] : null;
    return e && typeof e.id === 'string' ? e : null;
  }
  function marcarEnviado(idCliente, id, token) {
    const o = enviados();
    o[idCliente] = { idCliente, id, token: token || null, fecha: new Date().toISOString() };
    const claves = Object.keys(o).sort((x, y) => (o[x].fecha < o[y].fecha ? 1 : -1)).slice(0, 20);
    const recorte = {};
    claves.forEach((k) => { recorte[k] = o[k]; });
    try { localStorage.setItem(CLAVE_ENVIADOS, JSON.stringify(recorte)); } catch (e) { /* sin localStorage */ }
  }

  // fetch con tiempo máximo: al agotarse se aborta y cuenta como error de red.
  const TIEMPO_TICKET = 20e3;
  const TIEMPO_AUDIO = 120e3;
  async function pedir(url, opciones, ms) {
    const ctl = new AbortController();
    const tope = setTimeout(() => ctl.abort(), ms);
    try {
      return await fetch(url, { ...opciones, signal: ctl.signal, cache: 'no-store', referrerPolicy: 'no-referrer' });
    } finally {
      clearTimeout(tope);
    }
  }

  // ───────────── estado ─────────────
  let b = null; // borrador en memoria (copia de lo guardado)
  const audios = {}; // pregunta → { blob, tipo, dur, nombre }
  let paso = 0;
  let reparar = null; // pregunta cuyo audio hay que rehacer tras un 413/415
  let grab = null; // grabación en curso
  let urlAudio = null;
  let envioEnCurso = null;
  let temporizador = null;
  let cuentaAtras = null;
  let fallosSesion = 0;
  let confirmarBorrado = false;

  function uuid() {
    if (window.crypto && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
    const a = crypto.getRandomValues(new Uint8Array(16));
    a[6] = (a[6] & 0x0f) | 0x40; a[8] = (a[8] & 0x3f) | 0x80;
    const h = [...a].map((x) => x.toString(16).padStart(2, '0')).join('');
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  }
  function zonaDetectada() {
    try { return (Intl.DateTimeFormat().resolvedOptions().timeZone || '').slice(0, 60); } catch (e) { return ''; }
  }
  function nuevoBorrador() {
    const abierta = () => ({ modo: 'texto', texto: '' });
    return {
      version: 1, idCliente: uuid(), creado: new Date().toISOString(), paso: 0, idioma: window.AF.idioma(),
      respuestas: { tipo: [], problema: abierta(), funciones: abierta(), publico: abierta(), paises: [], pagos: '', alojamiento: '', presupuesto: '', plazo: '' },
      contacto: { nombre: '', correo: '', whatsapp: '', pais: '', zonaHoraria: zonaDetectada() },
      consentimiento: false, web: '',
      envio: { estado: 'editando', ticketId: null, token: null, errorAudio: null },
    };
  }

  // ───────────── guardado (en cada cambio, con escrituras en serie) ─────────────
  let cadena = Promise.resolve();
  let espera = null;
  let sucio = false;
  function guardar() {
    sucio = true;
    const g = $('#guardado');
    g.textContent = t('nav.guardando');
    clearTimeout(espera);
    espera = setTimeout(guardarYa, 200);
  }
  function guardarYa() {
    clearTimeout(espera);
    sucio = false;
    if (!b) return cadena;
    // Un borrador cuyo idCliente ya se envió no se vuelve a crear (lo habría borrado otra pestaña).
    if (enviado(b.idCliente)) { mostrarYaEnviado(); return cadena; }
    const copia = JSON.parse(JSON.stringify(b));
    cadena = cadena.then(() => BD.escribir('borrador', copia)).then(() => {
      $('#guardado').textContent = t(BD.disponible() ? 'nav.guardado' : 'nav.sinGuardar');
    }, () => {
      $('#guardado').textContent = t('nav.errorGuardar');
    });
    return cadena;
  }
  // Los audios van con el idCliente en la clave, para que dos borradores (dos pestañas) no se pisen.
  const claveAudio = (k, id) => `audio:${id || (b && b.idCliente)}:${k}`;

  // Si IndexedDB rechaza el audio (cuota llena…), se queda solo en memoria y la pregunta lo avisa.
  async function guardarAudio(clave, datos) {
    if (datos) {
      try {
        await BD.escribir(claveAudio(clave), datos);
        audios[clave] = datos;
      } catch (e) {
        audios[clave] = { ...datos, soloMemoria: true };
      }
    } else {
      delete audios[clave];
      await BD.borrar(claveAudio(clave)).catch(() => {});
    }
    if (!audios[clave] || !audios[clave].soloMemoria) $('#guardado').textContent = t(BD.disponible() ? 'nav.guardado' : 'nav.sinGuardar');
  }

  // ───────────── utilidades de DOM ─────────────
  function el(etiqueta, attrs, ...hijos) {
    const e = document.createElement(etiqueta);
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : String(v));
    });
    hijos.flat().forEach((h) => { if (h !== null && h !== undefined && h !== false) e.append(h); });
    return e;
  }
  function icono(d) {
    const ns = 'http://www.w3.org/2000/svg';
    const s = document.createElementNS(ns, 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('fill', 'none');
    s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '2.2'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round');
    const p = document.createElementNS(ns, 'path'); p.setAttribute('d', d); s.append(p);
    return s;
  }
  const ICONO_MIC = 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3';
  const ICONO_PARAR = 'M7 7h10v10H7z';
  const ICONO_LAPIZ = 'M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4';
  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  function mostrar(id) {
    ['intro', 'asistente', 'pendiente', 'hecho'].forEach((s) => $(`#${s}`).classList.toggle('oculto', s !== id));
  }
  function avisar(texto) { $('#aviso').textContent = texto || ''; }

  // ───────────── validación local (mismas reglas que validar.js) ─────────────
  function erroresPaso(i) {
    const p = PREGUNTAS[i];
    const r = b.respuestas;
    const e = {};
    if (p.tipo === 'chips') {
      const v = r[p.clave];
      if (p.multi ? !(Array.isArray(v) && v.length) : !p.opciones.includes(v)) e[p.clave] = p.multi ? 'err.tipo' : 'err.una';
    } else if (p.tipo === 'abierta') {
      const texto = r[p.clave].texto.trim();
      if (texto.length > MAX_TEXTO) e[p.clave] = 'err.largo';
      else if (!texto && !audios[p.clave]) e[p.clave] = 'err.abierta';
    } else if (p.tipo === 'paises') {
      const l = r.paises;
      if (l.length < PAISES.min || l.length > PAISES.max) e.paises = 'err.paises';
      else if (l.some((x) => x.trim().length < PAISES.largoMin || x.trim().length > PAISES.largoMax)) e.paises = 'err.paisLargo';
    } else {
      const c = b.contacto;
      const nombre = c.nombre.trim();
      const correo = c.correo.trim();
      if (nombre.length < 2 || nombre.length > 80) e.nombre = 'err.nombre';
      if (correo.length > 254 || !CORREO.test(correo)) e.correo = 'err.correo';
      if (c.whatsapp.trim().length > 40) e.whatsapp = 'err.whatsapp';
      if (c.pais.trim().length > 60) e.pais = 'err.pais';
      if (c.zonaHoraria.trim().length > 60) e.zonaHoraria = 'err.zona';
      if (b.consentimiento !== true) e.consentimiento = 'err.consent';
    }
    return e;
  }
  function mostrarErrores(errores) {
    const claves = Object.keys(errores);
    if (PREGUNTAS[paso].tipo === 'contacto') {
      ['nombre', 'correo', 'whatsapp', 'pais', 'zonaHoraria', 'consentimiento'].forEach((k) => {
        const campo = $(`#c-${k}`);
        const err = $(`#err-${k}`);
        if (err) err.textContent = errores[k] ? t(errores[k]) : '';
        if (campo) campo.setAttribute('aria-invalid', String(Boolean(errores[k])));
      });
      avisar(claves.length ? t('err.revisa') : '');
      if (claves.length) { const f = $(`#c-${claves[0]}`); if (f) f.focus(); }
    } else {
      avisar(claves.length ? t(errores[claves[0]]) : '');
    }
  }

  // ───────────── pintar la pregunta actual ─────────────
  function pintarNav() {
    const total = PREGUNTAS.length;
    $('#barra').style.width = `${((paso + 1) / total) * 100}%`;
    const bp = $('#barra-p');
    bp.setAttribute('aria-valuenow', String(paso + 1));
    bp.setAttribute('aria-valuetext', t('nav.progreso', { n: paso + 1, total }));
    bp.setAttribute('aria-label', t('nav.progreso', { n: paso + 1, total }));
    $('#contador').textContent = `${paso + 1} / ${total}`;
    $('#atras').style.visibility = paso && !reparar ? 'visible' : 'hidden';
    const sig = $('#siguiente');
    if (envioEnCurso) sig.textContent = t('nav.enviando');
    else if (reparar) sig.textContent = t('nav.enviarAudio');
    else sig.textContent = t(paso === total - 1 ? 'nav.enviar' : 'nav.siguiente');
    sig.disabled = Boolean(envioEnCurso) || Boolean(grab);
    $('#atras').disabled = Boolean(envioEnCurso);
    $('#campos-q').disabled = Boolean(envioEnCurso);
    $('#reparar-info').classList.toggle('oculto', !reparar);
    $('#sin-audio').disabled = Boolean(envioEnCurso) || Boolean(grab);
    $('#regrabar').disabled = Boolean(envioEnCurso);
  }

  function pintar(enfocar) {
    const p = PREGUNTAS[paso];
    if (urlAudio) { URL.revokeObjectURL(urlAudio); urlAudio = null; }
    const titulo = el('h2', { id: 'q-titulo', tabindex: '-1', text: t(`q.${p.clave}.t`) });
    const ayuda = el('p', { class: 'ayuda', id: 'q-ayuda', text: t(`q.${p.clave}.a`) });
    let cuerpo;
    if (p.tipo === 'chips') cuerpo = pintarChips(p);
    else if (p.tipo === 'abierta') cuerpo = pintarAbierta(p);
    else if (p.tipo === 'paises') cuerpo = pintarPaises();
    else cuerpo = pintarContacto();
    $('#pregunta').replaceChildren(titulo, ayuda, cuerpo);
    if (reparar) {
      // El ticket ya existe: se enseña su número y su enlace, con salidas («Seguir sin este audio», «Ver seguimiento»).
      $('#reparar-id').textContent = b.envio.ticketId || '';
      const tok = b.envio.token;
      $('#reparar-enlace-caja').classList.toggle('oculto', !tok);
      $('#reparar-ver').classList.toggle('oculto', !tok);
      if (tok) {
        $('#reparar-enlace').value = window.AF.enlaceSeguimiento(tok);
        $('#reparar-ver').href = `t/#k=${encodeURIComponent(tok)}`;
      }
      if (b.envio.errorAudio) {
        const cod = b.envio.errorAudio.codigo;
        $('#err-audio').textContent = t(cod === 413 ? 'audio.e413' : cod === 415 ? 'audio.e415' : cod === 'vacio' ? 'audio.vacio' : 'audio.falta');
      }
    }
    pintarNav();
    if (enfocar) titulo.focus();
  }

  function pintarChips(p) {
    const r = b.respuestas;
    const grupo = el('div', { class: 'opciones-chip', role: 'group', 'aria-labelledby': 'q-titulo' });
    p.opciones.forEach((v) => {
      const elegido = p.multi ? r[p.clave].includes(v) : r[p.clave] === v;
      grupo.append(el('button', {
        type: 'button', 'aria-pressed': String(elegido), 'data-v': v, text: t(`op.${p.clave}.${v}`),
        onclick: () => {
          if (p.multi) r[p.clave] = r[p.clave].includes(v) ? r[p.clave].filter((x) => x !== v) : [...r[p.clave], v];
          else r[p.clave] = v;
          grupo.querySelectorAll('button').forEach((bt) => {
            const x = bt.dataset.v;
            bt.setAttribute('aria-pressed', String(p.multi ? r[p.clave].includes(x) : r[p.clave] === x));
          });
          avisar('');
          guardar();
        },
      }));
    });
    return grupo;
  }

  function pintarAbierta(p) {
    const r = b.respuestas[p.clave];
    const frag = document.createDocumentFragment();
    if (reparar) r.modo = 'audio';
    if (!reparar) {
      const modo = el('div', { class: 'modo', role: 'group', 'aria-label': t('modo.grupo') });
      [['texto', ICONO_LAPIZ, 'modo.texto'], ['audio', ICONO_MIC, 'modo.audio']].forEach(([m, ic, clave]) => {
        modo.append(el('button', {
          type: 'button', 'aria-pressed': String(r.modo === m),
          onclick: async () => {
            if (r.modo === m) return;
            await pararGrabacion();
            r.modo = m; guardar(); pintar(false);
            const foco = m === 'texto' ? $('#txt') : $('#mic');
            if (foco) foco.focus();
          },
        }, icono(ic), el('span', { text: t(clave) })));
      });
      frag.append(modo);
    }
    if (r.modo === 'texto') {
      const txt = el('textarea', {
        id: 'txt', 'aria-labelledby': 'q-titulo', 'aria-describedby': 'q-ayuda', maxlength: String(MAX_TEXTO), placeholder: t(`q.${p.clave}.ej`),
        oninput: (ev) => { r.texto = ev.target.value; avisar(''); guardar(); },
      });
      txt.value = r.texto;
      frag.append(txt);
      if (audios[p.clave]) frag.append(el('p', { class: 'pista', text: t('modo.tieneAudio') }));
    } else {
      frag.append(pintarGrabadora(p.clave));
      if (r.texto.trim()) frag.append(el('p', { class: 'pista', text: t('modo.tieneTexto') }));
    }
    return frag;
  }

  function pintarGrabadora(clave) {
    const a = audios[clave];
    const frag = document.createDocumentFragment();
    const puedeGrabar = Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
    const mic = el('button', {
      type: 'button', class: 'mic', id: 'mic', 'aria-label': t('audio.grabar'), disabled: !puedeGrabar,
      onclick: () => (grab ? pararGrabacion() : empezarGrabacion(clave)),
    }, icono(ICONO_MIC));
    const onda = el('div', { class: 'onda', id: 'onda', 'aria-hidden': 'true' });
    for (let i = 0; i < 36; i += 1) onda.append(el('i'));
    const tiempo = el('span', { class: 'tiempo', id: 'tiempo', text: a && a.dur ? `${fmt(a.dur)} ✓` : `0:00 / ${fmt(MAX_AUDIO_S)}` });
    frag.append(el('div', { class: 'grabadora' }, mic, onda, tiempo));
    let nota = t('audio.nota');
    if (!puedeGrabar) nota = t('audio.sinSoporte');
    if (a) nota = a.nombre ? t('audio.archivoListo', { nombre: a.nombre }) : t('audio.listo', { dur: fmt(a.dur || 0) });
    frag.append(el('p', { class: 'nota-audio', id: 'nota-audio', 'aria-live': 'polite', text: nota }));
    if (a) {
      urlAudio = URL.createObjectURL(a.blob);
      frag.append(el('audio', { class: 'reproductor', controls: true, preload: 'metadata', src: urlAudio, 'aria-label': t('audio.escuchar') }));
    }
    const archivo = el('input', { type: 'file', accept: 'audio/*', id: 'archivo', 'aria-label': t('audio.subir'), onchange: (ev) => elegirArchivo(clave, ev.target) });
    const acciones = el('div', { class: 'acciones-audio' },
      el('span', { class: 'btn-sec btn-peq subir' }, el('span', { 'aria-hidden': 'true', text: t('audio.subir') }), archivo),
      a ? el('button', { type: 'button', class: 'btn-sec btn-peq', id: 'quitar-audio', text: t('audio.quitar'),
        onclick: async () => { await guardarAudio(clave, null); pintar(false); $('#mic').focus(); } }) : null);
    frag.append(acciones);
    frag.append(el('p', { class: 'err', id: 'err-audio', role: 'alert', text: a && a.soloMemoria ? t('audio.noGuardado') : '' }));
    return frag;
  }

  function pintarPaises() {
    const r = b.respuestas;
    // El valor guardado es siempre la etiqueta en español (lo lee el equipo); se muestra en el idioma elegido.
    const es = PAISES_ES;
    const vista = t('paises.lista').split('|');
    const frag = document.createDocumentFragment();
    const grupo = el('div', { class: 'opciones-chip', role: 'group', 'aria-labelledby': 'q-titulo', id: 'grupo-paises' });
    es.forEach((valor, i) => {
      grupo.append(el('button', {
        type: 'button', 'aria-pressed': String(r.paises.includes(valor)), text: vista[i],
        onclick: (ev) => {
          if (r.paises.includes(valor)) r.paises = r.paises.filter((x) => x !== valor);
          else if (r.paises.length < PAISES.max) r.paises = [...r.paises, valor];
          else { avisar(t('err.paises')); return; }
          ev.currentTarget.setAttribute('aria-pressed', String(r.paises.includes(valor)));
          avisar(''); guardar();
        },
      }));
    });
    r.paises.filter((x) => !es.includes(x)).forEach((propio) => {
      grupo.append(el('button', {
        type: 'button', class: 'chip-propio', 'aria-pressed': 'true', 'aria-label': t('q.paises.quitar', { p: propio }),
        onclick: () => { r.paises = r.paises.filter((x) => x !== propio); guardar(); pintar(false); $('#otro-pais').focus(); },
      }, el('span', { text: propio }), el('span', { class: 'x', 'aria-hidden': 'true', text: '×' })));
    });
    frag.append(grupo);
    const entrada = el('input', { type: 'text', id: 'otro-pais', maxlength: String(PAISES.largoMax), 'aria-label': t('q.paises.otro'), placeholder: t('q.paises.otro'), autocomplete: 'off' });
    const anadir = () => {
      const v = entrada.value.trim();
      if (!v) return;
      if (v.length < PAISES.largoMin || v.length > PAISES.largoMax) { avisar(t('err.paisLargo')); return; }
      if (r.paises.length >= PAISES.max) { avisar(t('err.paises')); return; }
      if (!r.paises.some((x) => x.toLowerCase() === v.toLowerCase())) r.paises = [...r.paises, v];
      guardar(); avisar(''); pintar(false); $('#otro-pais').focus();
    };
    entrada.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); anadir(); } });
    frag.append(el('div', { class: 'otro-pais' }, entrada, el('button', { type: 'button', class: 'btn-sec btn-peq', text: t('q.paises.anadir'), onclick: anadir })));
    return frag;
  }

  function pintarContacto() {
    const c = b.contacto;
    const campo = (k, etiqueta, attrs, ayuda) => {
      const input = el('input', {
        id: `c-${k}`, name: k, 'aria-describedby': `${ayuda ? `ay-${k} ` : ''}err-${k}`, ...attrs,
        oninput: (ev) => { c[k] = ev.target.value; ev.target.setAttribute('aria-invalid', 'false'); $(`#err-${k}`).textContent = ''; guardar(); },
      });
      input.value = c[k] || '';
      return el('div', { class: 'campo' },
        el('label', { for: `c-${k}`, text: t(etiqueta) }), input,
        ayuda ? el('p', { class: 'ayuda-campo', id: `ay-${k}`, text: t(ayuda) }) : null,
        el('p', { class: 'err', id: `err-${k}` }));
    };
    const consent = el('input', {
      type: 'checkbox', id: 'c-consentimiento', 'aria-describedby': 'err-consentimiento',
      onchange: (ev) => { b.consentimiento = ev.target.checked; $('#err-consentimiento').textContent = ''; avisar(''); guardar(); },
    });
    consent.checked = b.consentimiento === true;
    const trampa = el('input', { type: 'text', id: 'c-web', name: 'web', tabindex: '-1', autocomplete: 'off',
      oninput: (ev) => { b.web = ev.target.value; guardar(); } });
    trampa.value = b.web || '';
    return el('div', {},
      el('div', { class: 'campos' },
        campo('nombre', 'c.nombre', { type: 'text', autocomplete: 'name', maxlength: '80', required: true }),
        campo('correo', 'c.correo', { type: 'email', autocomplete: 'email', maxlength: '254', required: true, inputmode: 'email' }),
        campo('whatsapp', 'c.whatsapp', { type: 'tel', autocomplete: 'tel', maxlength: '40' }),
        campo('pais', 'c.pais', { type: 'text', autocomplete: 'country-name', maxlength: '60' }),
        campo('zonaHoraria', 'c.zona', { type: 'text', maxlength: '60' }, 'c.zonaAyuda')),
      el('div', { class: 'trampa', 'aria-hidden': 'true' }, el('label', { for: 'c-web', text: t('c.trampa') }), trampa),
      el('label', { class: 'consent', for: 'c-consentimiento' }, consent,
        el('span', {}, t('c.consentA'), el('a', { href: window.AF.PRIVACIDAD, target: '_blank', rel: 'noopener', text: t('c.consentLink') }), t('c.consentB'))),
      el('p', { class: 'err', id: 'err-consentimiento' }));
  }

  // ───────────── grabación ─────────────
  function tipoGrabacion() {
    if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported('audio/webm')) return 'audio/webm';
    if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported('audio/mp4')) return 'audio/mp4';
    return '';
  }

  async function empezarGrabacion(clave) {
    if (grab) return;
    $('#err-audio').textContent = '';
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
      $('#err-audio').textContent = t('audio.sinMicro');
      return;
    }
    const tipo = tipoGrabacion();
    let rec;
    try {
      rec = new MediaRecorder(stream, tipo ? { mimeType: tipo } : undefined);
    } catch (e) {
      stream.getTracks().forEach((x) => x.stop());
      $('#err-audio').textContent = t('audio.sinSoporte');
      return;
    }
    const trozos = [];
    let analizador = null;
    let ctx = null;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      analizador = ctx.createAnalyser(); analizador.fftSize = 64;
      ctx.createMediaStreamSource(stream).connect(analizador);
    } catch (e) { analizador = null; }
    const datos = new Uint8Array(32);
    const t0 = Date.now();
    let terminado;
    const fin = new Promise((ok) => { terminado = ok; });
    grab = { clave, rec, fin, cortado: false };
    rec.ondataavailable = (ev) => { if (ev.data && ev.data.size) trozos.push(ev.data); };
    rec.onstop = async () => {
      clearInterval(bucle);
      stream.getTracks().forEach((x) => x.stop());
      if (ctx) ctx.close().catch(() => {});
      const dur = Math.min((Date.now() - t0) / 1000, MAX_AUDIO_S);
      const base = (rec.mimeType || tipo || 'audio/webm').split(';')[0].trim().toLowerCase();
      const blob = new Blob(trozos, { type: base });
      const cortado = grab && grab.cortado;
      grab = null;
      if (blob.size > 0) {
        if (reparar === clave) { b.envio.errorAudio = null; guardar(); }
        await guardarAudio(clave, { blob, tipo: base, dur, nombre: '' });
      }
      if (paso < PREGUNTAS.length && PREGUNTAS[paso].clave === clave) {
        pintar(false);
        if (cortado) $('#nota-audio').textContent = t('audio.cortado');
        const m = $('#mic'); if (m) m.focus();
      }
      terminado();
    };
    rec.start(1000);
    const mic = $('#mic');
    mic.classList.add('graba');
    mic.setAttribute('aria-label', t('audio.parar'));
    mic.replaceChildren(icono(ICONO_PARAR));
    $('#nota-audio').textContent = t('audio.grabando');
    pintarNav();
    const barras = [...document.querySelectorAll('#onda i')];
    const bucle = setInterval(() => {
      const s = (Date.now() - t0) / 1000;
      const tiempo = $('#tiempo');
      if (tiempo) tiempo.textContent = `${fmt(Math.min(s, MAX_AUDIO_S))} / ${fmt(MAX_AUDIO_S)}`;
      if (analizador) analizador.getByteFrequencyData(datos);
      barras.forEach((bar, i) => { bar.style.height = `${analizador ? 8 + (datos[i % 32] / 255) * 92 : 10 + Math.random() * 60}%`; });
      if (s >= MAX_AUDIO_S && grab && rec.state === 'recording') { grab.cortado = true; rec.stop(); }
    }, 90);
  }

  function pararGrabacion() {
    if (!grab) return Promise.resolve();
    const { rec, fin } = grab;
    if (rec.state !== 'inactive') rec.stop();
    return fin;
  }

  // Archivo subido: normaliza el tipo, comprueba tamaño y duración antes de aceptarlo.
  function tipoDeArchivo(f) {
    let tipo = (f.type || '').split(';')[0].trim().toLowerCase();
    if (ALIAS_TIPO[tipo]) tipo = ALIAS_TIPO[tipo];
    if (!tipo) {
      const ext = (f.name.split('.').pop() || '').toLowerCase();
      tipo = POR_EXTENSION[ext] || 'application/octet-stream';
    }
    return tipo;
  }
  function duracionDe(blob) {
    return new Promise((ok) => {
      const url = URL.createObjectURL(blob);
      const a = new Audio();
      const listo = (v) => { URL.revokeObjectURL(url); ok(v); };
      const tope = setTimeout(() => listo(NaN), 4000);
      a.preload = 'metadata';
      a.onloadedmetadata = () => { clearTimeout(tope); listo(a.duration); };
      a.onerror = () => { clearTimeout(tope); listo(NaN); };
      a.src = url;
    });
  }
  async function elegirArchivo(clave, input) {
    const f = input.files && input.files[0];
    input.value = '';
    if (!f) return;
    const err = $('#err-audio');
    err.textContent = '';
    if (f.size > MAX_BYTES) { err.textContent = t('audio.e413'); return; }
    if (f.size === 0) { err.textContent = t('audio.vacio'); return; }
    const tipo = tipoDeArchivo(f);
    // Un tipo que el servidor no admite se deja pasar: el 415 del servidor da el mensaje en la pregunta.
    const dur = await duracionDe(f);
    if (Number.isFinite(dur) && dur > MAX_AUDIO_S + 0.5) { err.textContent = t('audio.largo'); return; }
    const blob = f.slice(0, f.size, tipo);
    if (reparar === clave) { b.envio.errorAudio = null; guardar(); }
    await guardarAudio(clave, { blob, tipo, dur: Number.isFinite(dur) ? dur : 0, nombre: f.name.slice(0, 80) });
    avisar('');
    pintar(false);
    const m = $('#mic'); if (m && !m.disabled) m.focus();
  }

  // ───────────── navegación ─────────────
  async function irA(nuevo) {
    await pararGrabacion();
    paso = Math.max(0, Math.min(PREGUNTAS.length - 1, nuevo));
    b.paso = paso;
    guardar();
    avisar('');
    pintar(true);
  }

  async function siguiente() {
    if (envioEnCurso) return;
    await pararGrabacion();
    if (reparar) {
      if (!audios[reparar]) { $('#err-audio').textContent = t('err.abierta'); return; }
      enviar('reparar');
      return;
    }
    const errores = erroresPaso(paso);
    if (Object.keys(errores).length) { mostrarErrores(errores); return; }
    if (paso < PREGUNTAS.length - 1) { irA(paso + 1); return; }
    // Última pregunta: comprobar todo antes de enviar.
    for (let i = 0; i < PREGUNTAS.length; i += 1) {
      const e = erroresPaso(i);
      if (Object.keys(e).length) { await irA(i); mostrarErrores(e); return; }
    }
    enviar('boton');
  }

  // ───────────── envío (una sola cola) ─────────────
  function cuerpoPeticion(bor) {
    const r = bor.respuestas;
    const c = bor.contacto;
    const contacto = { nombre: c.nombre.trim(), correo: c.correo.trim() };
    ['whatsapp', 'pais', 'zonaHoraria'].forEach((k) => { if (c[k] && c[k].trim()) contacto[k] = c[k].trim(); });
    return {
      idCliente: bor.idCliente,
      idioma: bor.idioma === 'en' ? 'en' : 'es',
      web: bor.web || '',
      consentimiento: bor.consentimiento === true,
      audiosPrevistos: PREGUNTAS_AUDIO.filter((k) => audios[k]),
      respuestas: {
        tipo: [...r.tipo],
        problema: r.problema.texto.trim(),
        funciones: r.funciones.texto.trim(),
        publico: r.publico.texto.trim(),
        paises: r.paises.map((x) => x.trim()),
        pagos: r.pagos,
        alojamiento: r.alojamiento,
        presupuesto: r.presupuesto,
        plazo: r.plazo,
      },
      contacto,
    };
  }

  function enviar(origen) {
    if (envioEnCurso) return envioEnCurso;
    cancelarReintento();
    if (b && enviado(b.idCliente)) { mostrarYaEnviado(); return Promise.resolve(); }
    const tarea = () => ejecutarEnvio(origen);
    // Lo pendiente de guardar se escribe ANTES de pedir el turno; dentro del turno solo se lee de IndexedDB,
    // para que una pestaña que espera no resucite un borrador que otra ya envió y borró.
    const p = (sucio ? guardarYa() : cadena).then(() => ((navigator.locks && navigator.locks.request)
      ? navigator.locks.request('af-envio', tarea) : tarea()));
    envioEnCurso = p.catch(() => falloRed()).finally(() => {
      envioEnCurso = null;
      $('#reintentar').disabled = false;
      if (!$('#asistente').classList.contains('oculto')) pintarNav();
    });
    $('#reintentar').disabled = true;
    pintarNav();
    return envioEnCurso;
  }

  function estadoEnvio(texto) {
    $('#estado-envio').textContent = texto || '';
    if (!$('#pendiente').classList.contains('oculto') && texto) $('#pendiente-proximo').textContent = texto;
  }

  async function escribirBorrador() {
    try { await BD.escribir('borrador', JSON.parse(JSON.stringify(b))); } catch (e) { /* se sigue con la copia en memoria */ }
  }

  async function ejecutarEnvio() {
    // Se relee de IndexedDB: otra pestaña puede haber terminado el envío mientras esperábamos el turno.
    const fresco = await BD.leer('borrador');
    const marca = enviado((b && b.idCliente) || (fresco && fresco.idCliente));
    if (marca) {
      // Nunca se reenvía (ni se rota el token de) una idea ya enviada.
      if (fresco && fresco.idCliente === marca.idCliente) await BD.borrar('borrador').catch(() => {});
      mostrarYaEnviado(marca);
      return;
    }
    if (!b) b = fresco;
    else if (fresco && fresco.idCliente === b.idCliente) b = fresco; // misma idea: vale lo último guardado
    // (si IndexedDB guarda el borrador de otra pestaña, esta envía su propia copia en memoria)
    if (!b) { mostrarIntro(); return; }
    for (const k of PREGUNTAS_AUDIO) {
      if (audios[k] && audios[k].soloMemoria) continue; // no cupo en IndexedDB: vale la copia de esta pestaña
      const a = await BD.leer(claveAudio(k));
      if (a && a.blob) audios[k] = a;
    }
    b.envio.subidos = b.envio.subidos || [];
    b.envio.omitidos = b.envio.omitidos || [];
    b.envio.estado = 'pendiente';
    await escribirBorrador();
    estadoEnvio(t('envio.enviando'));

    // Si el ticket ya se creó y tenemos su token, se reanuda con él (sin rotarlo).
    let ticket = b.envio.ticketId && b.envio.token
      ? { id: b.envio.ticketId, token: b.envio.token, pendientes: b.envio.pendientes || [] } : null;

    for (let vuelta = 0; vuelta < 2; vuelta += 1) {
      if (!ticket) {
        let r;
        try {
          r = await pedir(`${window.AF.API}/tickets`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpoPeticion(b)),
          }, TIEMPO_TICKET);
        } catch (e) { falloRed(); return; }
        if (r.status >= 500) { falloRed(); return; }
        const datos = await r.json().catch(() => null);
        if (r.status === 429) { await volverAEditar(); avisar(t('envio.e429')); return; }
        if (r.status === 413) { await volverAEditar(); avisar(t('envio.e413')); return; }
        if (r.status === 400) { await volverAEditar(); avisar(t('envio.e400')); return; }
        if (r.status === 422) {
          await volverAEditar();
          const errores = (datos && datos.errores) || {};
          const primero = Object.keys(errores).map((k) => PASO_DE_ERROR[k]).filter((x) => x !== undefined).sort((x, y) => x - y)[0];
          if (errores.idCliente) { b.idCliente = uuid(); await guardarYa(); }
          if (primero !== undefined) {
            await irA(primero);
            const e = erroresPaso(primero);
            if (Object.keys(e).length) mostrarErrores(e);
          }
          avisar(t('envio.e422'));
          return;
        }
        if ((r.status !== 200 && r.status !== 201) || !datos || typeof datos.id !== 'string') { await volverAEditar(); avisar(t('envio.error')); return; }
        if (!datos.token) { // campo trampa: el servidor finge el alta
          await terminar(datos.id, null);
          return;
        }
        // Guardar SIEMPRE el último token: el anterior ya no vale.
        ticket = { id: datos.id, token: datos.token,
          pendientes: Array.isArray(datos.audiosPendientes) ? datos.audiosPendientes.filter((k) => PREGUNTAS_AUDIO.includes(k)) : [] };
        b.envio.ticketId = ticket.id;
        b.envio.token = ticket.token;
        b.envio.pendientes = ticket.pendientes;
        b.envio.subidos = [];
        await escribirBorrador();
        window.AF.guardarSeguimiento(ticket.id, ticket.token);
      }

      const lista = ticket.pendientes.filter((k) => !b.envio.subidos.includes(k) && !b.envio.omitidos.includes(k));
      let repetir = false;
      for (let i = 0; i < lista.length; i += 1) {
        const k = lista[i];
        const a = audios[k];
        if (!a || !a.blob) { await pedirReparar(k, 'falta'); return; }
        estadoEnvio(t('envio.audio', { n: i + 1, total: lista.length }));
        let ra;
        try {
          ra = await pedir(`${window.AF.API}/tickets/${encodeURIComponent(ticket.id)}/audios/${k}`, {
            method: 'POST', headers: { 'Content-Type': a.tipo || a.blob.type || 'application/octet-stream', Authorization: `Bearer ${ticket.token}` },
            body: a.blob,
          }, TIEMPO_AUDIO);
        } catch (e) { falloRed(); return; }
        if (ra.status >= 500) { falloRed(); return; }
        if (ra.status === 413 || ra.status === 415) { await pedirReparar(k, ra.status); return; }
        if (ra.status === 422) { await pedirReparar(k, 'vacio'); return; }
        if (ra.status === 404) { repetir = true; break; } // token ya rotado: se pide uno nuevo una vez
        if (ra.status !== 201 && ra.status !== 200) { falloRed(); return; }
        b.envio.subidos.push(k);
        await escribirBorrador();
      }
      if (repetir) { ticket = null; continue; }
      // Servidor confirmó el ticket y todos los audios (menos los omitidos): ahora sí se borra el borrador.
      await terminar(ticket.id, ticket.token, b.envio.omitidos.length ? 'sinAudio' : null);
      return;
    }
    falloRed();
  }

  async function terminar(id, token, variante) {
    if (b) {
      marcarEnviado(b.idCliente, id, token);
      // Se borra solo lo de esta idea (el borrador de otra pestaña, si lo hay, se respeta).
      for (const k of PREGUNTAS_AUDIO) await BD.borrar(claveAudio(k)).catch(() => {});
      const actual = await BD.leer('borrador');
      if (!actual || actual.idCliente === b.idCliente) await BD.borrar('borrador').catch(() => {});
    }
    if (token) window.AF.guardarSeguimiento(id, token);
    Object.keys(audios).forEach((k) => delete audios[k]);
    b = null;
    reparar = null;
    fallosSesion = 0;
    estadoEnvio('');
    mostrarHecho(id, token, variante);
  }

  async function volverAEditar() {
    b.envio.estado = 'editando';
    await escribirBorrador();
    estadoEnvio('');
    reparar = null;
    paso = b.paso || 0;
    mostrar('asistente');
    pintar(false);
  }

  async function pedirReparar(clave, codigo) {
    b.envio.estado = 'reparar';
    b.envio.reparar = clave;
    b.envio.errorAudio = { pregunta: clave, codigo };
    // El audio rechazado (413, 415 o vacío) se descarta: el cliente graba o sube otro, o sigue sin él.
    if (codigo !== 'falta') await guardarAudio(clave, null);
    await escribirBorrador();
    estadoEnvio('');
    reparar = clave;
    paso = PREGUNTAS.findIndex((p) => p.clave === clave);
    mostrar('asistente');
    pintar(true);
  }

  function falloRed() {
    if (b) {
      b.envio.estado = 'pendiente';
      escribirBorrador();
    }
    estadoEnvio('');
    fallosSesion += 1;
    const yaVisible = !$('#pendiente').classList.contains('oculto');
    mostrar('pendiente');
    $('#pendiente-msg').textContent = textoSinRed();
    if (!yaVisible) $('#pendiente-titulo').focus();
    programarReintento();
  }

  // En modo privado (sin IndexedDB) no es verdad que la idea quede guardada.
  function textoSinRed() { return t(BD.disponible() ? 'envio.sinRed' : 'envio.sinRedSinGuardar'); }

  function programarReintento() {
    cancelarReintento();
    const ms = ESPERAS[Math.min(fallosSesion - 1, ESPERAS.length - 1)];
    const cuando = Date.now() + ms;
    const pintarCuenta = () => {
      const s = Math.max(0, Math.ceil((cuando - Date.now()) / 1000));
      $('#pendiente-proximo').textContent = t('envio.proximo', { t: fmt(s) });
    };
    pintarCuenta();
    cuentaAtras = setInterval(pintarCuenta, 1000);
    temporizador = setTimeout(() => enviar('auto'), ms);
  }
  function cancelarReintento() {
    clearTimeout(temporizador); temporizador = null;
    clearInterval(cuentaAtras); cuentaAtras = null;
  }

  // ───────────── vistas ─────────────
  function mostrarIntro() {
    cancelarReintento();
    const hay = Boolean(b);
    $('#empezar').classList.toggle('oculto', hay);
    $('#continuar').classList.toggle('oculto', !hay);
    $('#de-nuevo').classList.toggle('oculto', !hay);
    $('#borrador-aviso').classList.toggle('oculto', !hay);
    confirmarBorrado = false;
    $('#de-nuevo').textContent = t('intro.deNuevo');
    const ultimo = window.AF.seguimientos()[0];
    const enlace = $('#ultimo-seg');
    enlace.classList.toggle('oculto', !ultimo);
    if (ultimo) enlace.href = `t/#k=${encodeURIComponent(ultimo.token)}`;
    mostrar('intro');
  }

  // variante: null (recibido), 'sinAudio' (terminado sin un audio) o 'ya' (ya enviado desde otra pestaña).
  let varianteHecho = null;
  function mostrarHecho(id, token, variante) {
    cancelarReintento();
    varianteHecho = variante || null;
    $('#hecho-tit-texto').dataset.t = variante === 'ya' ? 'ya.titulo' : 'hecho.titulo';
    $('#hecho-nota').dataset.t = variante === 'ya' ? 'ya.p' : 'hecho.sinAudio';
    $('#hecho-nota').classList.toggle('oculto', !variante);
    $('#otra').dataset.t = variante === 'ya' ? 'ya.nueva' : 'hecho.otra';
    window.AF.aplicarTextos($('#hecho'));
    $('#hecho-id').textContent = id;
    $('#hecho-con-enlace').classList.toggle('oculto', !token);
    $('#ver-seg').classList.toggle('oculto', !token);
    $('#hecho-trampa').classList.toggle('oculto', Boolean(token));
    if (token) {
      const enlace = window.AF.enlaceSeguimiento(token);
      $('#hecho-enlace').value = enlace;
      $('#ver-seg').href = `t/#k=${encodeURIComponent(token)}`;
    }
    $('#copiado').textContent = '';
    mostrar('hecho');
    $('#hecho-titulo').focus();
  }

  // Otra pestaña (o esta misma, antes) ya envió esta idea: vista «ya enviado», sin reenviar nada.
  async function mostrarYaEnviado(marca) {
    const m = marca || (b && enviado(b.idCliente));
    if (!m) return;
    if (varianteHecho === 'ya' && !$('#hecho').classList.contains('oculto')) return;
    cancelarReintento();
    await pararGrabacion();
    clearTimeout(espera); sucio = false;
    b = null;
    reparar = null;
    Object.keys(audios).forEach((k) => delete audios[k]);
    mostrarHecho(m.id, m.token, 'ya');
  }

  async function empezarNuevo() {
    await pararGrabacion();
    await BD.vaciar().catch(() => {});
    Object.keys(audios).forEach((k) => delete audios[k]);
    varianteHecho = null;
    b = nuevoBorrador();
    reparar = null;
    paso = 0;
    await guardarYa();
    mostrar('asistente');
    pintar(true);
  }

  // ───────────── arranque ─────────────
  async function cargar() {
    const guardado = await BD.leer('borrador');
    if (guardado && guardado.version === 1 && guardado.idCliente) {
      if (enviado(guardado.idCliente)) { await BD.borrar('borrador').catch(() => {}); return; } // resto de un envío ya terminado
      b = guardado;
      for (const k of PREGUNTAS_AUDIO) {
        const a = await BD.leer(claveAudio(k));
        if (a && a.blob) audios[k] = a;
      }
    }
  }

  async function copiar(input, estado) {
    try {
      await navigator.clipboard.writeText(input.value);
      estado.textContent = t('hecho.copiado');
    } catch (e) {
      input.focus(); input.select();
      estado.textContent = t('hecho.noCopiado');
    }
  }

  function enlazar() {
    $('#empezar').addEventListener('click', empezarNuevo);
    $('#continuar').addEventListener('click', () => {
      if (b && enviado(b.idCliente)) { mostrarYaEnviado(); return; }
      paso = Math.max(0, Math.min(PREGUNTAS.length - 1, b.paso || 0));
      mostrar('asistente');
      pintar(true);
    });
    $('#de-nuevo').addEventListener('click', () => {
      if (!confirmarBorrado) { confirmarBorrado = true; $('#de-nuevo').textContent = t('intro.seguro'); return; }
      empezarNuevo();
    });
    $('#atras').addEventListener('click', () => { if (!envioEnCurso && paso > 0) irA(paso - 1); });
    $('#siguiente').addEventListener('click', siguiente);
    $('#tarjeta').addEventListener('submit', (ev) => { ev.preventDefault(); siguiente(); });
    $('#reintentar').addEventListener('click', () => enviar('manual'));
    $('#copiar').addEventListener('click', () => copiar($('#hecho-enlace'), $('#copiado')));
    $('#otra').addEventListener('click', () => {
      if (varianteHecho === 'ya') { empezarNuevo(); return; } // «Empezar una idea nueva»: idCliente nuevo
      b = null; mostrarIntro(); $('#intro-titulo').focus();
    });
    // Modo «reparar»: salidas.
    $('#regrabar').addEventListener('click', () => {
      const m = $('#mic');
      if (m && !m.disabled) m.focus(); else { const f = $('#archivo'); if (f) f.focus(); }
    });
    $('#sin-audio').addEventListener('click', async () => {
      if (envioEnCurso || !reparar) return;
      await pararGrabacion();
      const clave = reparar;
      b.envio.omitidos = [...new Set([...(b.envio.omitidos || []), clave])];
      b.envio.errorAudio = null;
      b.envio.reparar = null;
      b.envio.estado = 'pendiente';
      await guardarAudio(clave, null);
      await guardarYa();
      enviar('sinAudio');
    });
    $('#reparar-copiar').addEventListener('click', () => copiar($('#reparar-enlace'), $('#reparar-copiado')));
    // Si otra pestaña termina el envío de esta misma idea, esta pasa sola a «ya enviado».
    window.addEventListener('storage', (ev) => {
      if (ev.key === CLAVE_ENVIADOS && b && enviado(b.idCliente)) mostrarYaEnviado();
    });
    window.addEventListener('online', () => { if (b && b.envio && b.envio.estado === 'pendiente') enviar('online'); });
    window.AF.alCambiarIdioma((idioma) => {
      if (b) { b.idioma = idioma; guardar(); }
      if (!$('#asistente').classList.contains('oculto') && b && !grab) pintar(false);
      else if (!$('#asistente').classList.contains('oculto')) pintarNav();
      // La cuenta atrás del reintento se repinta sola cada segundo con el idioma nuevo.
      if (!$('#pendiente').classList.contains('oculto')) $('#pendiente-msg').textContent = textoSinRed();
      if (!$('#intro').classList.contains('oculto')) $('#de-nuevo').textContent = t(confirmarBorrado ? 'intro.seguro' : 'intro.deNuevo');
      $('#copiado').textContent = '';
      $('#reparar-copiado').textContent = '';
    });
  }
  document.addEventListener('DOMContentLoaded', async () => {
    enlazar();
    await cargar();
    if (!b) { mostrarIntro(); return; }
    const estado = b.envio && b.envio.estado;
    if (estado === 'pendiente') {
      // Al abrir la página con un envío pendiente, se reintenta solo.
      mostrar('pendiente');
      $('#pendiente-msg').textContent = textoSinRed();
      enviar('apertura');
    } else if (estado === 'reparar' && (b.envio.reparar || b.envio.errorAudio)) {
      // Tras recargar en modo «reparar»: se vuelve a la pregunta, con el ticket, su enlace y las salidas.
      reparar = b.envio.reparar || b.envio.errorAudio.pregunta;
      paso = PREGUNTAS.findIndex((p) => p.clave === reparar);
      mostrar('asistente');
      pintar(false);
    } else {
      mostrarIntro();
    }
  });
}());
