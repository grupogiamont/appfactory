'use strict';
// App Factory · página de seguimiento (t/).
// El token va en el fragmento (#k=…): nunca llega a GitHub Pages. Se envía a la API en la cabecera Authorization.

(function () {
  const { t } = window.AF;
  const $ = (s, r = document) => r.querySelector(s);
  const MAX_RESPUESTA = 4000;

  // Pasos de la línea (vista 2 del borrador, sin calendario).
  const PASOS = ['recibida', 'revision', 'aprobada', 'reunion', 'propuesta', 'decision'];
  // Paso «en curso» de cada estado (6 = todo hecho).
  const PASO_ACTUAL = {
    nuevo: 1, en_revision: 1, info_pedida: 1, rechazado: 2, aprobado: 3, reunion_agendada: 3,
    reunion_hecha: 4, propuesta_borrador: 4, propuesta_enviada: 5, negociando: 5, aceptada: 6, no_aceptada: 6,
  };
  // Estados del historial que fechan cada paso (se usa la última fecha encontrada).
  const FECHA_DE = {
    revision: ['en_revision', 'info_pedida'],
    aprobada: ['aprobado', 'rechazado'],
    reunion: ['reunion_agendada', 'reunion_hecha'],
    propuesta: ['propuesta_enviada'],
    decision: ['aceptada', 'no_aceptada'],
  };

  let token = '';
  let datos = null;
  let okTexto = ''; // clave del aviso de éxito que se mantiene tras recargar
  let error = null; // 'noEncontrado' | 'sinRed'
  let cargando = false;

  function leerToken() {
    const frag = location.hash.replace(/^#/, '');
    try { return (new URLSearchParams(frag).get('k') || '').trim(); } catch (e) { return ''; }
  }

  function mostrar(id) {
    ['s-cargando', 's-error', 's-ticket'].forEach((s) => $(`#${s}`).classList.toggle('oculto', s !== id));
  }

  function fecha(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return new Intl.DateTimeFormat(window.AF.locale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(d);
  }

  function pintarError() {
    const titulo = $('#error-titulo');
    const ultimo = window.AF.seguimientos().find((x) => x.token !== token);
    if (error === 'sinRed') {
      titulo.textContent = t('seg.sinRed');
      $('#error-p').textContent = '';
    } else {
      titulo.textContent = t('seg.noEncontrado');
      $('#error-p').textContent = t('seg.noEncontradoP');
    }
    $('#reintentar-seg').classList.toggle('oculto', error !== 'sinRed');
    const enlace = $('#ultimo-guardado');
    enlace.classList.toggle('oculto', error === 'sinRed' || !ultimo);
    if (ultimo) enlace.href = `#k=${encodeURIComponent(ultimo.token)}`;
    mostrar('s-error');
  }

  function pintarTicket() {
    const d = datos;
    const titulo = d.titulo === 'Idea enviada por audio' ? t('seg.audioTitulo') : d.titulo;
    $('#seg-etq').textContent = `${t('seg.ticket', { id: d.id })} · ${titulo}`;
    const est = PASO_ACTUAL[d.estado] !== undefined ? d.estado : 'nuevo';
    $('#seg-titulo').textContent = t(`est.${est}.t`);
    $('#seg-desc').textContent = t(`est.${est}.p`);

    const conMensaje = typeof d.mensaje === 'string' && d.mensaje.trim() !== '';
    $('#seg-mensaje').classList.toggle('oculto', !conMensaje);
    $('#seg-mensaje-texto').textContent = conMensaje ? d.mensaje : '';
    $('#seg-responder').classList.toggle('oculto', d.estado !== 'info_pedida');
    $('#seg-ok').textContent = okTexto ? t(okTexto) : '';

    // Línea de estados
    const historial = Array.isArray(d.fechasEstado) ? d.fechasEstado : [];
    const fechaPaso = (paso) => {
      if (paso === 'recibida') return d.creado;
      const estados = FECHA_DE[paso] || [];
      const h = historial.filter((x) => estados.includes(x.a)).pop();
      return h ? h.fecha : null;
    };
    const actual = PASO_ACTUAL[est];
    const lista = [];
    PASOS.forEach((paso, i) => {
      if (est === 'rechazado' && i > 2) return;
      const li = document.createElement('li');
      let clave = `paso.${paso}`;
      if (est === 'rechazado' && i === 2) { li.className = 'no'; clave = 'paso.rechazada'; } else if (i < actual) li.className = 'ok';
      else if (i === actual) { li.className = 'ahora'; li.setAttribute('aria-current', 'step'); }
      li.append(document.createTextNode(t(clave)));
      const f = (i <= actual || li.className === 'no') ? fechaPaso(paso) : null;
      if (f && (li.className === 'ok' || li.className === 'no' || li.className === 'ahora')) {
        const small = document.createElement('small');
        small.textContent = fecha(f);
        li.append(small);
      }
      lista.push(li);
    });
    $('#seg-linea').replaceChildren(...lista);
    mostrar('s-ticket');
  }

  // Si el fragmento cambia (hashchange) mientras hay una carga en curso, al terminar se vuelve a cargar
  // con el token nuevo: la respuesta del token viejo se descarta.
  let otraVez = false;
  async function cargar(enfocar) {
    if (cargando) { otraVez = true; return; }
    cargando = true;
    otraVez = false;
    token = leerToken();
    error = null;
    if (!token) { cargando = false; error = 'noEncontrado'; datos = null; pintarError(); return; }
    if (!datos) mostrar('s-cargando');
    const usado = token;
    let r;
    try {
      const ctl = new AbortController();
      const tope = setTimeout(() => ctl.abort(), 20e3);
      r = await fetch(`${window.AF.API}/seguimiento`, {
        headers: { Authorization: `Bearer ${usado}` }, cache: 'no-store', referrerPolicy: 'no-referrer', signal: ctl.signal,
      }).finally(() => clearTimeout(tope));
    } catch (e) { r = null; }
    let nuevos = null;
    if (r && r.ok) nuevos = await r.json().catch(() => null);
    cargando = false;
    if (otraVez || leerToken() !== usado) { datos = null; cargar(true); return; }
    if (!r || r.status >= 500) { error = 'sinRed'; datos = null; pintarError(); return; }
    if (r.status === 404 || !r.ok) { error = 'noEncontrado'; datos = null; pintarError(); if (enfocar) $('#error-titulo').focus(); return; }
    datos = nuevos;
    if (!datos || typeof datos.id !== 'string') { error = 'sinRed'; datos = null; pintarError(); return; }
    pintarTicket();
    if (enfocar) $('#seg-titulo').focus();
  }

  async function responder(ev) {
    ev.preventDefault();
    const area = $('#seg-respuesta');
    const aviso = $('#seg-resp-aviso');
    const boton = $('#seg-enviar');
    if (boton.disabled) return;
    const texto = area.value.trim();
    aviso.textContent = '';
    if (!texto || texto.length > MAX_RESPUESTA) { aviso.textContent = t('seg.e422'); area.setAttribute('aria-invalid', 'true'); area.focus(); return; }
    area.setAttribute('aria-invalid', 'false');
    boton.disabled = true;
    let r;
    try {
      r = await fetch(`${window.AF.API}/seguimiento/respuesta`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ texto }), cache: 'no-store', referrerPolicy: 'no-referrer',
      });
    } catch (e) { r = null; }
    boton.disabled = false;
    if (!r || r.status >= 500) { aviso.textContent = t('seg.errorRespuesta'); return; }
    if (r.status === 404) { error = 'noEncontrado'; datos = null; pintarError(); return; }
    if (r.status === 422) { aviso.textContent = t('seg.e422'); return; }
    if (r.status === 409) { okTexto = 'seg.e409'; await cargar(false); return; }
    if (!r.ok) { aviso.textContent = t('seg.errorRespuesta'); return; }
    area.value = '';
    okTexto = 'seg.respondido';
    await cargar(true);
  }

  document.addEventListener('DOMContentLoaded', () => {
    $('#seg-responder').addEventListener('submit', responder);
    $('#seg-actualizar').addEventListener('click', () => { okTexto = ''; cargar(false); });
    $('#reintentar-seg').addEventListener('click', () => cargar(true));
    window.addEventListener('hashchange', () => { datos = null; okTexto = ''; cargar(true); });
    window.AF.alCambiarIdioma(() => {
      if (datos) pintarTicket(); else if (error) pintarError();
    });
    cargar(false);
  });
}());
