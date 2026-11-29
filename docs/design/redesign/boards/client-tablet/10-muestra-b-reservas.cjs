// Checkpoint sample · Mis reservas and Reprogramar clase on a tablet.
// Mis reservas (bookings-screen.tsx:225-338) on a tablet: the «Próximas / Historial» tabs ride at the end of the title's row, 340 wide
//   (ScreenHeader `action`, styles.wideTabs); the next booking is the main card at full width (NextBookingHero); the other bookings are
//   `TabletGrid` cards, two to a row (BookingCard: the class, its line, the action as a text link). There is no «Reservar otra clase»
//   button in the code (audit of 05T, CT-A-6), so these boards leave it out.
//   NextBookingHero says the day, the hour and class, «branch · trainer» and the free places; it has no «Cancelas gratis hasta…» line
//   (the phone boards carry it from the reference C05), and its attendees' initials are never drawn on a client board (rule 34).
// 05Tb (CT-A-19) · no bookings: StateScreen `centred` replaces the hero and the grid; the code's card stretches across the page.
// 05Tc (CT-A-32) · ConfirmationSheet «¿Cancelar esta reserva?»: a bottom sheet across the whole 834 width (no max width, no dialog).
// Reprogramar clase (reschedule-screen.tsx:146-229): `TabletColumns` with the 300 pt column for «Tu reserva actual» and the rest for
//   the alternatives; no footer when they failed to load or there are none.
// 06Td · the other classes could not load (QueryFailure in the right column). 06Tb (CT-A-21) · no other classes today (StateScreen `inList`).
// Sample: today vie 27 nov 09:41, window 2 h 30 (formatCancellationWindow(150)); rescheduling is offered only inside the window, so
//   the booking to change is today's 11:00, as on the phone boards C06*.
const M = require('./10-muestra-0-piezas.cjs');
const K = require('../client-phone/25-mis-reservas-0-piezas.cjs');
const { P, S, h, tarea, conBarra, angosta, grilla, ancha } = M;

const L = { reservas: '05T-mis-reservas.dc.html', historial: '07T-historial-de-clases.dc.html', reservar: '03T-reservar.dc.html', cancelar: '05Tc-cancelar-reserva.dc.html' };
// The title with the two tabs at the end of its row.
const cabecera = () => h('div', 'display:flex;align-items:flex-end;justify-content:space-between;gap:24px',
  P.title('Mis reservas'), h('div', 'width:340px;flex-shrink:0', P.seg(['Próximas', 'Historial'], 0, [L.reservas, L.historial])));
const reservas = (body, over) => conBarra({ on: 2, gap: 16, over, body: [cabecera(), body] });

// The next booking, outside the window: its action is «Cancelar reserva».
const proxima = () => ancha(K.next({ places: '5 de 8 libres', action: 'Cancelar reserva', href: L.cancelar }));
// BookingCard in the grid: the row of the phone boards and its action as a text link under it.
const tarjeta = (r) => P.card(K.linked(r, 'Cancelar reserva', L.cancelar), 'overflow:hidden;padding-bottom:4px');
const lista = () => [proxima(), grilla([tarjeta(K.R.mie), tarjeta(K.R.vie)])];

const vacio = reservas(S.empty({ fig: 'side.png', title: 'Aún no tienes reservas', text: 'Cuando reserves una clase, aparecerá aquí.', action: P.btn('Reservar una clase', { href: L.reservar }) }));
const cancelar = reservas(lista(), S.sheet({ title: '¿Cancelar esta reserva?',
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
