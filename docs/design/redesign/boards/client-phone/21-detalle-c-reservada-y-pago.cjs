// Detalle de clase: the booked class and the rejected payment, inventory rows 33–39 (CP-B-33…39). Row 32, the notifications sheet
// after joining the waitlist, is board C04n in 21-detalle-a-estados.cjs. Copy: own-booking-footer.tsx, booking-off-footer.tsx.
const K = require('./21-detalle-0-piezas.cjs');
const A = require('./21-detalle-a-estados.cjs');
const { P, S, detalle, reservada } = K;
const board = K.board('Detalle de clase · ya reservada y pago rechazado');
const YA = 'C04p-detalle-ya-reservada.dc.html';
const mia = (o = {}, d = {}) => detalle({ places: '4 de 12 libres', week: 'Te quedan 2 clases esta semana', ...d, foot: reservada(o) });
// ConfirmationSheet from the detail: the question, the confirmation (it ends the booking: Destructivo) and «Volver»; no data rows.
const hoja = S.sheet({ title: '¿Cancelar esta reserva?', actions: [P.btn('Sí, cancelar reserva', { kind: 'danger' }), P.link('Volver', { href: YA })] });
// The cancellation window is 2 h 30 and today is vie 27 nov, 09:41: the limit falls tomorrow for a class tomorrow at 11:00,
// today for a class today at 18:00, and an 11:00 class today is already inside the window.
const MAN = { day: 'Sábado 28 de noviembre', cancel: 'sáb 28 nov · 08:30' };
const TARDE = { day: 'Viernes 27 de noviembre', hour: '18:00', cancel: 'vie 27 nov · 15:30' };
const HOY = { day: 'Viernes 27 de noviembre', cancel: null };

module.exports = [
  board('C04p2-detalle-reservada-plazo-manana.dc.html', 'C04p2 · Detalle · ya reservada, el plazo vence mañana', mia({ free: 'Cancelas gratis hasta mañana a las 08:30.' }, MAN), ['CP-B-33']),
  board('C04p2b-detalle-reservada-plazo-hoy.dc.html', 'C04p2b · Detalle · ya reservada, el plazo vence hoy', mia({ free: 'Cancelas gratis hasta hoy a las 15:30.' }, TARDE), ['CP-B-33']),
  board('C04p3-detalle-reservada-sin-cancelacion-gratis.dc.html', 'C04p3 · Detalle · ya reservada, dentro del plazo de cancelación', mia({ free: null }, HOY), ['CP-B-34']),
  board('C04p4-detalle-reservada-hoja-de-cancelacion.dc.html', 'C04p4 · Detalle · ya reservada, hoja «¿Cancelar esta reserva?»', detalle({ places: '4 de 12 libres', week: 'Te quedan 2 clases esta semana', foot: reservada({ href: YA }), over: hoja }), ['CP-B-35']),
  board('C04p5-detalle-reservada-cancelando.dc.html', 'C04p5 · Detalle · ya reservada, cancelando', mia({ busy: true }), ['CP-B-36']),
  board('C04p6-detalle-reservada-ya-no-se-puede-cancelar.dc.html', 'C04p6 · Detalle · ya reservada, la cancelación fue rechazada', mia({ free: null, error: 'Ya no se puede cancelar: falta menos que la ventana de cancelación.' }, HOY), ['CP-B-37']),
  board('C04p7-detalle-reservada-error-al-cancelar.dc.html', 'C04p7 · Detalle · ya reservada, falló la cancelación', mia({ error: 'No pudimos cancelar la reserva. Inténtalo de nuevo.' }), ['CP-B-37']),
  board('C04f2-detalle-pago-rechazado-preparando.dc.html', 'C04f2 · Detalle · pago rechazado, preparando un nuevo pago', A.rechazado({ busy: true }), ['CP-B-38']),
  board('C04f3-detalle-pago-rechazado-error.dc.html', 'C04f3 · Detalle · pago rechazado, no se pudo iniciar el nuevo pago', A.rechazado({ error: 'No pudimos iniciar un nuevo pago. Inténtalo de nuevo.' }), ['CP-B-39']),
];
