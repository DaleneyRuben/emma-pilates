// Shared pieces of the plans and payment flow of the client app on a phone: «Elige tu plan», «Detalle del plan», «Pago» and
// «Estado del pago» (apps/client-mobile/src/plans, src/payments). It exports no boards: the 30-planes-* and 31-pago-* modules
// compose their states from these functions.
// The four screens are task routes (navigation.tsx, `taskRoutes`): the tab bar is hidden, so each carries a back control with the
// previous screen's name. Sample: Gilian buys «Trimestral 36 clases» (Bs 1.862 with the 15 % launch offer, Bs 2.190 without) on
// Friday 27 November 2026; 90 days from that day end on mié 24 feb, as the reference home says.
const { C, SOMBRA, RADIO, h, tx, icon } = require('../../kit/base.cjs');
const { screen } = require('../../kit/shell.cjs');
const P = require('../../kit/parts.cjs');
const S = require('../../kit/states.cjs');

const L = { inicio: 'C02-inicio-con-plan.dc.html', reservar: 'C03-reservar.dc.html', planes: 'C08-elige-tu-plan.dc.html', detalle: 'C09-detalle-del-plan.dc.html', renovacion: 'C09r-detalle-del-plan-renovacion.dc.html',
  pago: 'C10-pago.dc.html', listo: 'C10b-pago-con-factura.dc.html', qr: 'C10a-pago-qr-ampliado.dc.html', comprobante: 'C10v-pago-comprobante-ampliado.dc.html', datos: 'C10y-pago-cambiar-datos-de-factura.dc.html',
  revision: 'C11-pago-en-revision.dc.html' };
const board = (section) => (file, title, html, covers) => ({ file, title, w: 390, h: 844, html, section, ...(covers ? { covers } : {}) });

// Icons the kit does not carry, drawn with its stroke.
const ico = (d, size = 20, extra = '') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0;${extra}">${d}</svg>`;
const D = {
  tag: '<path d="M4 12.500V5a1 1 0 0 1 1-1h7.500l8 8-8.500 8.500z"/><circle cx="8.500" cy="8.500" r="1.300"/>',
  flame: '<path d="M12 3.500c.500 3.500 5 5.500 5 10.500a5 5 0 0 1-10 0c0-2 1-3.500 2-4.500.300 1.500 1 2.300 2 2.500-.500-3 0-6 1-8.500z"/>',
  undo: '<path d="M8.500 5L4.500 9l4 4M4.500 9h9.500a5 5 0 0 1 0 10H11"/>',
  sun: '<circle cx="12" cy="12" r="3.800"/><path d="M12 3.500v2M12 18.500v2M3.500 12h2M18.500 12h2M6 6l1.400 1.400M16.600 16.600L18 18M18 6l-1.400 1.400M7.400 16.600L6 18"/>',
  expand: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  download: '<path d="M12 4v11M7.500 10.500L12 15l4.500-4.500M4.500 15v3.500A1.500 1.500 0 0 0 6 20h12a1.500 1.500 0 0 0 1.500-1.500V15"/>',
  hourglass: '<path d="M7 4h10M7 20h10M8 4c0 4 4 5 4 8s-4 4-4 8M16 4c0 4-4 5-4 8s4 4 4 8"/>',
};
const any = (name, size = 20, extra = '') => (D[name] ? ico(D[name], size, extra) : icon(name, size, 'currentColor', extra));

