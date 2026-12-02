// Client tablet, part 2 · Inicio without a plan and without a next class, Reservar on a day with no classes, the empty Historial.
// 02Tb (CT-A-16) · home-screen.tsx:266-321: HomeHeader centred at 720, then the `TabletColumn` of 720. Without a plan nothing is
//   paired (`pairedOnTablet` needs a next class and a paid plan): the plans offer as the main card (PurchasePlanCard), «Comprar un
//   plan», then «Accesos rápidos» as two rows («Reservar una clase», «Evaluación nutricional») instead of tiles. As the phone C02b.
// 02Tn (CT-A-17) · home-screen.tsx:251-301: an active plan and no booked class: `nextClassBlock` renders nothing, so nothing is
//   paired; the column stacks the promotions (none in this sample, so the carousel draws nothing), the solid «Reservar una clase»
//   (the code's label when there is no next class), the Plan row and the two tiles. No main card on this screen.
// 03Tc (CT-A-18) · browse-split.tsx:81: the band (title, then the Branch and the week's notice under it at 834), the 392 pt list panel
//   with the days, the Class Types wrapped and the empty day (as the phone board C03c); the right panel says «Elige una clase»
//   (session-panel.tsx:41, EmptyState `panel`). Sunday 29 is this week: as on Inicio (C02, 02T, «Esta semana te quedan 4»),
//   the notice says «Te quedan 4 clases esta semana»; the next week has one less (lun 30 is booked), as 03T/04T say.
// 07Te (CT-A-20) · class-history-tab.tsx:32: Mis reservas with Próximas and Historial side by side (option 3); the Historial half
//   holds the code's one-sentence empty state, no summary and no month grids (as the phone board C05e).
const Z = require('./30-0-piezas.cjs');
const I = require('../client-phone/15-inicio-0-piezas.cjs');
const R = require('../client-phone/20-reservar-0-piezas.cjs');
const RA = require('../client-phone/20-reservar-a-estados.cjs');
const { P, S, C, h, screen, W, H, tabs, elige, M } = Z;
const { columna, paneles, ancha } = M;

const L = { reservar: '03T-reservar.dc.html', planes: '08T-elige-tu-plan.dc.html' };

// --- Inicio -------------------------------------------------------------------------------------------------------------------------
const inicio = (body) => screen({ w: W, h: H, tabs, on: 0, gap: 16, body: [columna(720, I.top(body.bell)), columna(720, body.kids, 12)] });
const sinPlan = inicio({ bell: '', kids: [ancha(I.purchase()), P.btn('Comprar un plan', { href: L.planes }), ...I.shortcutRows()] });
const sinProxima = inicio({ kids: [P.btn('Reservar una clase', { href: L.reservar }), I.plan(), ...I.tiles] });

// --- Reservar · día sin clases -----------------------------------------------------------------------------------------------------
const semana = (text) => h('div', { style: 'align-self:flex-start;flex-shrink:0' }, P.note('cal', P.b(text)).replace('padding:10px 12px;border-radius:14px', 'padding:10px 16px;border-radius:999px'));
const banda = [P.title('Reservar'), h('div', 'display:flex;align-items:center;flex-wrap:wrap;gap:12px', P.select('Sucursal: Achumani'), semana('Te quedan 4 clases esta semana'))];
const vacio = RA.vacio({ title: 'Este día no hay clases', text: 'Elige otro día de la semana para reservar.', action: 'Ver el lunes 30' });
const diaVacio = screen({ w: W, h: H, tabs, on: 1, deco: 'none', gap: 14, body: [...banda,
  paneles([R.strip({ on: 29 }), P.chips(R.TYPES, 0, true), vacio], elige('cal', 'Elige una clase', 'Toca una clase de la lista para ver el detalle y reservarla aquí.'))] });

// --- Historial vacío ---------------------------------------------------------------------------------------------------------------
const B = require('./20-b-reservas.cjs');
const historialVacio = B.lados(B.proximas(), B.historial(S.empty({ fig: 'cobra.png', title: 'Todavía no tomaste clases' })));

const board = M.board('Clientas en tablet · estados de inicio y reservas');
module.exports = [
  board('02Tb-inicio-sin-plan.dc.html', '02Tb · Inicio sin plan', sinPlan, { covers: ['CT-A-16'] }),
  board('02Tn-inicio-sin-proxima-clase.dc.html', '02Tn · Inicio con plan, sin próxima clase', sinProxima, { covers: ['CT-A-17'] }),
  board('03Tc-reservar-dia-vacio.dc.html', '03Tc · Reservar · día sin clases, ninguna clase elegida', diaVacio, { covers: ['CT-A-18'] }),
  board('07Te-historial-vacio.dc.html', '07Te · Mis reservas · Historial vacío', historialVacio, { covers: ['CT-A-20'] }),
];
