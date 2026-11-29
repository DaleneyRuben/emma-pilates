// Client tablet, part 1 · Elige tu plan (08T), Detalle del plan (09T), Estado del pago (11T) and Mi plan (12T).
// 08T · plans-screen.tsx:205-238: no plan to renew, so the launch line leads (LaunchBanner, quiet) and every plan is a `PlanCard` in
//   `TabletGrid` (gap spacing.mdLg), two to a row: name and terms on top, the price and the struck list price at the card's foot.
// 09T · plan-detail-screen.tsx:172-230: `TabletColumns` with equal halves — PlanHero and «Qué incluye» | «Fecha de inicio» and
//   «Desglose»; the footer's line and «Pagar Bs …» in a `TabletColumn` of 480. The code pins that footer on a white panel; as on the
//   phone board C09 the button ends the content (rule 27), in the 480 column.
// 11T · payment-status-screen.tsx → status-layout.tsx:36-74: the band holds the icon on its disc and the title; the line, the plan's
//   facts and the actions in a centred `TabletColumn` of 480 (the actions pinned in the code's footer panel; here they end the column).
// 12T · subscription-screen.tsx:147-222: `TabletColumns`, equal halves — the plan card and «Renovar mi plan» with its line | «Detalles»
//   and «Tu plan» (Congelar plan). Mi plan is not a task route: back «Inicio» and the tab bar on Inicio.
// Sample: the phone boards' (30-planes-*, 31-pago-c, 35-mi-plan-*): «Trimestral 36 clases», Bs 1.862 with 15 % off Bs 2.190.
const M = require('./10-muestra-0-piezas.cjs');
const K = require('../client-phone/30-planes-0-piezas.cjs');
const Q = require('../client-phone/35-mi-plan-0-piezas.cjs');
const { screen } = require('../../kit/shell.cjs');
const { P, S, C, RADIO, h, tx, tarea, columna, mitades, grilla, ancha, tabs, BG } = M;
const { bs, strike, any } = K;

const L = { inicio: '02T-inicio.dc.html', planes: '08T-elige-tu-plan.dc.html', detalle: '09T-detalle-del-plan.dc.html', pago: '10T-pago.dc.html', reservar: '03T-reservar.dc.html' };

// --- 08T · Elige tu plan ----------------------------------------------------------------------------------------------------------
const tarjetaPlan = (p) => P.card([h('span', 'display:flex;flex-direction:column;gap:2px', tx('titulo-fila', p.name), tx('secundario', K.terms(p))),
  h('span', 'display:flex;align-items:baseline;gap:10px;margin-top:auto', tx('cifra', bs(p.price)), p.list && strike(bs(p.list)))],
'display:flex;flex-direction:column;gap:14px;padding:18px 20px;min-height:116px;height:100%;box-sizing:border-box', { href: L.detalle, 'data-c': 'plan' });
const planes = tarea({ title: 'Elige tu plan', back: 'Inicio', href: L.inicio, body: [K.oferta(K.OFERTA), grilla(K.PLANES.map(tarjetaPlan))] });

// --- 09T · Detalle del plan (the phone board C09's pieces, composed again: 30-planes-b exports only its boards) ------------------
const T36 = { ...K.TRI, classes: 36 };
const precio = (p) => ancha(h('div', { style: `${P.HERO}padding:18px 22px;display:flex;flex-direction:column;gap:6px`, 'data-c': 'tarjeta-principal' },
  P.fig('side_w.png', { top: 6, w: 132, right: -10 }),
  h('div', 'position:relative;align-self:flex-start', P.pill(`${Math.round((1 - p.price / p.list) * 100)} % de descuento`, 'white')),
  h('div', 'display:flex;align-items:baseline;gap:10px;position:relative', tx('cifra-grande', bs(p.price)), strike(bs(p.list))),
  tx('compacto', `Válido por ${p.days} días`, 'position:relative')));
const incluye = (p) => [P.sec('Qué incluye'), P.card([['cal', `${p.classes} clases presenciales en cualquier sucursal`], ['undo', 'Cancela sin costo hasta 2 h 30 antes'], ['sun', `${p.days} días desde la fecha de inicio`], ['clock', `Hasta ${p.cap} clases por semana`]]
  .map(([ic, t]) => h('div', 'display:flex;align-items:center;gap:10px;min-height:32px', any(ic, 18), tx('compacto', t, 'flex:1;min-width:0'))), 'padding:8px 14px', { 'data-c': 'que-incluye' })];
