// Shared pieces of «Mis facturas» and «Factura» (apps/client-mobile/src/invoices: my-invoices-screen.tsx, invoice-profile-card.tsx,
// invoice-parts.tsx, invoice-detail-screen.tsx; packages/mobile-core/src/invoices/pdf-invoice.tsx; the sheet is
// apps/client-mobile/src/payments/invoice-data-sheet.tsx). It exports no boards: the 37-facturas-* modules compose their states.
// Neither is a task route (navigation.tsx): both open on top of Perfil with the tab bar in view, Perfil active; «Mis facturas»
// carries the back control «Perfil», «Factura» the back control «Mis facturas».
// Composition: her billing data heads the list in a white card with «Editar» as an outline button; the invoices are a list of rows,
// the date and the amount first, the purchase under them, the state as a label under the purchase (the row keeps its width for the date and amount). An invoice is a detail: the file as a
// neutral placeholder block (never a drawn document), its facts in a white card, «Descargar» as the one solid button at the end.
// Sample: Gilian's purchases (purchaseLabel is the plan's name), her data «Tejada · NIT 78228282» as on the payment boards.
const G = require('./31-pago-0-piezas.cjs');
const { K, P, S, C, SOMBRA, RADIO, h, tx, icon, any, interruptor, centro } = G;
const { screen } = K;

const tabs = P.TABS.client;
const L = { perfil: 'C18-perfil.dc.html', facturas: 'C17-mis-facturas.dc.html', factura: 'C17c-factura.dc.html', preparando: 'C17d-factura-en-preparacion.dc.html', anulada: 'C17c7-factura-pago-anulado.dc.html',
  editar: 'C17e-mis-facturas-editar-datos.dc.html', visor: 'C17v-factura-visor-del-pdf.dc.html' };
const board = (section) => (file, title, html, covers) => ({ file, title, w: 390, h: 844, html, section, ...(covers ? { covers } : {}) });

