// «Congelar plan» · choosing the days: the boards that existed (C12i, C12i2), redrawn, and inventory rows 50–56 (CP-C-50…56).
// The old C12i2 packed the missing fields and a refused day in one screen: it is now one board per state (C12i2 and C12i3).
// Audit row 35: the rules line stays on top of the form in every state.
// Boards with a summary or a reason are drawn scrolled to the end of the page. The two form-error boards are drawn at the top of
// the page, where the summary of what is missing sits: «Enviar solicitud» is below the fold there.
// A day she cannot pick stays tappable and says why under the calendar (freeze-window.ts, `whyOff`); the prompt stays under it.
const Z = require('./36-congelar-0-piezas.cjs');
const { congelar, NOV, DIC, SEMANA, MOTIVO } = Z;
const board = Z.board('Congelar plan · elegir los días');

const PRIMERO = 'Toca el primer día.';
const ultimo = (until) => `Ahora toca el último día: puede ser hasta el ${until}. Toca el mismo día para congelar solo uno.`;
// December with the first day chosen on lun 7: the days past the last one allowed are struck.
const desde7 = (last, o = {}) => ({ ...DIC, start: 7, off: (d) => d > last, ...o });

module.exports = [
  board('C12i1-congelar-plan-toca-el-primer-dia.dc.html', 'C12i1 · Congelar plan · calendario abierto, nada elegido', congelar({ cal: { ...NOV, prompt: PRIMERO } }), ['CP-C-50']),
  board('C12i5-congelar-plan-toca-el-ultimo-dia.dc.html', 'C12i5 · Congelar plan · primer día elegido, falta el último', congelar({ cal: desde7(21, { prompt: ultimo('lun 21 dic') }) }), ['CP-C-51']),
  board('C12i-congelar-plan.dc.html', 'C12i · Congelar plan · fechas elegidas (hasta el final)', congelar({ scrolled: true, cal: { ...DIC, start: 7, end: 13, weeks: 4 }, summary: SEMANA, value: MOTIVO })),
  board('C12i6-congelar-plan-un-solo-dia.dc.html', 'C12i6 · Congelar plan · un solo día elegido (hasta el final)', congelar({ scrolled: true, cal: { ...DIC, start: 7, end: 7, weeks: 4 }, summary: { range: 'El lun 7 dic', days: '1 día', end: 'jue 25 feb' }, value: MOTIVO }), ['CP-C-52']),
  board('C12i2-congelar-plan-errores.dc.html', 'C12i2 · Congelar plan · faltan 2 datos', congelar({ missing: ['Fechas', 'Motivo'], cal: { ...NOV, prompt: PRIMERO }, motivoMissing: true })),
  board('C12i7-congelar-plan-falta-un-dato.dc.html', 'C12i7 · Congelar plan · falta 1 dato (Fechas; con «Motivo» es igual)', congelar({ missing: ['Fechas'], cal: { ...NOV, prompt: PRIMERO }, value: MOTIVO }), ['CP-C-53']),
  board('C12i3-congelar-plan-dia-que-ya-paso.dc.html', 'C12i3 · Congelar plan · día que ya pasó', congelar({ scrolled: true, cal: { ...NOV, why: 'Ese día ya pasó. El congelamiento empieza hoy o después.', prompt: PRIMERO } })),
  board('C12i8-congelar-plan-dia-despues-del-fin-del-plan.dc.html', 'C12i8 · Congelar plan · día después del fin del plan', congelar({ scrolled: true, cal: { month: 'feb', prev: true, next: false, off: (d) => d > 24, why: 'Tu plan vence el mié 24 feb: el congelamiento tiene que terminar ese día o antes.', prompt: PRIMERO } }), ['CP-C-54']),
  board('C12i9-congelar-plan-mas-de-15-dias.dc.html', 'C12i9 · Congelar plan · último día más allá de 15 días', congelar({ scrolled: true, cal: desde7(21, { why: 'Puedes congelar hasta 15 días: el último día posible es el lun 21 dic.', prompt: ultimo('lun 21 dic') }) }), ['CP-C-55']),
  board('C12i4-congelar-plan-plan-siguiente-en-cola.dc.html', 'C12i4 · Congelar plan · último día más allá de lo que permite el plan siguiente', congelar({ scrolled: true, cal: desde7(11, { why: 'Tu plan siguiente empieza el mar 2 mar: puedes congelar hasta 5 días.', prompt: ultimo('vie 11 dic') }) }), ['CP-C-56']),
];
