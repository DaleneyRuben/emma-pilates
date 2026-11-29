// «Mis reservas» · the two confirmation sheets (ConfirmationSheet in bookings-screen.tsx, CancelBookingFacts in booking-card.tsx)
// and the brief notices after each action (BrandToast in bookings-screen.tsx, free-class-notice.ts).
// What ends something is the Destructivo outline; «Volver» keeps things as they are and is a link.
const K = require('./25-mis-reservas-0-piezas.cjs');
const { P, S, L, R, page, next, nextRef, linked, waitRow, after, bookMore, std, toast, fact } = K;
const board = K.board('Mis reservas · hojas y avisos');

// --- Hojas --------------------------------------------------------------
// The sheet opens from the row's own «Cancelar reserva»: the row behind shows that link.
const conCancelar = [nextRef(), after([linked(R.mie, 'Cancelar reserva', L.cancelar), R.vie]), bookMore()];
const cancelar = (busy) => page(conCancelar, { over: S.sheet({ title: '¿Cancelar esta reserva?',
  body: [fact('cal', 'Reformer Pilates · mié 2 dic · 18:30', 'Camila Rojas · Achumani'), fact('undo', 'La clase vuelve a tu plan')],
  actions: [P.btn('Sí, cancelar reserva', { kind: 'danger', busy }), P.link('Volver', { href: L.reservas })] }) });
const salir = page([nextRef(), after([R.mie, waitRow()]), bookMore()], { over: S.sheet({ title: '¿Salir de la lista de espera?', text: 'Dejas tu lugar en la lista para que lo tome otra persona.',
  actions: [P.btn('Sí, salir de la lista', { kind: 'danger' }), P.link('Volver', { href: L.reservas })] }) });

// --- Avisos breves ------------------------------------------------------
const aviso = (title, note, body) => page(body || std({ more: false }), { over: toast(title, note) });
// After a cancellation the cancelled class is gone from the list.
const sinMie = [nextRef(), after([R.vie]), bookMore()];
// A guest holds one class: her free one is the only booking, and cancelling it leaves the list empty.
const invitada = [next({ day: 'mañana', hour: '13:00', name: 'Reformer Pilates', trainer: 'Andrea Suárez', note: 'Cancelas gratis hasta el vie 27 nov a las 13:00.', action: 'Cancelar reserva', href: L.cancelar })];
const vacio = [S.empty({ fig: 'side.png', title: 'Aún no tienes reservas', text: 'Cuando reserves una clase, aparecerá aquí.', action: P.btn('Reservar una clase', { href: L.reservar }) })];
// After a change the new class is the next one.
const cambiada = [next({ day: 'hoy', hour: '20:00', name: 'Reformer Pilates', lines: [['clock', '20:00 – 21:00 · faltan menos de 24 h']], action: 'Reprogramar', href: L.reprogramar }), after([R.mie, R.vie]), bookMore()];

module.exports = [
  board('C05c-cancelar-reserva.dc.html', 'C05c · Hoja «¿Cancelar esta reserva?»', cancelar()),
  board('C05c2-cancelar-reserva-en-curso.dc.html', 'C05c2 · Hoja «¿Cancelar esta reserva?» · cancelando', cancelar(true), ['CP-B-47']),
  board('C05f-salir-de-la-lista.dc.html', 'C05f · Hoja «¿Salir de la lista de espera?»', salir),
  board('C05g-mis-reservas-avisos.dc.html', 'C05g · Mis reservas · aviso «Reserva confirmada», con las clases que quedan', aviso('Reserva confirmada', 'Te quedan 4 clases en tu plan')),
  board('C05g2-mis-reservas-aviso-clase-cambiada.dc.html', 'C05g2 · Mis reservas · aviso «Clase cambiada»', aviso('Clase cambiada', 'Reformer Pilates · vie 27 nov · 20:00', cambiada)),
  board('C05g3-mis-reservas-aviso-reserva-cancelada.dc.html', 'C05g3 · Mis reservas · aviso «Reserva cancelada», con las clases que quedan', aviso('Reserva cancelada', 'La clase volvió a tu plan · Te quedan 5 clases', sinMie)),
  board('C05g4-mis-reservas-aviso-saliste-de-la-lista.dc.html', 'C05g4 · Mis reservas · aviso «Saliste de la lista de espera»', aviso('Saliste de la lista de espera')),
  board('C05g5-mis-reservas-aviso-confirmada-sin-plan-conocido.dc.html', 'C05g5 · Mis reservas · aviso «Reserva confirmada», suscripción desconocida', aviso('Reserva confirmada', 'Reformer Pilates · mié 2 dic · 18:30 – 19:30', [nextRef(), after([R.mie])]), ['CP-B-48']),
  board('C05g6-mis-reservas-aviso-cancelada-de-invitada.dc.html', 'C05g6 · Mis reservas · aviso «Reserva cancelada» de una clase de invitada', aviso('Reserva cancelada', 'Tu pase de invitada vuelve a estar disponible.', vacio), ['CP-B-49']),
  board('C05g7-mis-reservas-aviso-cancelada-sin-cantidad.dc.html', 'C05g7 · Mis reservas · aviso «Reserva cancelada», cantidad desconocida', aviso('Reserva cancelada', 'La clase volvió a tu plan', sinMie), ['CP-B-50']),
  board('C05g8-mis-reservas-aviso-cancelada-queda-una.dc.html', 'C05g8 · Mis reservas · aviso «Reserva cancelada», queda una clase', aviso('Reserva cancelada', 'La clase volvió a tu plan · Te queda 1 clase', sinMie), ['CP-B-51']),
  board('C05j-mis-reservas-clase-gratis-usada.dc.html', 'C05j · Mis reservas · clase gratis reservada', aviso('Reserva confirmada', 'Usaste tu clase gratis. ¡Te esperamos el sáb 28 a las 13:00!', invitada)),
];
