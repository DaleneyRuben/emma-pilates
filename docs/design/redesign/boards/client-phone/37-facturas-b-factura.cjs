// «Factura» (invoice-detail-screen.tsx, pdf-invoice.tsx): the boards that existed (C17c, C17d), redrawn, and inventory rows 72–81
// (CP-C-72…81). The file's preview card, then the facts, then «Descargar» at the end (the code sets it on a white panel over the
// tab bar; here it ends the page, rule 27). A notice about the download goes over the button.
// The PDF viewer (77) is the code's dark full-screen view: rosa profundo ground, «Cerrar» (×) and «Factura · 1 de 2» on top, the
// pages as neutral blocks (the second one peeks: the viewer scrolls), «Descargar» in white at the foot. It has no system header and no tab bar.
const V = require('./37-facturas-0-piezas.cjs');
const { P, S, C, h, tx, icon, factura, hechos, vista, descargar, toast, hojaPdf, screen, any } = V;
const board = V.board('Factura');

const lista = (o = {}) => factura([vista(o.vista), hechos(o.hechos), descargar(o)], { over: o.over });

// --- Cargando y error ---------------------------------------------------------
const cargando = factura(h('div', { style: 'display:flex;flex-direction:column;gap:10px', role: 'status', 'aria-label': 'Cargando la factura', 'data-c': 'cargando' },
  P.card(h('div', 'display:flex;justify-content:center', S.bone(140, 198, 8)), 'padding:12px'), P.card([S.bone('100%', 16), S.bone('100%', 16), S.bone('100%', 16)], 'padding:16px 14px;display:flex;flex-direction:column;gap:20px'), S.bone('100%', 52, 18)));
const error = factura(S.error({ icon: 'alert', text: 'No pudimos cargar la factura.', retry: 'Reintentar', retryKind: 'solid' }));

// --- En preparación: the hourglass on a disc, the two lines, then the facts (no «Emitida», no button) ---
const disco = h('span', `width:56px;height:56px;border-radius:28px;background:${C.blanco};box-shadow:0 4px 14px -8px rgba(147,97,93,.35);display:inline-flex;align-items:center;justify-content:center;align-self:center;margin-top:12px`, any('hourglass', 28));
const preparando = factura([disco, tx('titulo-bloque', 'El estudio está preparando tu factura', 'text-align:center'), tx('cuerpo', 'Te avisamos cuando esté lista.', 'text-align:center;margin-bottom:8px'),
  hechos({ compra: 'Trimestral 36 clases · Bs 1.862', emitida: false })]);

// --- El visor del PDF -----------------------------------------------------------
const visor = screen({ deco: 'none', bg: `background-color:${C.r600};`, gap: 12, top: 54, body: [
  h('div', 'display:flex;align-items:center;gap:8px;color:#FFFBFB;margin:0 -8px', h('a', { style: `width:44px;height:44px;display:inline-flex;align-items:center;justify-content:center;color:${C.blanco}`, href: V.L.factura, 'aria-label': 'Cerrar' }, icon('x', 22)),
    tx('titulo-fila', 'Factura · 1 de 2', `flex:1;text-align:center;color:${C.blanco}`), h('span', 'width:44px')),
  h('div', 'height:620px;display:flex;flex-direction:column;align-items:center;gap:12px;overflow:hidden;margin:0 -16px', hojaPdf(358, null, { white: true, label: 'Página 1 de 2', icon: 56 }), hojaPdf(358, null, { white: true, label: 'Página 2 de 2', icon: 56 })),
  P.btn('Descargar', { kind: 'white' })] }).replace('data-c="pantalla"', 'data-c="pantalla" data-sin-encabezado="1"');

module.exports = [
  board('C17c-factura.dc.html', 'C17c · Factura lista (PDF de 2 páginas)', lista()),
  board('C17c2-factura-cargando.dc.html', 'C17c2 · Factura · cargando', cargando, ['CP-C-72']),
  board('C17c3-factura-error.dc.html', 'C17c3 · Factura · error al cargar o no encontrada', error, ['CP-C-73']),
  board('C17d-factura-en-preparacion.dc.html', 'C17d · Factura en preparación', preparando),
  board('C17c4-factura-foto.dc.html', 'C17c4 · Factura subida como foto', lista({ vista: { photo: true } }), ['CP-C-74']),
  board('C17c5-factura-pdf-de-una-pagina.dc.html', 'C17c5 · Factura · PDF de una página', lista({ vista: { pages: 1 } }), ['CP-C-75']),
  board('C17c6-factura-vista-previa-no-cargo.dc.html', 'C17c6 · Factura · no se pudo cargar la vista previa del PDF', lista({ vista: { failed: true } }), ['CP-C-76']),
  board('C17v-factura-visor-del-pdf.dc.html', 'C17v · Factura · visor del PDF a pantalla completa', visor, ['CP-C-77']),
  board('C17c7-factura-pago-anulado.dc.html', 'C17c7 · Factura de un pago anulado', lista({ hechos: { compra: 'Clase suelta · Bs 80', emitida: 'lun 28 sept', anulada: true } }), ['CP-C-78']),
  board('C17c8-factura-guardada-en-descargas.dc.html', 'C17c8 · Factura · aviso «Guardada en Descargas» (Android)', lista({ over: toast('Guardada en Descargas') }), ['CP-C-79']),
  board('C17c9-factura-guardada.dc.html', 'C17c9 · Factura · aviso «Factura guardada»', lista({ over: toast('Factura guardada') }), ['CP-C-80']),
  board('C17j-factura-descarga-fallida.dc.html', 'C17j · Factura · no se pudo descargar', lista({ failed: true }), ['CP-C-81']),
];
