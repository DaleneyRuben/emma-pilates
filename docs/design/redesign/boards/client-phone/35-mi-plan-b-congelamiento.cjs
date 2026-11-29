// «Mi plan» with a freeze (freeze-card.tsx): the boards that existed (C12c, C12c2, C12d, C12e, C12f), redrawn, and inventory rows
// 41–46 (CP-C-41…46). The freeze card sits under the plan, «Detalles» under it.
// Audit rows 30–33: the sheet's other action reads «Volver»; an approved freeze says the plan's end once (the stored end has moved);
// the code keeps «Renovar mi plan» while a freeze shows; a refused freeze keeps «Detalles».
// The withdraw sheet: the ending action is in Destructivo, «Volver» the link (rule 22); the code's tone is primary.
const M = require('./35-mi-plan-0-piezas.cjs');
const { P, S, h, miPlan, activo, congelamiento, retirar, fallo, toast, F, L } = M;
const board = M.board('Mi plan · congelamiento');

// The freeze moves the stored end: the card, the renewal line and «Detalles» say the new one.
const movido = (end, from, to) => ({ hero: { line: `Vence el ${end}` }, renew: `Eliges cuándo empieza el nuevo: entre el ${from} y el ${to}.`, rows: [['Empezó', 'vie 27 nov'], ['Vence', end]] });
// en revisión: the request, with «Retirar solicitud» under it; «Tu plan» is gone (canRequestFreeze is false).
const enRevision = (o = {}) => miPlan(activo({ freeze: F.revision(o.open), after: [retirar(), o.error && fallo(o.error)], tuPlan: false }), { over: o.over });

const sheet = S.sheet({ title: '¿Retirar tu solicitud?', text: 'Tu plan sigue igual y vence el mié 24 feb. Puedes pedir otro congelamiento después.',
  actions: [P.btn('Retirar solicitud', { kind: 'danger', href: L.miPlan }), P.link('Volver', { href: L.reservada })] });

const aprobado = (freeze, o = {}) => miPlan(activo({ ...movido(...(o.end || ['mié 3 mar', 'jue 4 mar', 'mié 31 mar'])), freeze, after: o.error && fallo(o.error), tuPlan: false }));
const ahora = miPlan(activo({ ...movido('sáb 27 feb', 'dom 28 feb', 'sáb 27 mar'), freeze: F.ahora, tuPlan: false }));
// A refused freeze: she may ask again, so «Tu plan» offers «Pedir otro congelamiento».
const noAprobado = miPlan(activo({ freeze: F.noAprobado, tuPlan: { title: 'Pedir otro congelamiento' } }));
// After withdrawing: no freeze card, «Congelar plan» is back, the brief notice above the tab bar.
const retirada = miPlan(activo(), { gap: 8, over: toast('Retiramos tu solicitud', 94) });

module.exports = [
  board('C12c-mi-plan-congelamiento-en-revision.dc.html', 'C12c · Mi plan · congelamiento en revisión, abierto', enRevision()),
  board('C12c3-mi-plan-congelamiento-en-revision-cerrado.dc.html', 'C12c3 · Mi plan · congelamiento en revisión, tarjeta cerrada', enRevision({ open: false }), ['CP-C-41']),
  board('C12c2-retirar-solicitud.dc.html', 'C12c2 · Mi plan · hoja «¿Retirar tu solicitud?»', enRevision({ open: false, over: sheet })),
  board('C12g-mi-plan-solicitud-retirada.dc.html', 'C12g · Mi plan · aviso «Retiramos tu solicitud»', retirada, ['CP-C-43']),
  board('C12g2-mi-plan-retiro-ya-decidido.dc.html', 'C12g2 · Mi plan · no se pudo retirar: la administración ya decidió', aprobado({ ...F.aprobado, open: false }, { error: 'La administración ya decidió tu solicitud. Mira cómo quedó.' }), ['CP-C-44']),
  board('C12g3-mi-plan-retiro-ya-no-en-revision.dc.html', 'C12g3 · Mi plan · no se pudo retirar: ya no está en revisión', enRevision({ open: false, error: 'Esta solicitud ya no está en revisión.' }), ['CP-C-45']),
  board('C12g4-mi-plan-retiro-fallido.dc.html', 'C12g4 · Mi plan · no se pudo retirar la solicitud', enRevision({ open: false, error: 'No pudimos retirar la solicitud. Inténtalo de nuevo.' }), ['CP-C-46']),
  board('C12d-mi-plan-congelamiento-aprobado.dc.html', 'C12d · Mi plan · congelamiento aprobado', aprobado(F.aprobado)),
  board('C12d2-mi-plan-congelado-un-dia.dc.html', 'C12d2 · Mi plan · congelamiento aprobado de un solo día', aprobado(F.unDia, { end: ['jue 25 feb', 'vie 26 feb', 'jue 25 mar'] }), ['CP-C-42']),
  board('C12e-mi-plan-congelado-ahora.dc.html', 'C12e · Mi plan · congelado ahora', ahora),
  board('C12f-mi-plan-congelamiento-no-aprobado.dc.html', 'C12f · Mi plan · congelamiento no aprobado', noAprobado),
];
