// The coordinator's equipment faults, reached from Horario (equipment-faults-screen.tsx, equipment-fault-screen.tsx, fault-row.tsx,
// fault-copy.ts): the open list, one fault, «¿Marcar resuelta?», the notice after it, the resolved list and a branch with nothing
// open. Neither screen is a task route, so the coordinator's bar stays with Horario open.
const Z = require('./50-horario-0-piezas.cjs');

const { X, R, N, P, S, C, RADIO, h, tx, icon, conBarra, fallas, R3, R4, pantallaFallas } = Z;
const board = X.board('Horario · fallas de equipos');

// --- Abiertas -------------------------------------------------------------------------------------------------------------------------
const abiertas = pantallaFallas({ open: 2, body: [fallas([R3, R4])] });
// After resolving Reformer 4 (09:41): one open fault left and BrandToast with what was resolved.
const tras = pantallaFallas({ open: 1, body: [fallas([R3])], over: R.toast('Marcamos resuelta la falla del Reformer 4.') });
// Norte has nothing open: EmptyState with the tick, the title and what happens when a trainer reports one.
const sinFallas = pantallaFallas({ branch: 'Norte', open: 0, body: [P.card(S.empty({ fig: 'side.png', title: 'No hay fallas abiertas', text: 'Todo el equipo de Norte se puede usar. Si una instructora reporta una falla, te avisamos y aparece aquí.' }), 'padding:0 16px 8px')] });

// --- Resueltas -------------------------------------------------------------------------------------------------------------------------
// Read-only rows: who resolved each one and when, with the tick; a unit written off says so without it.
const resueltas = pantallaFallas({ open: 2, tab: 1, body: [fallas([
  { title: 'Cadillac 1', when: 'mar 24 nov', text: 'El resorte de la barra superior hace ruido.', by: 'Daniela Ortiz', outcome: 'Resuelta por Ana Méndez · mié 25 nov' },
  { title: 'Balones · 2 dañados', when: 'lun 16 nov', text: 'Se reventaron en la clase de la tarde.', by: 'Andrea Suárez', outcome: 'Dada de baja por Ana Méndez · mar 17 nov', off: true }])] });

// --- Una falla --------------------------------------------------------------------------------------------------------------------------
// BackBar with the unit and «Falla abierta · Achumani»; «Fuera de servicio» on its own card with the alert, what she wrote, the facts,
// then «Marcar resuelta» (the code's footer) ending the content.
const fuera = P.card([icon('alert', 20, 'currentColor', 'margin-top:2px'), h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px', tx('titulo-fila', 'Fuera de servicio'),
  tx('cuerpo', 'La instructora avisó que no se puede usar. No cuenta como disponible hasta que marques resuelta la falla.'))], `display:flex;align-items:flex-start;gap:10px;padding:12px 16px;border-color:${C.r400}`, { 'data-c': 'aviso' });
const escribio = P.card([tx('secundario', 'Lo que escribió'), tx('cuerpo', R4.text)], 'padding:12px 16px;display:flex;flex-direction:column;gap:6px');
const detalle = (over) => conBarra('coord', { gap: 12, deco: 'none', over, body: [P.title('Reformer 4', { back: 'Fallas de equipos', href: N.fallas, sub: 'Falla abierta · Achumani' }), fuera, escribio,
  S.facts([['Reportó', 'Andrea Suárez'], ['Cuándo', 'mié 25 nov, 19:10'], ['Sucursal', 'Achumani']]), h('div', 'height:2px'), P.btn('Marcar resuelta', { href: 'E-H08.dc.html' })] });
// ConfirmationSheet in the primary tone: what changes, the note, «Sí, marcar resuelta» and «No, volver».
const hoja = S.sheet({ title: '¿Marcar resuelta la falla del Reformer 4?', body: [tx('cuerpo', 'El Reformer 4 vuelve a contar como disponible para las clases, salvo que tenga otra falla abierta que lo deje fuera de servicio.'), tx('cuerpo', 'La falla queda en Resueltas, con tu nombre.')],
  actions: [P.btn('Sí, marcar resuelta', { href: 'E-H09.dc.html' }), P.link('No, volver', { href: N.falla })] });

module.exports = [
  board(N.fallas, 'H06 · Fallas de equipos · abiertas', abiertas),
  board(N.falla, 'H07 · Falla · detalle (por unidad, fuera de servicio)', detalle()),
  board('E-H08.dc.html', 'H08 · Falla · ¿marcar resuelta?', detalle(hoja)),
  board('E-H09.dc.html', 'H09 · Fallas de equipos · tras marcar resuelta', tras),
  board('E-H10.dc.html', 'H10 · Fallas de equipos · resueltas', resueltas),
  board('E-H11.dc.html', 'H11 · Fallas de equipos · sin fallas abiertas (Norte)', sinFallas),
];