// A task screen: the system header with the back control, no tab bar, no branch on the ground (a back control sits where it grows).
// These screens carry small text down to the bottom edge, so the ground keeps only its top-right blob (rule 7).
const BG = `background-color:${C.r50};background-image:radial-gradient(242px 169px at 100% 0,rgba(231,204,191,.95),rgba(231,204,191,0) 72%);`;
const tarea = (o) => screen({ deco: 'none', bg: BG, gap: o.gap ?? 10, over: o.over, body: [P.title(o.title, { back: o.back, href: o.href }), o.body] });
const bs = (n) => `Bs ${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
const strike = (text) => tx('secundario', text, 'text-decoration:line-through;white-space:nowrap');
const centro = (text) => tx('secundario', text, 'text-align:center');
// A refusal or a failure: what happened, on the system's notice with the alert icon.
const alerta = (text) => h('div', { role: 'alert' }, P.note('alert', S.esc(text), { danger: true }));
// The button of a screen with the line the code sets beside it. Off, the reason goes under it (FIX-089).
const pie = (o) => h('div', { style: 'display:flex;flex-direction:column;gap:6px;margin-top:2px', 'data-c': 'pie-de-accion' },
  o.note && centro(o.note), P.btn(o.label, { kind: o.off ? 'off' : 'solid', busy: o.busy, href: o.href }), o.off && centro(o.off));
// The loading state names itself for assistive tech with the code's label and draws the screen's shape.
const cargando = (label, kids) => h('div', { style: 'display:flex;flex-direction:column;gap:10px', role: 'status', 'aria-label': label, 'data-c': 'cargando' }, kids);
const fallo = (text) => S.error({ icon: 'alert', text, retry: 'Reintentar', retryKind: 'solid' });

// --- the catalogue (plans-screen.tsx) -----------------------------------------------------------------------------------
// [name, days, weekly cap, price, list price]. «Clase suelta» never carries the launch offer.
const PLANES = [['Clase suelta', 30, null, 80], ['4 clases', 30, null, 247, 290], ['8 clases', 30, null, 502, 590], ['12 clases', 30, null, 697, 820], ['Bimestral 16 clases', 60, 3, 952, 1120], ['Bimestral 24 clases', 60, 4, 1326, 1560], ['Trimestral 24 clases', 90, 3, 1352, 1590], ['Trimestral 36 clases', 90, 4, 1862, 2190]]
  .map(([name, days, cap, price, list]) => ({ name, days, cap, price, list }));
const TRI = PLANES[7];
// planRowTerms: «Válido por 30 días», or «Válido por 60 días · hasta 3 por semana».
const terms = (p) => `Válido por ${p.days} días${p.cap ? ` · hasta ${p.cap} por semana` : ''}`;
// A plan in the list: the name first, its validity as detail, the price as the figure on the right with the list price struck beside it,
// so the validity keeps the row's whole width and stays on one line.
const planRow = (p, o = {}) => h('a', { style: `display:flex;align-items:center;gap:8px;padding:7px 12px 7px 14px;min-height:54px;box-sizing:border-box;text-decoration:none;color:${C.r600}`, href: L.detalle, 'data-c': 'fila' },
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:1px',
    h('span', 'display:flex;align-items:baseline;gap:8px', tx('titulo-fila', p.name, 'flex:1;min-width:0'), !o.full && p.list && strike(bs(p.list)), tx('titulo-lista', bs(o.full ? p.list || p.price : p.price), 'white-space:nowrap')),
    tx('secundario', terms(p))),
  icon('chev', 16));
const lista = (plans, o = {}) => P.rows(plans.map((p) => planRow(p, o)));
// LaunchBanner: informative, so it is a line with its icon on a white strip, never the shape of a button.
const oferta = (text, ic = 'tag') => h('div', { style: `display:flex;align-items:center;gap:8px;padding:10px 10px;min-height:44px;box-sizing:border-box;border-radius:${RADIO.celda}px;background:${C.blanco};color:${C.r600}`, 'data-c': 'aviso', role: 'note' }, any(ic, 18), tx('compacto-600', text, 'flex:1;min-width:0'));
const OFERTA = 'Oferta por tiempo limitado · 15 % en tu plan';

module.exports = [];
Object.assign(module.exports, { L, board, ico, D, any, BG, tarea, bs, strike, centro, alerta, pie, cargando, fallo, PLANES, TRI, terms, planRow, lista, oferta, OFERTA, P, S, h, tx, icon, C, SOMBRA, RADIO, screen });
