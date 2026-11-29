// Client tablet, part 2 · Congelar plan, Mi plan without a plan, Mis facturas empty and with nothing chosen, the invoice full screen.
// 12Ti (CT-A-7) · freeze-plan-screen.tsx:191-262: a task route (back «Mi plan», no tab bar); the form in a centred `TabletColumn` of 560
//   (the rules line, the calendar card, the summary, «Motivo»), the button in a `TabletColumn` of 480. The code pins that button on
//   its footer panel; as on the phone board C12i it ends the content (rule 27), in the 480 column. The whole month fits the tablet, so
//   the board is drawn at rest, not scrolled. Dates as C12i: lun 7 to dom 13 dic, the plan then ends mié 3 mar.
// 12Ta (CT-A-23) · subscription-screen.tsx:90: StateScreen `card` replaces the two columns, across the page (no column in the code),
//   under «Mi plan» with the back control «Inicio» and the tab bar on Inicio (as 12T); the phone board C12a's card.
// 17Tb (CT-A-25) · my-invoices-screen.tsx:143: no list and detail: «Datos de facturación», «Tus facturas» and the empty state across
//   the page (as the phone board C17b). Mis facturas keeps the tab bar, Perfil active.
// 17Tn (CT-A-26) · my-invoices-screen.tsx:153 and invoice-panel.tsx:32: the 392 pt list panel with no row chosen, the right panel
//   «Elige una factura» (EmptyState `panel`).
// 17Tc (CT-A-13) · invoice-detail-screen.tsx:112: opened from a notification (notification-actions.ts sends it to ProfileTab →
//   InvoiceDetail) it is the full screen: its own header (back control, «Factura»), the phone layout stretched between the page
//   margins, no list. The tab stack starts at the invoice, so going back returns to Notificaciones, on Inicio; the tab bar shows
//   Perfil. «Descargar» ends the content (the code pins it on the footer, rule 27). Sample as the phone board C17c.
const Z = require('./30-0-piezas.cjs');
const F = require('../client-phone/36-congelar-0-piezas.cjs');
const V = require('../client-phone/37-facturas-0-piezas.cjs');
const { P, S, h, tx, screen, W, H, tabs, elige, M } = Z;
const { tarea, conBarra, columna, paneles } = M;

const L = { miPlan: '12T-mi-plan.dc.html', inicio: '02T-inicio.dc.html', planes: '08T-elige-tu-plan.dc.html', perfil: '18T-perfil.dc.html', avisos: '19T-notificaciones.dc.html' };

// --- 12Ti · Congelar plan ----------------------------------------------------------------------------------------------------------
const congelar = tarea({ title: 'Congelar plan', back: 'Mi plan', href: L.miPlan, gap: 14, body: [
  columna(560, [F.reglas(), F.calendario({ ...F.DIC, start: 7, end: 13 }), F.resumen(F.SEMANA), F.motivo({ value: F.MOTIVO })], 12),
  columna(480, F.enviar())] });

// --- 12Ta · Mi plan sin plan ---------------------------------------------------------------------------------------------------------
const sinPlan = screen({ w: W, h: H, tabs, on: 0, deco: 'none', gap: 14, body: [P.title('Mi plan', { back: 'Inicio', href: L.inicio }),
  P.card(S.empty({ fig: 'side.png', title: 'Aún no tienes un plan.', text: 'Elige el paquete que mejor te acomode.', action: P.btn('Comprar un plan', { href: L.planes }) }), 'padding:4px 14px 14px')] });

// --- Mis facturas ---------------------------------------------------------------------------------------------------------------------
const cabecera = P.title('Mis facturas', { back: 'Perfil', href: L.perfil });
const vacio = conBarra({ on: 3, gap: 14, body: [cabecera, V.datos(), P.sec('Tus facturas'),
  S.empty({ fig: 'side.png', title: 'Aún no tienes facturas', text: 'Cuando pidas factura al pagar, el estudio la sube aquí y te avisamos.' })] });
// The phone board's rows, with the amount held on one line in the 392 panel (the plan's name may wrap).
const nb = (s) => s.replace(' ', '\u00a0');
const filas = [V.fila('vie 27 nov', nb('Bs 1.862'), 'Trimestral 36 clases', 'En preparación', V.L.preparando), V.fila('mar 27 oct', nb('Bs 502'), '8 clases', 'Lista'), V.fila('sáb 26 sept', nb('Bs 80'), 'Clase suelta', 'Pago anulado', V.L.anulada)];
const listaPanel = [V.datos(), P.sec('Tus facturas'), P.rows(filas), P.card(tx('secundario', V.NOTA), 'padding:12px 14px', { 'data-c': 'nota' })];
const nada = conBarra({ on: 3, gap: 14, body: [cabecera, paneles(listaPanel, elige('doc', 'Elige una factura', 'Toca una factura de la lista para ver sus datos y descargarla aquí.'))] });

// --- 17Tc · Factura a pantalla completa ---------------------------------------------------------------------------------------------
const factura = conBarra({ on: 3, gap: 14, body: [P.title('Factura', { back: 'Notificaciones', href: L.avisos }), V.vista(), V.hechos(), V.descargar()] });

const board = M.board('Clientas en tablet · plan y facturas');
module.exports = [
  board('12Ti-congelar-plan.dc.html', '12Ti · Congelar plan · fechas elegidas', congelar, { covers: ['CT-A-7'] }),
  board('12Ta-mi-plan-sin-plan.dc.html', '12Ta · Mi plan · sin plan', sinPlan, { covers: ['CT-A-23'] }),
  board('17Tb-mis-facturas-vacio.dc.html', '17Tb · Mis facturas · vacío, con la tarjeta de datos encima', vacio, { covers: ['CT-A-25'] }),
  board('17Tn-mis-facturas-nada-elegido.dc.html', '17Tn · Mis facturas · ninguna factura elegida', nada, { covers: ['CT-A-26'] }),
  board('17Tc-factura.dc.html', '17Tc · Factura a pantalla completa, abierta desde una notificación', factura, { covers: ['CT-A-13'] }),
];
