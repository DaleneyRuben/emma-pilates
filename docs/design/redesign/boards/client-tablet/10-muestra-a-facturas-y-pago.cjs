// Checkpoint sample · Mis facturas, Pago and Elige tu plan on a tablet.
// 17T (CT-A-3) · my-invoices-screen.tsx:153 renders `SplitPanels` when `useWideScreen()`: the 392 pt list panel starts with «Datos de
//   facturación», «Tus facturas», the rows and the note; invoice-panel.tsx draws the chosen invoice beside it (InvoiceDetailScreen with
//   `InInvoicePanel`: a «Factura» section title instead of its band, the preview, the facts, «Descargar»). The chosen row stays marked
//   (rule 32). Mis facturas is not a task route: the tab bar stays, Perfil active.
// 10T (CT-A-2) · payment-screen.tsx:197-271: the amount's main card at full width, `TabletColumns` with equal halves (the QR | the
//   receipt and the «Factura» row), and the footer's note and button in a `TabletColumn` of 480. The code pins that footer on a white
//   panel; as on the phone boards the button ends the form (rule 27), in the 480 column.
// 08Tr (CT-A-22) · plans-screen.tsx:213-238: the renewal main card at full width, then «Otros planes» as `TabletGrid` of `PlanCard`
//   (name, terms, the price at the card's foot), the last alone on the left; the quiet launch line under the grid.
const M = require('./10-muestra-0-piezas.cjs');
const V = require('../client-phone/37-facturas-0-piezas.cjs');
const G = require('../client-phone/31-pago-0-piezas.cjs');
const K = require('../client-phone/30-planes-0-piezas.cjs');
const { P, C, h, tx, tarea, conBarra, columna, mitades, grilla, paneles, ancha, elegida } = M;

// --- 17T · Mis facturas with the chosen invoice beside the list ---------------------------------------------------------------------
const fila = (date, amount, label, state, sel) => (sel ? elegida : (x) => x)(P.row({ icon: 'doc', title: label, sub: `${date} · ${amount.replace(' ', '\u00a0')}`, pill: [state, state === 'Pago anulado' ? 'danger' : 'outline'], href: '#', sel }));
const listaFacturas = [V.datos(), P.sec('Tus facturas'),
  P.rows([fila('vie 27 nov', 'Bs 1.862', 'Trimestral 36 clases', 'En preparación'), fila('mar 27 oct', 'Bs 502', '8 clases', 'Lista', true), fila('sáb 26 sept', 'Bs 80', 'Clase suelta', 'Pago anulado')]),
  P.card(tx('secundario', V.NOTA), 'padding:12px 14px', { 'data-c': 'nota' })];
const detalleFactura = [tx('titulo-seccion', 'Factura', '', { tag: 'h2', attrs: { style: 'font-family:Lora,serif;font-size:24px;font-weight:500;line-height:1.15;margin:0' } }),
  V.vista(), V.hechos(), V.descargar()];
const facturas = conBarra({ on: 3, gap: 14, body: [P.title('Mis facturas', { back: 'Perfil', href: '18T-perfil.dc.html' }), paneles(listaFacturas, detalleFactura)] });

// --- 10T · Pago por transferencia -----------------------------------------------------------------------------------------------------
// The receipt and the invoice: two rows of one white card (paso2 is local to the phone module, so it is composed again here).
const paso2 = () => P.card([G.comprobante('empty'), h('div', `height:1px;background:${C.r100};margin:0 14px`), G.factura({})], 'overflow:hidden', { 'data-c': 'comprobante-y-factura' });
// On arrival: no receipt yet, so «Enviar comprobante» is off and says why under it; no saved invoice data, so «Factura» is off (C10).
const pago = tarea({ title: 'Pago por transferencia', back: 'Detalle del plan', href: '09T-detalle-del-plan.dc.html', gap: 14, body: [
  ancha(G.monto()).replace('max-width:214px', 'max-width:420px'),
  mitades([P.sec('1 · Paga con el QR del estudio'), G.qrCard()], [P.sec('2 · Sube tu comprobante'), paso2()]),
  columna(480, G.enviar('empty'), 6)] });

// --- 08Tr · Elige tu plan · renovar ------------------------------------------------------------------------------------------------
// PlanRenewalHero as on the phone board C08r: her plan, its terms, the price with the launch offer and «Renovar este plan» in white.
const renovar = (p) => { const pct = Math.round((1 - p.price / p.list) * 100);
  return ancha(h('div', { style: `${P.HERO}padding:22px 24px 20px;display:flex;flex-direction:column;gap:4px`, 'data-c': 'tarjeta-principal' },
    tx('etiqueta', `Renueva tu plan · ${pct} % menos`, 'position:relative'), tx('titulo-seccion', p.name, 'margin-top:2px;position:relative'),
    tx('compacto', `${p.days} días${p.cap ? ` · hasta ${p.cap} por semana` : ''}`, 'position:relative'),
    h('div', 'display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:10px;position:relative',
      h('span', 'display:flex;flex-direction:column;gap:2px', tx('cifra-grande', K.bs(p.price)), K.strike(K.bs(p.list))),
      P.btn('Renovar este plan', { kind: 'white', small: true, href: '09Tr-detalle-del-plan-renovacion.dc.html', style: 'width:auto;flex-shrink:0;padding:0 22px' })))); };
// PlanCard (08T): its own white card, the name and terms on top, the price and the struck list price at the card's foot; no chevron.
const tarjetaPlan = (p) => P.card([h('span', 'display:flex;flex-direction:column;gap:2px', tx('titulo-fila', p.name), tx('secundario', K.terms(p))),
  h('span', 'display:flex;align-items:baseline;gap:10px;margin-top:auto', tx('cifra', K.bs(p.price)), p.list && K.strike(K.bs(p.list)))],
'display:flex;flex-direction:column;gap:14px;padding:18px 20px;min-height:116px;box-sizing:border-box', { href: '09T-detalle-del-plan.dc.html', 'data-c': 'plan' });
const otros = K.PLANES.filter((p) => p !== K.TRI);
const renovacion = tarea({ title: 'Elige tu plan', back: 'Inicio', href: '02T-inicio.dc.html', gap: 14, body: [
  renovar(K.TRI), P.sec('Otros planes'), grilla(otros.map(tarjetaPlan)), K.oferta(K.OFERTA)] });

const board = M.board('Muestra tablet · facturas, pago y planes');
module.exports = [
  board('17T-mis-facturas.dc.html', '17T · Mis facturas · factura elegida al lado de la lista', facturas, { repoName: '17T Mis Facturas (Tablet).dc.html', covers: ['CT-A-3'] }),
  board('10T-pago.dc.html', '10T · Pago por transferencia', pago, { repoName: '10T Pago (Tablet).dc.html', covers: ['CT-A-2'] }),
  board('08Tr-elige-tu-plan-renovar.dc.html', '08Tr · Elige tu plan · renovar', renovacion, { covers: ['CT-A-22'] }),
];
