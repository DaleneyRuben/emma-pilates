// «Reprogramar clase» with no other class that day (assistant/assistant-reschedule-screen.tsx: the white card «No hay otras clases
// disponibles ese día.» in the options' place and no footer). The screen and its pieces are batch 8a's E-R12 (35-reservas-c-reservas.cjs);
// the inset of the current booking and the rule card are local there, so they are rebuilt here the same way.
// Sample: Sofía Guzmán's 11:00 Cadillac at Achumani starts in 79 minutes, inside the 2 h 30 window, so «Reprogramar» is offered.
// On this board only, the day's other class still ahead, 18:00 Mat Pilates, has filled since (elsewhere it shows 5 de 8; the owner allowed this on this board only),
// so no same-day class with places is left: 08:00 and 09:00 have started and Achumani holds no other class today.
const Z = require('./35-reservas-0-piezas.cjs');

const { X, P, C, RADIO, h, tx, para, tarea } = Z;
const board = X.board('Reservas · reservas e historial');

const actual = (type, line) => h('div', { style: `display:flex;flex-direction:column;gap:4px;padding:14px 16px;border-radius:${RADIO.tarjeta}px;background:${C.r50};border:1px solid ${C.r200}`, 'data-c': 'reserva-actual' }, tx('etiqueta', 'Reserva actual'), tx('titulo-fila', type), tx('secundario', line));
const tarjeta = (text, style) => P.card(tx(style, text), 'padding:12px 16px');

const sinOtras = tarea({ title: 'Reprogramar clase', back: 'Reservas de Sofía', href: Z.N.reservas, body: [para('SG', 'Sofía Guzmán', { action: 'Viendo reservas de' }), actual('Cadillac', 'Daniela Ortiz · 11:00 – 11:50'),
  tarjeta('Puedes cambiarla por otra clase disponible el mismo día.', 'titulo-fila'), tarjeta('No hay otras clases disponibles ese día.', 'cuerpo')] });

module.exports = [
  board('E-R12c.dc.html', 'R12c · Reprogramar clase · no hay otra clase ese día, con la clase de las 18:00 llena', sinOtras, ['EP-B-41']),
];
