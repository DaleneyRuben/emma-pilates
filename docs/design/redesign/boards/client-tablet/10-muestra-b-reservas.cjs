// Checkpoint sample · Mis reservas and Reprogramar clase on a tablet.
// Mis reservas on a tablet as option 3 draws it (owner's decision 6, 2026-12-01): Próximas and Historial side by side, no selector
//   (see 20-b-reservas.cjs, whose pieces these boards reuse).
// 05Tb (CT-A-19) · no bookings: the empty state takes the Próximas half; her Historial stays beside it.
// 05Tc (CT-A-32) · ConfirmationSheet «¿Cancelar esta reserva?»: a bottom sheet across the whole 834 width (no max width, no dialog).
// Reprogramar clase (reschedule-screen.tsx:146-229): `TabletColumns` with the 300 pt column for «Tu reserva actual» and the rest for
//   the alternatives; no footer when they failed to load or there are none.
// 06Td · the other classes could not load (QueryFailure in the right column). 06Tb (CT-A-21) · no other classes today (StateScreen `inList`).
// Sample: today vie 27 nov 09:41, window 2 h 30 (formatCancellationWindow(150)); rescheduling is offered only inside the window, so
//   the booking to change is today's 11:00, as on the phone boards C06*.
const M = require('./10-muestra-0-piezas.cjs');
const K = require('../client-phone/25-mis-reservas-0-piezas.cjs');
const { P, S, h, tarea, angosta } = M;

const B = require('./20-b-reservas.cjs');
const L = { reservas: '05T-mis-reservas.dc.html', reservar: '03T-reservar.dc.html', cancelar: '05Tc-cancelar-reserva.dc.html' };
const reservas = (left, over) => B.lados(left, B.historial(), over);

const vacio = reservas([P.sec('Próximas'), S.empty({ fig: 'side.png', title: 'Aún no tienes reservas', text: 'Cuando reserves una clase, aparecerá aquí.', action: P.btn('Reservar una clase', { href: L.reservar }) })]);
const cancelar = reservas(B.proximas(), S.sheet({ title: '¿Cancelar esta reserva?',
  body: [K.fact('cal', 'Mat Pilates · lun 30 nov · 09:00', 'Daniela Ortiz · Achumani'), K.fact('undo', 'La clase vuelve a tu plan')],
  actions: [P.btn('Sí, cancelar reserva', { kind: 'danger' }), P.link('Volver', { href: L.reservas })] }));

// --- Reprogramar clase ------------------------------------------------------------------------------------------------------------
// «Tu reserva actual» as on the phone board (no «Se reemplaza» when there is nothing to change to).
const actual = () => [P.sec('Tu reserva actual'), P.rows([{ type: 'Reformer Pilates', top: 'Hoy · 11:00', title: 'Reformer Pilates', sub: '11:00 – 11:50 · Daniela Ortiz' }])];
const reprogramar = (derecha) => tarea({ title: 'Reprogramar clase', back: 'Mis reservas', href: L.reservas, body: angosta(actual(), [h('div', 'height:31px'), derecha]) });
const error = reprogramar(S.error({ icon: 'alert', text: 'No pudimos cargar las clases del día.', retry: 'Reintentar', retryKind: 'solid' }));
const sinOtras = reprogramar(S.empty({ fig: 'side.png', title: 'No hay otras clases hoy', text: 'Tu reserva sigue en pie. Si no puedes asistir, escríbenos al estudio.', action: P.btn('Volver a mis reservas', { href: L.reservas }) }));

const board = M.board('Muestra tablet · reservas');
module.exports = [
  board('05Tb-mis-reservas-vacio.dc.html', '05Tb · Mis reservas · vacío', vacio, { covers: ['CT-A-19'] }),
  board('05Tc-cancelar-reserva.dc.html', '05Tc · Mis reservas · hoja «¿Cancelar esta reserva?» a todo el ancho', cancelar, { covers: ['CT-A-32'] }),
  board('06Td-reprogramar-error.dc.html', '06Td · Reprogramar · no se pudieron cargar las clases del día', error),
  board('06Tb-reprogramar-sin-otras-clases.dc.html', '06Tb · Reprogramar · sin otras clases hoy', sinOtras, { covers: ['CT-A-21'] }),
];
