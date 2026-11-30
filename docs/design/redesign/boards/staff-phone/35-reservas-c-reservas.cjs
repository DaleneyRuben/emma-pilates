// «Reservas de …» and its history (client-bookings-screen.tsx, client-records-header.tsx, client-history-screen.tsx, mobile-core's
// ClassHistoryList) and «Reprogramar clase» (assistant-reschedule-screen.tsx). The bookings keep the file's tab (Clientas);
// rescheduling is a task (no tab bar) whose foot ends the content (rule 27). One card per booking with its action after a hairline;
// the confirmation and the brief notices are the client app's (BrandToast and ConfirmationSheet, 25-mis-reservas-0-piezas.cjs).
const Z = require('./35-reservas-0-piezas.cjs');

const { X, R, U, K, P, S, C, h, tx, icon, para, tarea, registros, lista, aviso } = Z;
const board = X.board('Reservas · reservas e historial');

// --- Próximas ------------------------------------------------------------------------------------------------------------------------
// Right after booking today's 18:00: the new booking leads, Saturday's waitlist, Monday (Wednesday and Friday follow under the notice).
const tras = registros({ body: [lista(['hoy', 'espera', 'lun'])], over: R.toast('Reserva confirmada', 'Mat Pilates · Viernes 27 de noviembre · 18:00 – 18:50') });
// The confirmation over the list: the booking as one fact, what happens, the Destructivo outline and «No, volver».
const hoja = S.sheet({ title: '¿Cancelar esta reserva de Lucía Fernández?', text: 'La clase vuelve a su plan y le avisamos.', body: R.fact('cal', 'Mat Pilates · Viernes 27 de noviembre, 18:00'),
  actions: [P.btn('Sí, cancelar la reserva', { kind: 'danger', href: 'E-R08a.dc.html' }), P.link('No, volver')] });
const cancelar = registros({ body: [lista(['hoy', 'espera', 'lun'])], over: hoja });
// Cancelled: the booking leaves the list and BrandToast says the class went back to her plan.
const cancelada = registros({ body: [lista(['espera', 'lun', 'norte'])], over: R.toast('Reserva cancelada', 'La clase volvió a su plan') });
// Before today's booking: Wednesday's class is at Norte, outside the assistant's branches: the extra line and the action off.
const ajena = registros({ body: [lista(['lun', 'norte', 'vie'])] });
// The cancellation failed: NoticeRow under the tabs, the list unchanged.
const errorCancelar = registros({ failure: 'No pudimos cancelar la reserva. Inténtalo de nuevo.', body: [lista(['hoy', 'espera', 'lun'])] });
// Valeria Quiroga bought her plan today and has nothing booked: the empty state with «Reservar una clase».
const VALERIA = { first: 'Valeria', name: 'Valeria Quiroga' };
const vacia = registros({ ...VALERIA, body: [S.empty({ fig: 'side.png', title: 'No tiene reservas próximas', text: 'Puedes reservarle una clase desde el horario del estudio.', action: P.btn('Reservar una clase', { href: X.F.reservar }) })] });

// --- Historial ------------------------------------------------------------------------------------------------------------------------
// ClassHistoryList as the client's C05d draws it, led by «Asistió a»: Lucía's 11 classes before today (today's 08:00 is her 12th).
const resumen = (text) => h('div', { style: `${P.HERO}padding:18px 20px 20px;display:flex;flex-direction:column;gap:4px;min-height:92px;box-sizing:border-box;justify-content:center`, 'data-c': 'tarjeta-principal' },
  P.fig('cobra_w.png', { w: 150, top: 2, right: -34 }), tx('compacto', 'Asistió a', 'position:relative'), tx('titulo-seccion', text, 'position:relative;max-width:240px'));
const clase = (top, type, trainer) => ({ type, top, title: type, sub: `${trainer} · Achumani` });
const historial = registros({ hist: true, body: [resumen('11 clases desde octubre'), P.sec('Noviembre 2026', '8 clases'), P.rows([clase('mié 25 nov · 08:00', 'Mat Pilates', 'Daniela Ortiz'),
  clase('lun 23 nov · 09:00', 'Mat Pilates', 'Daniela Ortiz'), clase('vie 20 nov · 08:00', 'Mat Pilates', 'Daniela Ortiz'), clase('mié 18 nov · 18:30', 'Reformer Pilates', 'Camila Rojas')])] });
