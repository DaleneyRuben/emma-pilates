// «Factura del pago» once a file is chosen or uploaded (invoices/invoice-screen.tsx, invoice-picked-card.tsx, invoice-cards.tsx,
// picked-pdf-viewer.tsx and mobile-core's FullScreenImage and ConfirmationSheet): the chosen PDF or photo before it is sent, the
// PDF going up as soon as it is chosen, the views that open it big, the issued invoice with its two quiet actions, removing it.
// The chosen file sits where the drop box was; «Subir factura» is the one solid button. The big views are white pages with their
// own title and «× Cerrar» (FullScreenImage «light»); the issued photo opens on rosa profundo (FullScreenImage «dark»).
const Z = require('./65-admin-0-piezas.cjs');

const { X, N, P, S, C, h, tx, icon, PAGO, elegido, archivo, factura, caja, vista, pagina, paginas, toast2, A, FA, PDF } = Z;
const board = X.board('Administradora · factura elegida y emitida');
const V = PAGO.valeria;
const M = PAGO.mariana;

// --- elegida ---------------------------------------------------------------------------------------------------------------------------
// The PDF is up (it opens its pages); while it uploads its progress takes the card; when that upload failed the card says so and
// the footer offers «Reintentar». The photo shows by its thumbnail. While «Subir factura» sends it, «Cambiar» and × are off.
const pdf = factura(V, { body: elegido('pdf'), picked: true });
const subiendo = factura(V, { body: elegido('subiendo'), picked: true });
const falloPdf = factura(V, { body: elegido('fallo'), failure: 'No pudimos subir la factura. Revisa tu conexión e inténtalo de nuevo.', retry: true });
const foto = factura(V, { body: elegido('foto'), picked: true });
const enviando = factura(V, { body: elegido('foto', { busy: true }), picked: true, busy: true });

// --- en grande ---------------------------------------------------------------------------------------------------------------------------
// PickedPdfViewer: the file's name as the title, one page at a time on a bordered white sheet (the page is a neutral block, never
// a drawn document), the arrows round «Página 1 de 2», the hint, «Cambiar». When the pages cannot be drawn, the sheet says so.
const pdfGrande = vista({ title: PDF, back: N.pdf, body: [pagina(FA.hojaPdf(236, '', { white: true, label: 'Página 1 de la factura', icon: 48 })), ...paginas(1, 2)] });
const sinPaginas = vista({ title: PDF, back: N.pdf, body: [pagina(h('div', 'display:flex;flex-direction:column;align-items:center;gap:12px;max-width:240px;text-align:center', icon('doc', 40), tx('secundario', 'No pudimos mostrar las páginas. Puedes subirla igual.'))), ...paginas(1, 1)] });
// The chosen photo (FullScreenImage «light», «Tu factura»): the photo whole, the note under it, «Cambiar».
const imagen = h('span', { style: `display:flex;align-items:center;justify-content:center;width:100%;height:420px;border-radius:16px;background:${C.r100};box-shadow:inset 0 0 0 1px ${C.r200};color:${C.r600}`, role: 'img', 'aria-label': 'Factura elegida' }, icon('camera', 48));
const fotoGrande = vista({ title: 'Tu factura', back: N.foto, body: [imagen, tx('cuerpo', 'Pellizca para ampliar. Revisa que se lean el NIT, el nombre y el monto.', 'text-align:center;align-self:center;max-width:300px')] });

