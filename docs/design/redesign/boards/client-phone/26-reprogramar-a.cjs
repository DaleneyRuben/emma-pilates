// «Reprogramar clase» (apps/client-mobile/src/booking/reschedule-screen.tsx, reschedule-option.tsx, booking-rejection-copy.ts).
// A detail screen opened over «Mis reservas»: back control, no tab bar. The current booking, the other classes of its day as a
// single choice (selected = rosa profundo fill plus the tick), the line about the place it frees and the one solid button at the
// end of the list (rule 27).
const K = require('./25-mis-reservas-0-piezas.cjs');
const { P, S, L, C, h, tx, icon, screen, failure } = K;
const board = K.board('Reprogramar');

const pantalla = (body) => screen({ deco: 'none', gap: 10, body: [P.title('Reprogramar clase', { back: 'Mis reservas', href: L.reservas }), body] });
// «Tu reserva actual»: «Se reemplaza» shows only when there is a class to change to.
const actual = (o = {}) => [P.sec('Tu reserva actual'), P.rows([{ type: o.type || 'Reformer Pilates', top: o.top || 'Hoy · 11:00', title: o.type || 'Reformer Pilates', sub: o.sub || '11:00 – 11:50 · Daniela Ortiz', ...(o.replaced === false ? {} : { pillBelow: ['Se reemplaza'] }) }])];
// One alternative: the hour first, the class, «trainer · N de M lugares» (the code's words), and the radio.
const radio = (on) => h('span', { style: `width:24px;height:24px;border-radius:12px;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;${on ? `background:${C.blanco};color:${C.r600}` : `border:1.5px solid ${C.r500}`}`, 'aria-hidden': 'true' }, on && icon('check', 14));
const opt = (top, type, detail, on) => ({ type, top, title: type, sub: detail, sel: on, href: on ? 'C06-reprogramar.dc.html' : 'C06-reprogramar.dc.html', chev: false, after: radio(on) });
// Rescheduling is offered only inside the 2 h 30 window, so at 09:41 the booking is today's 11:00; the others are later today.
const HOY = [['10:30', 'Mat Pilates', 'Daniela Ortiz · 4 de 12 lugares'], ['12:00', 'Reformer Pilates', 'Andrea Suárez · 8 de 12 lugares'], ['18:00', 'Cadillac', 'Camila Rojas · 2 de 6 lugares']];
const SAB = [['10:00', 'Reformer Pilates', 'Andrea Suárez · 5 de 12 lugares'], ['11:00', 'Mat Pilates', 'Camila Rojas · 9 de 12 lugares'], ['12:00', 'Cadillac', 'Daniela Ortiz · 3 de 6 lugares']];
const otras = (list, on) => [P.sec('Otras clases de hoy'), P.rows(list.map((o, i) => ({ ...opt(...o, i === on), chev: false })))];
const libera = (hour) => tx('secundario', `Tu lugar de las ${hour} se libera al confirmar`, 'text-align:center;margin-top:4px');
// elegir({ on, busy, failure, list, hour, actual }) — the choice with its footer; without a choice the button is off and says why.
const elegir = (o = {}) => pantalla([actual(o.actual), otras(o.list || HOY, o.on), o.failure && failure(o.failure), libera(o.hour || '11:00'),
  o.on === undefined ? [P.btn('Confirmar cambio', { kind: 'off' }), tx('secundario', 'Elige una clase para continuar', 'text-align:center')] : P.btn('Confirmar cambio', { busy: o.busy })]);

const sinOpciones = pantalla([actual({ replaced: false }), S.empty({ fig: 'side.png', title: 'No hay otras clases hoy', text: 'Tu reserva sigue en pie. Si no puedes asistir, escríbenos al estudio.', action: P.btn('Volver a mis reservas', { href: L.reservas }) })]);
const cargando = pantalla([actual({ replaced: false }), h('div', { style: 'display:flex;flex-direction:column;gap:10px', role: 'status', 'aria-label': 'Cargando alternativas', 'data-c': 'cargando' }, S.bone(170, 18, 8, 'margin-top:6px'), S.boneList(3))]);
const error = pantalla([actual({ replaced: false }), S.error({ icon: 'alert', text: 'No pudimos cargar las clases del día.', retry: 'Reintentar', retryKind: 'solid' })]);
const rechazo = (text) => elegir({ on: 1, failure: text });
// The booking is tomorrow's: its date leads the row; the list's title stays «de hoy» in the code. With the 2 h 30 window and
// today at 09:41 no booking of another day can be inside the window, so this state cannot occur at the boards' «now» (open).
const otroDia = elegir({ list: SAB, hour: '09:00', actual: { type: 'Mat Pilates', top: 'sáb 28 nov · 09:00', sub: '09:00 – 09:50 · Daniela Ortiz' } });

module.exports = [
  board('C06-reprogramar.dc.html', 'C06 · Reprogramar · clase elegida', elegir({ on: 1 })),
  board('C06n-reprogramar-sin-elegir.dc.html', 'C06n · Reprogramar · sin elegir todavía', elegir()),
  board('C06b-reprogramar-sin-opciones.dc.html', 'C06b · Reprogramar · sin otras clases', sinOpciones),
  board('C06c-reprogramar-cargando.dc.html', 'C06c · Reprogramar · cargando las otras clases', cargando, ['CP-B-56']),
  board('C06d-reprogramar-error.dc.html', 'C06d · Reprogramar · error al cargar', error, ['CP-B-57']),
  board('C06e-reprogramar-confirmando.dc.html', 'C06e · Reprogramar · confirmando el cambio', elegir({ on: 1, busy: true }), ['CP-B-58']),
  board('C06f-reprogramar-fuera-del-plazo.dc.html', 'C06f · Reprogramar · rechazo: fuera de la ventana de cancelación', rechazo('Solo puedes reprogramar dentro de la ventana de cancelación.'), ['CP-B-59']),
  board('C06g-reprogramar-clase-no-disponible.dc.html', 'C06g · Reprogramar · rechazo: la clase no está disponible', rechazo('Esa clase no está disponible para reprogramar.'), ['CP-B-60']),
  board('C06h-reprogramar-clase-llena.dc.html', 'C06h · Reprogramar · rechazo: la clase se llenó', rechazo('La clase ya no tiene lugares.'), ['CP-B-61']),
  board('C06i-reprogramar-otra-reserva-a-esa-hora.dc.html', 'C06i · Reprogramar · rechazo: otra reserva a esa hora', rechazo('Ya tienes una reserva a esa hora.'), ['CP-B-62']),
  board('C06j-reprogramar-error-generico.dc.html', 'C06j · Reprogramar · no se pudo reprogramar', rechazo('No pudimos reprogramar la reserva. Inténtalo de nuevo.'), ['CP-B-63']),
  board('C06k-reprogramar-otro-dia.dc.html', 'C06k · Reprogramar · la reserva no es de hoy', otroDia, ['CP-B-64']),
];