// Valeria has not attended a class yet (today's 08:00 is not saved): one sentence, as the code has no next step here.
const sinHistorial = registros({ ...VALERIA, hist: true, body: [S.empty({ fig: 'cobra.png', title: 'Todavía no tomó clases', text: 'Aquí verás las clases a las que asistió.' })] });

// --- Reprogramar clase ------------------------------------------------------------------------------------------------------------------
// The booking she leaves on the soft inset, the rule, then the same-day classes with free places; the chosen one in rosa profundo.
const actual = (type, line) => h('div', { style: `display:flex;flex-direction:column;gap:4px;padding:14px 16px;border-radius:${Z.RADIO.tarjeta}px;background:${C.r50};border:1px solid ${C.r200}`, 'data-c': 'reserva-actual' }, tx('etiqueta', 'Reserva actual'), tx('titulo-fila', type), tx('secundario', line));
const regla = (text, style = 'titulo-fila') => P.card(tx(style, text), 'padding:12px 16px');
const opcion = (hour, type, trainer, free, sel) => P.card(P.row({ type, top: hour, title: type, sub: trainer, pill: [free], sel, href: '#', chev: false }), 'overflow:hidden', { 'data-c': 'opcion' });
// reprogramar({ who, back, current, options, foot }) — the foot only when there are options (the code's FooterPanel).
const reprogramar = (o) => tarea({ title: 'Reprogramar clase', back: o.back, href: Z.N.reservas, body: [o.who, o.current, regla('Puedes cambiarla por otra clase disponible el mismo día.'), ...o.options,
  o.foot && h('div', { style: 'display:flex;flex-direction:column;gap:8px;margin-top:4px', 'data-c': 'pie-de-accion' }, o.foot)] });
// Sofía Guzmán's 11:00 Cadillac starts in 79 minutes (inside 2 h 30): the one other class with places today at Achumani is 18:00.
const SOFIA = { who: para('SG', 'Sofía Guzmán', { action: 'Viendo reservas de' }), back: 'Reservas de Sofía', current: actual('Cadillac', 'Daniela Ortiz · 11:00 – 11:50'), options: [opcion('18:00', 'Mat Pilates', 'Daniela Ortiz', '3 lugares libres', true)] };
const cambio = reprogramar({ ...SOFIA, foot: [P.btn('Confirmar cambio', { href: Z.N.reservas })] });
const rechazado = reprogramar({ ...SOFIA, foot: [h('div', 'display:flex;justify-content:center', U.fallo('No pudimos reprogramar la reserva. Inténtalo de nuevo.')), P.btn('Confirmar cambio', { href: Z.N.reservas })] });

module.exports = [
  board('E-R07.dc.html', 'R07 · Reservas · próximas (tras reservar)', tras),
  board('E-R07a.dc.html', 'R07a · Reservas · reserva en una sucursal que no es tuya', ajena, ['EP-B-39']),
  board('E-R07b.dc.html', 'R07b · Reservas · no se pudo cancelar', errorCancelar, ['EP-B-40']),
  board('E-R08.dc.html', 'R08 · Reservas · ¿cancelar esta reserva?', cancelar),
  board('E-R08a.dc.html', 'R08a · Reservas · reserva cancelada', cancelada, ['EP-B-38']),
  board('E-R09.dc.html', 'R09 · Reservas · sin reservas próximas', vacia),
  board('E-R10.dc.html', 'R10 · Historial de clases', historial),
  board('E-R11.dc.html', 'R11 · Historial · vacío', sinHistorial),
  board('E-R12.dc.html', 'R12 · Reprogramar clase', cambio),
  board('E-R12b.dc.html', 'R12b · Reprogramar clase · cambio rechazado', rechazado, ['EP-B-42']),
];