// --- emitida -----------------------------------------------------------------------------------------------------------------------------
// Valeria's photo, uploaded now (09:41): the state reads «Factura emitida», the file card with «Ver factura», «Reemplazar» and
// «Quitar factura», and BrandToast with the line on what she sees.
const FOTO = { file: 'factura-131.jpg', by: 'Subida por Patricia Quispe · vie 27 nov · 09:41' };
const emitida = factura(V, { state: 'Factura emitida', body: archivo(FOTO), issued: true, over: toast2('Factura subida', 'Valeria ya puede verla en su app') });
// Mariana Peña's invoice from «Subidas», a PDF Ana uploaded last week: its first page instead of «Ver factura».
const MPDF = { pdf: true, file: 'factura-000123.pdf', by: 'Subida por Ana Méndez · jue 19 nov · 19:40' };
const emitidaPdf = (o = {}) => factura(M, { state: 'Factura emitida', body: archivo(MPDF), issued: true, ...o });
// The issued photo enlarged (FullScreenImage «dark», «Factura ampliada»): the photo whole on rosa profundo, the × to close it.
const cerrarX = h('a', { style: `position:absolute;top:56px;right:12px;width:44px;height:44px;display:inline-flex;align-items:center;justify-content:center;color:${C.blanco}`, href: N.emitida, 'aria-label': 'Cerrar' }, icon('x', 24));
const ampliada = X.screen({ deco: 'none', bg: `background-color:${C.r600};`, gap: 0, over: cerrarX, body: [h('div', { style: 'flex:1;display:flex;align-items:center;justify-content:center', role: 'img', 'aria-label': 'Factura ampliada' },
  h('span', `display:flex;align-items:center;justify-content:center;width:300px;height:420px;border-radius:12px;background:${C.r100};color:${C.r600}`, icon('camera', 56)))] }).replace('data-c="pantalla"', 'data-c="pantalla" data-sin-encabezado="1"');
// «¿Quitar la factura?» (ConfirmationSheet, destructive): the consequence, «Sí, quitar factura» in Destructivo, «Cancelar».
const quitar = emitidaPdf({ over: S.sheet({ title: '¿Quitar la factura?', text: 'Mariana dejará de verla en Mis facturas y el pago vuelve a quedar por emitir. Queda registrado quién la quitó.',
  actions: [P.btn('Sí, quitar factura', { kind: 'danger', href: 'E-D21d.dc.html' }), P.link('Cancelar', { href: 'E-D21a.dc.html' })] }) });
// Removed: the payment is «Confirmado» again with the drop box, and BrandToast «Factura quitada».
const quitada = factura(M, { body: caja(), over: A.toast('Factura quitada', 24) });
// Removing failed: the line heads the footer, the invoice and its actions stay.
const noQuitada = emitidaPdf({ failure: 'No pudimos quitar la factura. Inténtalo de nuevo.' });

module.exports = [
  board(N.pdf, 'D27 · Factura del pago · PDF elegido', pdf),
  board('E-D27a.dc.html', 'D27a · Factura del pago · PDF subiendo al elegirlo', subiendo, ['EP-C-45']),
  board('E-D27b.dc.html', 'D27b · Factura del pago · el PDF no se pudo subir al elegirlo', falloPdf, ['EP-C-46']),
  board(N.foto, 'D28 · Factura del pago · imagen elegida', foto),
  board('E-D28a.dc.html', 'D28a · Factura del pago · subiendo la factura', enviando, ['EP-C-48']),
  board(N.pdfGrande, 'D29 · Factura del pago · PDF en grande', pdfGrande),
  board('E-D29a.dc.html', 'D29a · Factura del pago · PDF en grande sin páginas', sinPaginas, ['EP-C-58']),
  board(N.fotoGrande, 'D30 · Factura del pago · imagen en grande', fotoGrande),
  board(N.emitida, 'D21 · Factura del pago · emitida', emitida),
  board('E-D21a.dc.html', 'D21a · Factura del pago · emitida en PDF', emitidaPdf(), ['EP-C-53']),
  board(N.ampliada, 'D21b · Factura del pago · factura ampliada', ampliada, ['EP-C-54']),
  board(N.quitar, 'D21c · Factura del pago · ¿quitar la factura?', quitar, ['EP-C-55']),
  board('E-D21d.dc.html', 'D21d · Factura del pago · factura quitada', quitada, ['EP-C-56']),
  board('E-D21e.dc.html', 'D21e · Factura del pago · no se pudo quitar', noQuitada, ['EP-C-57']),
];
