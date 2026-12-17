'use strict';
// App Factory · textos en español e inglés y utilidades comunes (idioma, API, enlaces guardados).
// Lo cargan index.html y t/index.html antes de su propio script.

(function () {
  const TEXTOS = {
    es: {
      'pagina.titulo': 'App Factory · Forzinova · Cuéntanos tu idea',
      'pagina.tituloSeg': 'Seguimiento de tu idea · App Factory · Forzinova',
      'pagina.titulo404': 'Página no encontrada · App Factory · Forzinova',
      'idioma.grupo': 'Idioma',
      'marca.inicio': 'Forzinova App Factory, inicio',
      'pie.sede': 'Forzinova · San Antonio de los Altos (Venezuela)',
      'pie.contacto': 'Contacto:',
      'pie.privacidad': 'Privacidad',
      'saltar': 'Saltar al contenido',

      'intro.h1a': 'Cuéntanos tu idea.',
      'intro.h1b': 'Nosotros la construimos.',
      'intro.p': 'Responde unas preguntas por escrito o con tu voz. Revisamos tu idea, la afinamos contigo en una reunión de feedback si hace falta y te enviamos una propuesta con precio y plazos.',
      'intro.paso1': 'Nos cuentas tu idea',
      'intro.paso2': 'La revisamos',
      'intro.paso3': 'Reunión de feedback',
      'intro.paso4': 'Propuesta con precio',
      'intro.empezar': 'Empezar',
      'intro.hayBorrador': 'Tienes una idea a medio contar guardada en este navegador.',
      'intro.continuar': 'Continuar donde lo dejaste',
      'intro.deNuevo': 'Empezar de nuevo',
      'intro.seguro': '¿Seguro? Pulsa otra vez para borrar el borrador',
      'intro.ultimo': 'Ver el seguimiento de mi última idea',

      'q.tipo.t': '¿Qué quieres crear?',
      'q.tipo.a': 'Puedes elegir varias.',
      'q.problema.t': '¿Qué problema resuelve tu idea?',
      'q.problema.a': 'Cuéntalo como se lo contarías a un amigo.',
      'q.problema.ej': 'Los dueños de mascotas tienen que llamar para pedir cita y la clínica pierde mucho tiempo al teléfono…',
      'q.funciones.t': '¿Qué funciones tendría?',
      'q.funciones.a': 'Lo que debería poder hacer cada persona que la use.',
      'q.funciones.ej': 'Reservar cita, pagar por adelantado, recibir recordatorios, ver el historial de la mascota…',
      'q.publico.t': '¿A quién va dirigida?',
      'q.publico.a': 'Quién la usará y quién la paga, si no es la misma persona.',
      'q.publico.ej': 'Dueños de mascotas de 25 a 50 años; la paga la clínica.',
      'q.paises.t': '¿Dónde se usará?',
      'q.paises.a': 'Países o continentes. Puedes elegir varios o escribir otro.',
      'q.paises.otro': 'Otro país o región',
      'q.paises.anadir': 'Añadir',
      'q.paises.quitar': 'Quitar {p}',
      'q.pagos.t': '¿Necesitas cobrar pagos?',
      'q.pagos.a': 'Te creamos las pasarelas de pago para los países que elijas.',
      'q.alojamiento.t': '¿Dónde quieres alojarla?',
      'q.alojamiento.a': 'Nosotros podemos alojarla y mantenerla.',
      'q.presupuesto.t': '¿Qué presupuesto tienes (en USD)?',
      'q.presupuesto.a': 'Orientativo, en dólares (USD). Nos ayuda a proponerte la opción que encaja.',
      'q.plazo.t': '¿Para cuándo la necesitas?',
      'q.plazo.a': 'Una idea aproximada nos basta.',
      'q.contacto.t': '¿Cómo te contactamos?',
      'q.contacto.a': 'Solo para esta propuesta. Detectamos tu zona horaria para la reunión.',

      'op.tipo.app': 'App móvil',
      'op.tipo.web': 'Web',
      'op.tipo.tienda': 'Tienda online',
      'op.tipo.negocio': 'Negocio',
      'op.tipo.marca': 'Marca',
      'op.tipo.concepto': 'Concepto',
      'op.tipo.otro': 'Otro',
      'op.pagos.un_pais': 'Sí, en un país',
      'op.pagos.varios_paises': 'Sí, en varios países',
      'op.pagos.todavia_no': 'Todavía no',
      'op.pagos.no_se': 'No lo sé',
      'op.alojamiento.forzinova': 'En Forzinova',
      'op.alojamiento.propio': 'En mi dominio o servidor',
      'op.alojamiento.aconsejar': 'Aconsejadme',
      'op.presupuesto.<1000': 'Menos de 1.000 USD',
      'op.presupuesto.1000-3000': '1.000 – 3.000 USD',
      'op.presupuesto.3000-8000': '3.000 – 8.000 USD',
      'op.presupuesto.8000-20000': '8.000 – 20.000 USD',
      'op.presupuesto.>20000': 'Más de 20.000 USD',
      'op.presupuesto.no_se': 'No lo sé',
      'op.plazo.urgente': 'Lo antes posible',
      'op.plazo.1-3m': '1 – 3 meses',
      'op.plazo.3-6m': '3 – 6 meses',
      'op.plazo.sin_prisa': 'Sin prisa',
      'paises.lista': 'Venezuela|Colombia|México|España|EE. UU.|Latinoamérica|Europa|Todo el mundo',

      'modo.grupo': 'Cómo quieres responder',
      'modo.texto': 'Escribir',
      'modo.audio': 'Hablar',
      'modo.tieneAudio': 'Tienes un audio grabado en «Hablar».',
      'modo.tieneTexto': 'También tienes texto escrito en «Escribir».',
      'audio.grabar': 'Grabar audio',
      'audio.parar': 'Parar la grabación',
      'audio.nota': 'Pulsa el hexágono y habla. Máximo 3 minutos. También puedes subir un archivo de audio.',
      'audio.grabando': 'Grabando… pulsa el hexágono otra vez para parar.',
      'audio.listo': 'Audio guardado ({dur}). Lo transcribimos nosotros. Pulsa el hexágono para grabar otro.',
      'audio.archivoListo': 'Archivo «{nombre}» guardado. Lo transcribimos nosotros.',
      'audio.subir': 'Subir un archivo de audio',
      'audio.quitar': 'Quitar audio',
      'audio.escuchar': 'Escuchar tu audio',
      'audio.sinMicro': 'No hemos podido usar el micrófono. Revisa el permiso del navegador o sube un archivo de audio.',
      'audio.sinSoporte': 'Este navegador no permite grabar. Sube un archivo de audio o escribe tu respuesta.',
      'audio.cortado': 'Hemos parado la grabación al llegar a 3 minutos.',
      'audio.largo': 'El audio dura más de 3 minutos. Sube uno más corto.',
      'audio.e413': 'El audio supera los 8 MB. Graba uno más corto o sube otro archivo.',
      'audio.e415': 'Ese formato de audio no se admite. Graba de nuevo o sube un archivo webm, ogg, mp4/m4a, mp3 o wav.',
      'audio.vacio': 'El audio ha llegado vacío. Grábalo de nuevo o sube otro archivo.',
      'audio.falta': 'No encontramos el audio de esta pregunta en este navegador. Grábalo de nuevo o sube un archivo.',
      'audio.noGuardado': 'No se pudo guardar este audio en el navegador; envíalo ahora o usa un audio más corto.',

      'c.nombre': 'Nombre',
      'c.correo': 'Correo',
      'c.whatsapp': 'WhatsApp (opcional)',
      'c.pais': 'País (opcional)',
      'c.zona': 'Zona horaria',
      'c.zonaAyuda': 'Detectada en tu navegador. Cámbiala si no es correcta.',
      'c.trampa': 'No rellenes este campo',
      'c.consentA': 'Acepto que Forzinova trate estos datos y mis audios solo para preparar esta propuesta, según la ',
      'c.consentLink': 'política de privacidad',
      'c.consentB': '.',

      'err.tipo': 'Elige al menos una opción.',
      'err.abierta': 'Escribe una respuesta o graba un audio.',
      'err.largo': 'Máximo 4000 caracteres.',
      'err.paises': 'Elige o escribe entre 1 y 12 países o regiones.',
      'err.paisLargo': 'Cada país debe tener entre 2 y 40 caracteres.',
      'err.una': 'Elige una opción.',
      'err.nombre': 'Escribe tu nombre (de 2 a 80 caracteres).',
      'err.correo': 'Escribe un correo válido.',
      'err.whatsapp': 'Máximo 40 caracteres.',
      'err.pais': 'Máximo 60 caracteres.',
      'err.zona': 'Máximo 60 caracteres.',
      'err.consent': 'Necesitamos tu consentimiento para enviar la idea.',
      'err.revisa': 'Revisa los datos marcados en esta pregunta.',

      'nav.progreso': 'Pregunta {n} de {total}',
      'nav.atras': '← Atrás',
      'nav.siguiente': 'Siguiente →',
      'nav.enviar': 'Enviar mi idea',
      'nav.enviarAudio': 'Enviar el audio',
      'nav.enviando': 'Enviando…',
      'nav.guardado': 'Borrador guardado en este navegador',
      'nav.guardando': 'Guardando…',
      'nav.sinGuardar': 'Este navegador no permite guardar el borrador',
      'nav.errorGuardar': 'No se ha podido guardar el último cambio en este navegador',

      'envio.sinRed': 'No hemos podido enviarlo. Tu idea está guardada en este navegador y la enviaremos sola en cuanto haya conexión.',
      'envio.titulo': 'Tu idea está a salvo',
      'envio.proximo': 'Próximo intento automático en {t}.',
      'envio.reintentar': 'Reintentar ahora',
      'envio.enviando': 'Enviando tu idea…',
      'envio.audio': 'Subiendo audio {n} de {total}…',
      'envio.sinRedSinGuardar': 'No hemos podido enviarlo y este navegador no permite guardarlo: no cierres esta página; lo reintentaremos sola.',
      'envio.e429': 'Has enviado demasiadas ideas seguidas. Inténtalo de nuevo más tarde.',
      'envio.e413': 'Tus respuestas son demasiado largas para enviarlas. Acorta los textos y vuelve a pulsar «Enviar mi idea».',
      'envio.e400': 'El servidor no ha entendido el envío. Recarga la página y vuelve a enviarlo: tu borrador sigue guardado.',
      'envio.e422': 'Hay datos que revisar antes de enviar. Te llevamos a la primera pregunta con errores.',
      'envio.error': 'No hemos podido enviarlo. Revisa tus respuestas y vuelve a intentarlo; si sigue fallando, escríbenos a appfactory@forzinova.com.',
      'envio.reparar': 'Tu idea ya está registrada, pero falta un audio. Corrígelo aquí y pulsa «Enviar el audio».',

      'hecho.titulo': 'Recibido. Tu ticket es',
      'hecho.p': 'Guarda este enlace privado: con él ves en qué punto está tu idea. Quien lo tenga puede verla, así que no lo compartas.',
      'hecho.enlace': 'Tu enlace privado de seguimiento',
      'hecho.copiar': 'Copiar enlace',
      'hecho.copiado': 'Enlace copiado',
      'hecho.noCopiado': 'No se ha podido copiar. Selecciona el enlace y cópialo a mano.',
      'hecho.ver': 'Ver mi seguimiento →',
      'hecho.otra': 'Contar otra idea',
      'hecho.trampa': 'Hemos recibido tu envío.',
      'hecho.sinAudio': 'La hemos recibido sin ese audio.',
      'ya.titulo': 'Esta idea ya está enviada. Tu ticket es',
      'ya.p': 'Se envió desde esta u otra pestaña o ventana. Los cambios hechos después no se han enviado.',
      'ya.nueva': 'Empezar una idea nueva',
      'reparar.titulo': 'Tu idea ya está registrada',
      'reparar.p': 'Falta un audio que no hemos podido recibir. Vuelve a grabarlo o súbelo, o sigue sin él.',
      'reparar.regrabar': 'Volver a grabar o subir',
      'reparar.sinAudio': 'Seguir sin este audio',
      'reparar.ver': 'Ver seguimiento',

      'seg.cargando': 'Cargando tu seguimiento…',
      'seg.noEncontrado': 'No encontramos ese seguimiento',
      'seg.noEncontradoP': 'Revisa que el enlace esté completo. Si enviaste la idea más de una vez, vale el último enlace que te mostramos.',
      'seg.ultimo': 'Abrir el último enlace guardado en este navegador',
      'seg.nueva': 'Contar una idea',
      'seg.sinRed': 'No hemos podido conectar con el servidor. Inténtalo de nuevo en unos minutos.',
      'seg.reintentar': 'Reintentar',
      'seg.ticket': 'Ticket {id}',
      'seg.audioTitulo': 'Idea enviada por audio',
      'seg.lineaTitulo': 'En qué punto está',
      'seg.mensaje': 'Mensaje de Forzinova',
      'seg.responder': 'Tu respuesta',
      'seg.enviarRespuesta': 'Enviar respuesta',
      'seg.respondido': 'Gracias. Hemos recibido tu respuesta y seguimos revisando tu idea.',
      'seg.e409': 'Ahora mismo no necesitamos una respuesta tuya.',
      'seg.e422': 'Escribe una respuesta de 1 a 4000 caracteres.',
      'seg.errorRespuesta': 'No hemos podido enviar tu respuesta. Inténtalo de nuevo.',
      'seg.actualizar': 'Actualizar',

      'paso.recibida': 'Idea recibida',
      'paso.revision': 'Revisión',
      'paso.aprobada': 'Aprobada',
      'paso.rechazada': 'No seguimos adelante',
      'paso.reunion': 'Reunión de feedback',
      'paso.propuesta': 'Propuesta con precio y plazos',
      'paso.decision': 'Decides',

      'est.nuevo.t': 'Hemos recibido tu idea',
      'est.nuevo.p': 'Está en la cola para revisarla. Aquí verás cada paso.',
      'est.en_revision.t': 'Estamos revisando tu idea',
      'est.en_revision.p': 'La estamos leyendo con calma. Si necesitamos algo más, te lo pediremos aquí.',
      'est.info_pedida.t': 'Necesitamos un dato más',
      'est.info_pedida.p': 'Lee nuestro mensaje y respóndenos aquí mismo.',
      'est.rechazado.t': 'Esta vez no podemos hacerla',
      'est.rechazado.p': 'Gracias por contarnos tu idea.',
      'est.aprobado.t': 'Tu idea está aprobada',
      'est.aprobado.p': 'El siguiente paso es la reunión de feedback o, si no hace falta, la propuesta. Te avisaremos.',
      'est.reunion_agendada.t': 'Reunión agendada',
      'est.reunion_agendada.p': 'Hablaremos de tu idea en la reunión de feedback.',
      'est.reunion_hecha.t': 'Estamos preparando tu propuesta',
      'est.reunion_hecha.p': 'Con lo que hablamos, preparamos la propuesta con precio y plazos.',
      'est.propuesta_borrador.t': 'Estamos preparando tu propuesta',
      'est.propuesta_borrador.p': 'Preparamos la propuesta con precio y plazos.',
      'est.propuesta_enviada.t': 'Tu propuesta está lista',
      'est.propuesta_enviada.p': 'Te la hemos enviado. Ahora te toca decidir.',
      'est.negociando.t': 'Estamos ajustando la propuesta',
      'est.negociando.p': 'Seguimos hablando para que encaje contigo.',
      'est.aceptada.t': 'Propuesta aceptada',
      'est.aceptada.p': 'Gracias por confiar en Forzinova.',
      'est.no_aceptada.t': 'Propuesta no aceptada',
      'est.no_aceptada.p': 'Gracias por contarnos tu idea. Aquí estaremos si quieres retomarla.',

      '404.titulo': 'Esta página no existe',
      '404.p': 'Puede que el enlace esté incompleto.',
      '404.inicio': 'Ir al formulario',
    },

    en: {
      'pagina.titulo': 'App Factory · Forzinova · Tell us your idea',
      'pagina.tituloSeg': 'Your idea status · App Factory · Forzinova',
      'pagina.titulo404': 'Page not found · App Factory · Forzinova',
      'idioma.grupo': 'Language',
      'marca.inicio': 'Forzinova App Factory, home',
      'pie.sede': 'Forzinova · San Antonio de los Altos (Venezuela)',
      'pie.contacto': 'Contact:',
      'pie.privacidad': 'Privacy',
      'saltar': 'Skip to content',

      'intro.h1a': 'Tell us your idea.',
      'intro.h1b': 'We build it.',
      'intro.p': 'Answer a few questions in writing or with your voice. We review your idea, fine-tune it with you in a feedback meeting if needed and send you a proposal with price and timeline.',
      'intro.paso1': 'You tell us your idea',
      'intro.paso2': 'We review it',
      'intro.paso3': 'Feedback meeting',
      'intro.paso4': 'Proposal with price',
      'intro.empezar': 'Start',
      'intro.hayBorrador': 'You have a half-told idea saved in this browser.',
      'intro.continuar': 'Continue where you left off',
      'intro.deNuevo': 'Start over',
      'intro.seguro': 'Sure? Press again to delete the draft',
      'intro.ultimo': 'See the status of my last idea',

      'q.tipo.t': 'What do you want to create?',
      'q.tipo.a': 'You can choose several.',
      'q.problema.t': 'What problem does your idea solve?',
      'q.problema.a': 'Tell it as you would tell a friend.',
      'q.problema.ej': 'Pet owners have to call to book an appointment and the clinic wastes a lot of time on the phone…',
      'q.funciones.t': 'What features would it have?',
      'q.funciones.a': 'What each person using it should be able to do.',
      'q.funciones.ej': 'Book appointments, pay in advance, get reminders, see the pet’s history…',
      'q.publico.t': 'Who is it for?',
      'q.publico.a': 'Who will use it and who pays for it, if not the same person.',
      'q.publico.ej': 'Pet owners aged 25 to 50; the clinic pays for it.',
      'q.paises.t': 'Where will it be used?',
      'q.paises.a': 'Countries or continents. Choose several or type another one.',
      'q.paises.otro': 'Another country or region',
      'q.paises.anadir': 'Add',
      'q.paises.quitar': 'Remove {p}',
      'q.pagos.t': 'Do you need to take payments?',
      'q.pagos.a': 'We set up the payment gateways for the countries you choose.',
      'q.alojamiento.t': 'Where do you want to host it?',
      'q.alojamiento.a': 'We can host and maintain it for you.',
      'q.presupuesto.t': 'What is your budget (in USD)?',
      'q.presupuesto.a': 'A rough figure in US dollars (USD). It helps us propose the option that fits.',
      'q.plazo.t': 'When do you need it?',
      'q.plazo.a': 'A rough idea is enough.',
      'q.contacto.t': 'How do we reach you?',
      'q.contacto.a': 'Only for this proposal. We detect your time zone for the meeting.',

      'op.tipo.app': 'Mobile app',
      'op.tipo.web': 'Website',
      'op.tipo.tienda': 'Online store',
      'op.tipo.negocio': 'Business',
      'op.tipo.marca': 'Brand',
      'op.tipo.concepto': 'Concept',
      'op.tipo.otro': 'Other',
      'op.pagos.un_pais': 'Yes, in one country',
      'op.pagos.varios_paises': 'Yes, in several countries',
      'op.pagos.todavia_no': 'Not yet',
      'op.pagos.no_se': 'I don’t know',
      'op.alojamiento.forzinova': 'With Forzinova',
      'op.alojamiento.propio': 'On my own domain or server',
      'op.alojamiento.aconsejar': 'Advise me',
      'op.presupuesto.<1000': 'Under USD 1,000',
      'op.presupuesto.1000-3000': 'USD 1,000 – 3,000',
      'op.presupuesto.3000-8000': 'USD 3,000 – 8,000',
      'op.presupuesto.8000-20000': 'USD 8,000 – 20,000',
      'op.presupuesto.>20000': 'Over USD 20,000',
      'op.presupuesto.no_se': 'I don’t know',
      'op.plazo.urgente': 'As soon as possible',
      'op.plazo.1-3m': '1 – 3 months',
      'op.plazo.3-6m': '3 – 6 months',
      'op.plazo.sin_prisa': 'No rush',
      'paises.lista': 'Venezuela|Colombia|Mexico|Spain|USA|Latin America|Europe|Worldwide',

      'modo.grupo': 'How you want to answer',
      'modo.texto': 'Write',
      'modo.audio': 'Speak',
      'modo.tieneAudio': 'You have a recording in “Speak”.',
      'modo.tieneTexto': 'You also have text in “Write”.',
      'audio.grabar': 'Record audio',
      'audio.parar': 'Stop recording',
      'audio.nota': 'Press the hexagon and speak. 3 minutes maximum. You can also upload an audio file.',
      'audio.grabando': 'Recording… press the hexagon again to stop.',
      'audio.listo': 'Audio saved ({dur}). We transcribe it ourselves. Press the hexagon to record another one.',
      'audio.archivoListo': 'File “{nombre}” saved. We transcribe it ourselves.',
      'audio.subir': 'Upload an audio file',
      'audio.quitar': 'Remove audio',
      'audio.escuchar': 'Listen to your audio',
      'audio.sinMicro': 'We couldn’t use the microphone. Check the browser permission or upload an audio file.',
      'audio.sinSoporte': 'This browser can’t record. Upload an audio file or write your answer.',
      'audio.cortado': 'We stopped the recording at 3 minutes.',
      'audio.largo': 'The audio is longer than 3 minutes. Upload a shorter one.',
      'audio.e413': 'The audio is larger than 8 MB. Record a shorter one or upload another file.',
      'audio.e415': 'That audio format isn’t supported. Record again or upload a webm, ogg, mp4/m4a, mp3 or wav file.',
      'audio.vacio': 'The audio arrived empty. Record it again or upload another file.',
      'audio.falta': 'We can’t find this question’s audio in this browser. Record it again or upload a file.',
      'audio.noGuardado': 'This audio couldn’t be saved in the browser; send it now or use a shorter audio.',

      'c.nombre': 'Name',
      'c.correo': 'Email',
      'c.whatsapp': 'WhatsApp (optional)',
      'c.pais': 'Country (optional)',
      'c.zona': 'Time zone',
      'c.zonaAyuda': 'Detected from your browser. Change it if it’s wrong.',
      'c.trampa': 'Do not fill in this field',
      'c.consentA': 'I agree that Forzinova may process this data and my recordings only to prepare this proposal, as set out in the ',
      'c.consentLink': 'privacy policy',
      'c.consentB': '.',

      'err.tipo': 'Choose at least one option.',
      'err.abierta': 'Write an answer or record an audio.',
      'err.largo': '4000 characters maximum.',
      'err.paises': 'Choose or type between 1 and 12 countries or regions.',
      'err.paisLargo': 'Each country must have between 2 and 40 characters.',
      'err.una': 'Choose one option.',
      'err.nombre': 'Type your name (2 to 80 characters).',
      'err.correo': 'Type a valid email.',
      'err.whatsapp': '40 characters maximum.',
      'err.pais': '60 characters maximum.',
      'err.zona': '60 characters maximum.',
      'err.consent': 'We need your consent to send the idea.',
      'err.revisa': 'Check the highlighted data in this question.',

      'nav.progreso': 'Question {n} of {total}',
      'nav.atras': '← Back',
      'nav.siguiente': 'Next →',
      'nav.enviar': 'Send my idea',
      'nav.enviarAudio': 'Send the audio',
      'nav.enviando': 'Sending…',
      'nav.guardado': 'Draft saved in this browser',
      'nav.guardando': 'Saving…',
      'nav.sinGuardar': 'This browser can’t save the draft',
      'nav.errorGuardar': 'The last change couldn’t be saved in this browser',

      'envio.sinRed': 'We couldn’t send it. Your idea is saved in this browser and we’ll send it automatically as soon as there’s a connection.',
      'envio.titulo': 'Your idea is safe',
      'envio.proximo': 'Next automatic attempt in {t}.',
      'envio.reintentar': 'Retry now',
      'envio.enviando': 'Sending your idea…',
      'envio.audio': 'Uploading audio {n} of {total}…',
      'envio.sinRedSinGuardar': 'We couldn’t send it and this browser can’t save it: don’t close this page; we’ll retry automatically.',
      'envio.e429': 'You have sent too many ideas in a row. Please try again later.',
      'envio.e413': 'Your answers are too long to send. Shorten the texts and press “Send my idea” again.',
      'envio.e400': 'The server didn’t understand the submission. Reload the page and send it again: your draft is still saved.',
      'envio.e422': 'Some data needs checking before sending. We’ll take you to the first question with errors.',
      'envio.error': 'We couldn’t send it. Check your answers and try again; if it keeps failing, write to appfactory@forzinova.com.',
      'envio.reparar': 'Your idea is already registered, but one audio is missing. Fix it here and press “Send the audio”.',

      'hecho.titulo': 'Received. Your ticket is',
      'hecho.p': 'Keep this private link: it shows where your idea stands. Anyone with it can see it, so don’t share it.',
      'hecho.enlace': 'Your private status link',
      'hecho.copiar': 'Copy link',
      'hecho.copiado': 'Link copied',
      'hecho.noCopiado': 'Couldn’t copy. Select the link and copy it by hand.',
      'hecho.ver': 'See my status →',
      'hecho.otra': 'Tell another idea',
      'hecho.trampa': 'We have received your submission.',
      'hecho.sinAudio': 'We have received it without that audio.',
      'ya.titulo': 'This idea has already been sent. Your ticket is',
      'ya.p': 'It was sent from this or another tab or window. Changes made afterwards have not been sent.',
      'ya.nueva': 'Start a new idea',
      'reparar.titulo': 'Your idea is already registered',
      'reparar.p': 'One audio couldn’t be received. Record or upload it again, or continue without it.',
      'reparar.regrabar': 'Record or upload again',
      'reparar.sinAudio': 'Continue without this audio',
      'reparar.ver': 'See status',

      'seg.cargando': 'Loading your status…',
      'seg.noEncontrado': 'We can’t find that status page',
      'seg.noEncontradoP': 'Check that the link is complete. If you sent the idea more than once, the last link we showed you is the valid one.',
      'seg.ultimo': 'Open the last link saved in this browser',
      'seg.nueva': 'Tell us an idea',
      'seg.sinRed': 'We couldn’t reach the server. Please try again in a few minutes.',
      'seg.reintentar': 'Retry',
      'seg.ticket': 'Ticket {id}',
      'seg.audioTitulo': 'Idea sent by audio',
      'seg.lineaTitulo': 'Where it stands',
      'seg.mensaje': 'Message from Forzinova',
      'seg.responder': 'Your answer',
      'seg.enviarRespuesta': 'Send answer',
      'seg.respondido': 'Thank you. We have received your answer and keep reviewing your idea.',
      'seg.e409': 'We don’t need an answer from you right now.',
      'seg.e422': 'Write an answer of 1 to 4000 characters.',
      'seg.errorRespuesta': 'We couldn’t send your answer. Please try again.',
      'seg.actualizar': 'Refresh',

      'paso.recibida': 'Idea received',
      'paso.revision': 'Review',
      'paso.aprobada': 'Approved',
      'paso.rechazada': 'Not going ahead',
      'paso.reunion': 'Feedback meeting',
      'paso.propuesta': 'Proposal with price and timeline',
      'paso.decision': 'You decide',

      'est.nuevo.t': 'We have received your idea',
      'est.nuevo.p': 'It is queued for review. You’ll see every step here.',
      'est.en_revision.t': 'We are reviewing your idea',
      'est.en_revision.p': 'We are reading it carefully. If we need anything else, we’ll ask you here.',
      'est.info_pedida.t': 'We need one more detail',
      'est.info_pedida.p': 'Read our message and answer right here.',
      'est.rechazado.t': 'We can’t take it on this time',
      'est.rechazado.p': 'Thank you for telling us your idea.',
      'est.aprobado.t': 'Your idea is approved',
      'est.aprobado.p': 'The next step is the feedback meeting or, if it isn’t needed, the proposal. We’ll let you know.',
      'est.reunion_agendada.t': 'Meeting scheduled',
      'est.reunion_agendada.p': 'We’ll talk about your idea in the feedback meeting.',
      'est.reunion_hecha.t': 'We are preparing your proposal',
      'est.reunion_hecha.p': 'With what we discussed, we are preparing the proposal with price and timeline.',
      'est.propuesta_borrador.t': 'We are preparing your proposal',
      'est.propuesta_borrador.p': 'We are preparing the proposal with price and timeline.',
      'est.propuesta_enviada.t': 'Your proposal is ready',
      'est.propuesta_enviada.p': 'We have sent it to you. Now it’s your turn to decide.',
      'est.negociando.t': 'We are adjusting the proposal',
      'est.negociando.p': 'We keep talking so that it fits you.',
      'est.aceptada.t': 'Proposal accepted',
      'est.aceptada.p': 'Thank you for trusting Forzinova.',
      'est.no_aceptada.t': 'Proposal not accepted',
      'est.no_aceptada.p': 'Thank you for telling us your idea. We’re here if you want to pick it up again.',

      '404.titulo': 'This page doesn’t exist',
      '404.p': 'The link may be incomplete.',
      '404.inicio': 'Go to the form',
    },
  };

  const IDIOMAS = ['es', 'en'];
  const CLAVE_IDIOMA = 'af-idioma';
  const CLAVE_SEGUIMIENTOS = 'af-seguimientos';
  const LOCAL = location.hostname === '127.0.0.1';

  function leerLocal(clave) {
    try { return localStorage.getItem(clave); } catch (e) { return null; }
  }
  function escribirLocal(clave, valor) {
    try { localStorage.setItem(clave, valor); return true; } catch (e) { return false; }
  }

  function idiomaInicial() {
    const guardado = leerLocal(CLAVE_IDIOMA);
    if (IDIOMAS.includes(guardado)) return guardado;
    const nav = (navigator.language || 'es').slice(0, 2).toLowerCase();
    return nav === 'en' ? 'en' : 'es';
  }

  let idioma = idiomaInicial();
  const oyentes = [];

  // Traduce una clave y sustituye {variables}. Si falta en inglés, usa el español.
  function t(clave, vars) {
    let s = (TEXTOS[idioma] && TEXTOS[idioma][clave]) ?? TEXTOS.es[clave] ?? clave;
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? String(vars[k]) : m));
    return s;
  }

  // Pinta los textos fijos marcados con data-t, data-t-placeholder y data-t-aria.
  function aplicarTextos(raiz) {
    const r = raiz || document;
    r.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
    r.querySelectorAll('[data-t-placeholder]').forEach((el) => { el.placeholder = t(el.dataset.tPlaceholder); });
    r.querySelectorAll('[data-t-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.tAria)); });
    document.documentElement.lang = idioma;
    const tituloClave = document.body && document.body.dataset.titulo;
    if (tituloClave) document.title = t(tituloClave);
    document.querySelectorAll('.idioma button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.idioma === idioma)));
  }

  function ponerIdioma(nuevo) {
    if (!IDIOMAS.includes(nuevo) || nuevo === idioma) return;
    idioma = nuevo;
    escribirLocal(CLAVE_IDIOMA, nuevo);
    aplicarTextos();
    oyentes.forEach((fn) => fn(nuevo));
  }

  // Enlaces de seguimiento guardados (siempre el último token recibido de cada ticket).
  function seguimientos() {
    try {
      const l = JSON.parse(leerLocal(CLAVE_SEGUIMIENTOS) || '[]');
      return Array.isArray(l) ? l.filter((x) => x && typeof x.id === 'string' && typeof x.token === 'string') : [];
    } catch (e) { return []; }
  }
  function guardarSeguimiento(id, token) {
    const l = seguimientos().filter((x) => x.id !== id);
    l.unshift({ id, token, enlace: enlaceSeguimiento(token), fecha: new Date().toISOString() });
    escribirLocal(CLAVE_SEGUIMIENTOS, JSON.stringify(l.slice(0, 10)));
  }

  // En producción el enlace es el del dominio público; en la prueba local, el del servidor local.
  function enlaceSeguimiento(token) {
    const base = LOCAL ? location.origin : 'https://appfactory.forzinova.com';
    return `${base}/t/#k=${encodeURIComponent(token)}`;
  }

  window.AF = {
    API: LOCAL ? 'http://127.0.0.1:3901/api/af' : 'https://apidev.forzinova.com/api/af',
    PRIVACIDAD: 'https://forzinova.com/privacidad/#app-factory',
    t,
    idioma: () => idioma,
    ponerIdioma,
    aplicarTextos,
    alCambiarIdioma: (fn) => oyentes.push(fn),
    seguimientos,
    guardarSeguimiento,
    enlaceSeguimiento,
    locale: () => (idioma === 'en' ? 'en-GB' : 'es-VE'),
  };

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.idioma button').forEach((b) => b.addEventListener('click', () => ponerIdioma(b.dataset.idioma)));
    aplicarTextos();
  });
}());