// --- «Datos de facturación» (InvoiceProfileCard) ----------------------------------------------------------------------------------
const disco = (ic) => h('span', `width:36px;height:36px;border-radius:18px;background:${C.r100};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0`, any(ic, 18));
const editar = () => h('a', { style: `display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 16px;box-sizing:border-box;border-radius:12px;border:1.5px solid ${C.r600};color:${C.r600};text-decoration:none;flex-shrink:0`, href: L.editar, 'data-c': 'boton' }, tx('boton-chico', 'Editar'));
// datos({ saved, every, error }) — `saved` false: only the title; `every`: «Factura en cada pago» as a third line.
const DATA = 'Tejada · NIT 78228282';
const datos = (o = {}) => P.card([h('div', 'display:flex;align-items:center;gap:12px', disco('doc'),
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px', tx('titulo-fila', 'Datos de facturación'), o.saved !== false && tx('secundario', DATA), o.every !== false && o.saved !== false && tx('secundario', 'Factura en cada pago')), editar()),
  o.error && h('span', { style: `display:flex;align-items:flex-start;gap:6px;color:${C.destructivo}`, role: 'alert' }, icon('alert', 16, 'currentColor', 'margin-top:1px'), tx('secundario', o.error, 'flex:1;min-width:0'))],
'padding:12px 14px;display:flex;flex-direction:column;gap:8px', { 'data-c': 'datos-de-facturacion' });

// --- the list ------------------------------------------------------------------------------------------------------------------------
// A row: the date and the amount first, the purchase under them, then the state; «Lista» and «En preparación» as neutral labels, «Pago anulado» as
// the exception (the code's ExceptionPill), in Destructivo outline so it reads as one.
const fila = (date, amount, label, state, href) => P.row({ icon: 'doc', title: `${date} · ${amount}`, sub: label, pillBelow: [state, state === 'Pago anulado' ? 'danger' : 'outline'], href: href || L.factura });
const FILAS = [fila('vie 27 nov', 'Bs 1.862', 'Trimestral 36 clases', 'En preparación', L.preparando), fila('mar 27 oct', 'Bs 502', '8 clases', 'Lista', L.factura), fila('sáb 26 sept', 'Bs 80', 'Clase suelta', 'Pago anulado', L.anulada)];
const NOTA = 'Las facturas salen a nombre del NIT o CI que diste al pagar. Si un dato está mal, avísale al estudio.';
const lista = (o = {}) => [datos(o.datos), P.sec('Tus facturas'), P.rows(FILAS), P.card(tx('secundario', NOTA), 'padding:12px 14px', { 'data-c': 'nota' })];
const facturas = (body, o = {}) => screen({ tabs, on: 3, deco: 'none', gap: o.gap ?? 10, over: o.over, body: [P.title('Mis facturas', { back: 'Perfil', href: L.perfil }), body] });

// --- the sheet «Datos de facturación» from Mis facturas (C17e): «Pedir factura en cada pago», «Guardar», «Volver» ---
const cambio = (on) => h('div', 'display:flex;align-items:center;gap:12px;min-height:44px', tx('titulo-fila', 'Pedir factura en cada pago', 'flex:1;min-width:0'), interruptor(on, 'Pedir factura en cada pago'));
// hoja({ nit, name, every, why }) — `why` turns «Guardar» off and says the reason under it.
const hoja = (o = {}) => S.sheet({ title: 'Datos de facturación', body: [S.field({ label: 'NIT o CI', value: o.nit }), S.field({ label: 'Nombre o razón social', value: o.name }), cambio(o.every)],
  actions: [P.btn('Guardar', { kind: o.why ? 'off' : 'solid', href: o.why ? undefined : L.facturas }), o.why && centro(o.why), P.link('Volver', { href: L.facturas })] });

// --- the invoice ---------------------------------------------------------------------------------------------------------------------
const factura = (body, o = {}) => screen({ tabs, on: 3, deco: 'none', gap: o.gap ?? 10, over: o.over, body: [P.title('Factura', { back: 'Mis facturas', href: L.facturas }), body] });
// Details: «Compra», «NIT o CI», «A nombre de», then «Emitida» once the file is up and «Estado» when the sale was voided.
const LISTA = { compra: '8 clases · Bs 502', emitida: 'mié 28 oct' };
const hechos = (o = {}) => S.facts([['Compra', o.compra || LISTA.compra], ['NIT o CI', '78228282'], ['A nombre de', 'Tejada'], o.emitida !== false && ['Emitida', o.emitida || LISTA.emitida], o.anulada && ['Estado', 'Pago anulado']].filter(Boolean));
// The file is never drawn as a document: a neutral block in the page's proportions with the document icon.
const hojaPdf = (w, kids, o = {}) => h(o.href ? 'a' : 'span', { style: `position:relative;flex-shrink:0;width:${w}px;height:${Math.round(w * 297 / 210)}px;border-radius:8px;background:${o.white ? C.blanco : C.r100};border:1px solid ${C.r200};box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:${C.r600};text-decoration:none`, href: o.href, role: 'img', 'aria-label': o.label || 'Primera página de la factura' }, icon('doc', o.icon || 44), kids);
// vista({ pages, photo, failed }) — the preview card: a PDF's first page with «Ver · N páginas», a photo, or the file's name.
const vista = (o = {}) => P.card(o.photo
  ? h('span', { style: `width:150px;height:200px;border-radius:10px;background:${C.r100};border:1px solid ${C.r200};box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;color:${C.r600}`, role: 'img', 'aria-label': 'Vista previa de la factura' }, icon('camera', 44))
  : o.failed ? hojaPdf(140, tx('secundario', 'Factura.pdf', 'text-align:center'), { white: true, label: 'Factura en PDF', icon: 40 })
    : hojaPdf(140, h('span', 'position:absolute;right:8px;bottom:8px', P.pill(`Ver · ${o.pages === 1 ? '1 página' : `${o.pages || 2} páginas`}`, 'solid')), { href: L.visor }),
'padding:12px;display:flex;justify-content:center', { 'data-c': 'vista-previa' });
const descargar = (o = {}) => h('div', 'display:flex;flex-direction:column;gap:8px;margin-top:2px', o.failed && h('div', { role: 'alert' }, P.note('alert', 'No pudimos descargar la factura. Inténtalo de nuevo.', { danger: true })), P.btn('Descargar', { busy: o.busy }));

// BrandToast after a download: the title, a check and the × that closes it, above the tab bar.
const toast = (title) => h('div', { style: `position:absolute;left:16px;right:16px;bottom:104px;display:flex;align-items:center;gap:10px;padding:6px 4px 6px 14px;border-radius:${RADIO.boton}px;background:${C.r600};color:${C.blanco};box-shadow:0 6px 14px -10px rgba(147,97,93,.6)`, 'data-c': 'aviso-breve', role: 'status' },
  icon('check', 20), tx('titulo-fila', title, 'flex:1;min-width:0'), h('a', { style: `width:44px;height:44px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;color:${C.blanco}`, href: L.factura, 'aria-label': 'Cerrar aviso' }, icon('x', 16)));

module.exports = [];
Object.assign(module.exports, { G, L, tabs, board, disco, editar, DATA, datos, fila, FILAS, NOTA, lista, facturas, cambio, hoja, factura, LISTA, hechos, hojaPdf, vista, descargar, toast, P, S, C, SOMBRA, RADIO, h, tx, icon, any, screen });