const tile = (d, on) => h('a', { style: `flex:none;width:50px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-height:60px;padding:5px 4px;box-sizing:border-box;border-radius:${RADIO.celda}px;text-decoration:none;text-align:center;${on ? `background:${C.r600};color:${C.blanco};` : `background:${C.blanco};color:${C.r600};`}box-shadow:0 2px 6px rgba(147,97,93,.14)`, href: '#', 'data-sel': on ? '1' : undefined },
  tx('pastilla', d[0]), tx('titulo-lista', String(d[1])), tx('pastilla', d[2]));
const HOY = [['Hoy', 27, 'nov'], ['sáb', 28, 'nov'], ['dom', 29, 'nov'], ['lun', 30, 'nov'], ['mar', 1, 'dic'], ['mié', 2, 'dic'], ['jue', 3, 'dic'], ['vie', 4, 'dic']];
// The strip scrolls sideways inside its column: the last tile is cut by the column's edge, so it reads as one that peeks.
const inicio = () => [P.sec('Fecha de inicio'), h('div', { style: 'display:flex;gap:6px;overflow:hidden;padding:2px 2px 4px', 'data-c': 'fecha-de-inicio', 'data-asoma': '1' }, HOY.map((d, i) => tile(d, i === 0)))];
const fila = (k, v, total) => h('div', 'display:flex;justify-content:space-between;align-items:center;gap:12px;padding:9px 14px', tx(total ? 'titulo-fila' : 'cuerpo', k), tx(total ? 'cifra' : 'titulo-fila', v));
const desglose = (p) => [P.sec('Desglose'), P.card([fila('Precio del plan', bs(p.list)), fila('Descuento 15 %', `−${bs(p.list - p.price)}`), fila('Total', bs(p.price), true)]
  .map((r, i) => [i > 0 && h('div', `height:1px;background:${C.r100};margin:0 14px`), r]), '', { 'data-c': 'desglose' })];
const detalle = tarea({ title: T36.name, back: 'Elige tu plan', href: L.planes, body: [mitades([precio(T36), ...incluye(T36)], [...inicio(), ...desglose(T36)]),
  columna(480, [K.centro('Pagas por QR y subes tu comprobante'), P.btn(`Pagar ${bs(T36.price)}`, { href: L.pago })], 8)] });

// --- 11T · Estado del pago · en revisión -------------------------------------------------------------------------------------------
// A task route with no back control: the result leads home by its own action. The icon on its disc and the title head the page.
const insignia = h('span', { style: `width:56px;height:56px;border-radius:28px;background:${C.blanco};box-shadow:0 4px 14px -8px rgba(147,97,93,.35);display:inline-flex;align-items:center;justify-content:center;margin-top:8px` }, any('hourglass', 28));
const estado = screen({ w: M.W, h: M.H, deco: 'none', bg: BG, gap: 14, body: [insignia, P.title('Tu pago está en revisión'), columna(480, [
  P.card(S.para('Nuestro equipo está revisando tu comprobante. Suele tomar unos minutos en horario de atención. Te avisaremos apenas esté listo.'), 'padding:14px 16px', { 'data-c': 'resultado' }),
  S.facts([['Plan', 'Trimestral 36 clases'], ['Monto', 'Bs 1.862']]), h('div', 'margin-top:4px', P.btn('Volver al inicio', { href: L.inicio }))])] });

// --- 12T · Mi plan ------------------------------------------------------------------------------------------------------------------
const miPlan = screen({ w: M.W, h: M.H, tabs, on: 0, deco: 'none', gap: 14, body: [P.title('Mi plan', { back: 'Inicio', href: L.inicio }),
  mitades([ancha(Q.planHero(Q.ACTIVO)), Q.renovar()], [...Q.detalles(), ...Q.tuPlan()])] });

const board = M.board('Clientas en tablet · planes y pago');
module.exports = [
  board('08T-elige-tu-plan.dc.html', '08T · Elige tu plan', planes, { repoName: '08T Elegir Plan (Tablet).dc.html' }),
  board('09T-detalle-del-plan.dc.html', '09T · Detalle del plan', detalle, { repoName: '09T Detalle del Plan (Tablet).dc.html' }),
  board('11T-estado-del-pago.dc.html', '11T · Estado del pago · en revisión', estado, { repoName: '11T Estado del Pago (Tablet).dc.html' }),
  board('12T-mi-plan.dc.html', '12T · Mi plan', miPlan, { repoName: '12T Mi Plan (Tablet).dc.html' }),
];
