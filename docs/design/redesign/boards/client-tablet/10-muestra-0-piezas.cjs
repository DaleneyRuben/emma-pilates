// Shared pieces of the client-tablet checkpoint sample (10-muestra-*). It exports no boards.
// The tablet layouts come from packages/mobile-core/src/ui/tablet-layout.tsx, used by the Client app inside `WideScreens`
// (width ≥ 768 in either orientation): `TabletColumn` (a centred column of 480/520/560/640/720), `TabletColumns` (two equal halves,
// or a 300 pt column and the rest, 16 apart), `TabletGrid` (repeated cards two to a row, the last alone on the left) and
// `SplitPanels` (a 392 pt list panel from the screen's edge, a rule, the chosen item on the right). Screens that use none of them
// stretch the phone layout between the page margins. The boards keep the reference tablet conventions (00-referencia.cjs): the
// kit's header and floating tab bar, 32 px page sides; the phone boards' pieces are required so phone and tablet read the same.
const { C, RADIO, h, tx } = require('../../kit/base.cjs');
const { screen, cols } = require('../../kit/shell.cjs');
const P = require('../../kit/parts.cjs');
const S = require('../../kit/states.cjs');

const W = 834; const H = 1194;
const tabs = P.TABS.client;
const board = (section) => (file, title, html, o = {}) => ({ file, repoName: o.repoName || file, title, w: W, h: H, html, section, ...(o.covers ? { covers: o.covers } : {}) });

// A task screen (navigation.tsx `taskRoutes`: Plans, Payment, Reschedule, Feedback…): back control, no tab bar, no branch on the
// ground. Small text reaches the bottom on these screens, so the ground keeps only its top-right blob (rule 7), sized for the tablet.
const BG = `background-color:${C.r50};background-image:radial-gradient(517px 239px at 100% 0,rgba(231,204,191,.95),rgba(231,204,191,0) 72%);`;
const tarea = (o) => screen({ w: W, h: H, deco: 'none', bg: BG, gap: o.gap ?? 14, over: o.over, body: [P.title(o.title, { back: o.back, href: o.href }), o.body] });
// A screen opened over a tab root that keeps the tab bar (Mis facturas over Perfil, Mis reservas itself).
const conBarra = (o) => screen({ w: W, h: H, tabs, on: o.on, deco: o.deco || 'none', gap: o.gap ?? 14, over: o.over, body: o.body });

// TabletColumn: a centred column of the code's width.
const columna = (width, kids, gap = 12) => h('div', { style: `align-self:center;width:${width}px;max-width:100%;display:flex;flex-direction:column;gap:${gap}px`, 'data-c': 'columna' }, kids);
// TabletColumns: equal halves, or 300 pt and the rest; 16 apart as the code's spacing.lg.
const mitades = (a, b) => cols(a, b, '1fr 1fr', 16);
const angosta = (a, b) => cols(a, b, '300px minmax(0,1fr)', 16);
// TabletGrid: two to a row of equal height, the last alone on the left.
const grilla = (items, gap = 14) => h('div', { style: `display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:${gap}px;align-items:stretch`, 'data-c': 'cuadricula' }, items);
// SplitPanels: the panels reach the screen's edges (the page margins stop at them); the list is 392 wide with a rule on its right.
const paneles = (lista, detalle) => h('div', { style: `flex:1;display:grid;grid-template-columns:392px minmax(0,1fr);margin:0 -32px -132px;padding-bottom:132px;border-top:1px solid ${C.r100}`, 'data-c': 'lista-y-detalle' },
  h('div', `padding:24px;border-right:1px solid ${C.r200};display:flex;flex-direction:column;gap:12px;min-width:0`, lista),
  h('div', 'padding:24px;display:flex;flex-direction:column;gap:12px;min-width:0', detalle));

// A main card at the tablet's full width spreads the kit's gradient over a long, short box, so its light start sits under the eyebrow;
// the tablet card starts the same gradient before the box so the eyebrow keeps AA on its darkest part.
const ancha = (html) => html.split(`linear-gradient(150deg,#9C6864,${C.r600} 60%)`).join(`linear-gradient(150deg,#9C6864 -30%,${C.r600} 40%)`);
// The chosen row (rule 32): rosa profundo fill; its icon disc turns white so the icon keeps its contrast.
const elegida = (html) => html.split(`background:${C.r100};display:inline-flex`).join(`background:${C.blanco};color:${C.r600};display:inline-flex`);

module.exports = [];
Object.assign(module.exports, { W, H, tabs, board, BG, tarea, conBarra, columna, mitades, angosta, grilla, paneles, ancha, elegida, P, S, C, RADIO, h, tx });
