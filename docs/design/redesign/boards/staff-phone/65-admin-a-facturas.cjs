// «Facturas» (invoices/invoices-screen.tsx) and «Factura del pago» before a file is chosen or when sending it fails
// (invoice-screen.tsx, invoice-cards.tsx, invoice-source-sheet.tsx). The list keeps the tab bar on Pagos; the payment's invoice is
// a task: its amount is the main card with the payment's state, «Datos de la factura» follow, then the drop box and the footer
// («Elegir factura» the one solid button). The failures sit at the head of the footer as NoticeRow; the file she chose stays.
const Z = require('./65-admin-0-piezas.cjs');

const { X, N, P, C, h, tx, icon, grupo, POR_SUBIR, SUBIDAS, facturas, PAGO, caja, elegido, factura, velo, A } = Z;
const board = X.board('Administradora · facturas');
const V = PAGO.valeria;

// --- the list ------------------------------------------------------------------------------------------------------------------------
// «Por subir · 4» as E-D01 counts it: the confirmed sales whose client asked for an invoice, then the line that says so.
const porSubir = facturas(0, [grupo(null, POR_SUBIR), P.card(tx('cuerpo', 'Pagos confirmados de clientas que pidieron factura.'), 'padding:12px 16px', { 'data-c': 'nota' })]);
// «Subidas»: who uploaded each (her first name); no note.
const subidas = facturas(1, [grupo(null, SUBIDAS)]);
// Nothing left to upload: EmptyState with the receipt, the title and when one appears; no action (the tabs are the way on).
const nada = facturas(0, [A.vacio({ fig: 'side.png', size: 148, pad: '28px 8px', title: 'No hay facturas por subir', text: 'Cuando una clienta pida factura y confirmes su pago, aparece aquí.' })], 0);

// --- por emitir ----------------------------------------------------------------------------------------------------------------------
// Valeria Quiroga's Paquete de 12 clases, confirmed at 08:20: the drop box, «Elegir factura» and what uploading does.
const porEmitir = (o = {}) => factura(V, { body: caja(), ...o });
// The source sheet (E-D20): two rows, «Elegir una imagen» and «Elegir un PDF», and «Cancelar» on a card of its own (no «Tomar foto»).
const opcion = (ic, label, href) => h('a', { style: `display:flex;align-items:center;justify-content:center;gap:8px;min-height:56px;text-decoration:none;color:${C.r600}`, href }, icon(ic, 20), tx('titulo-fila', label));
const fuentes = [velo(), h('div', { style: 'position:absolute;left:8px;right:8px;bottom:24px;display:flex;flex-direction:column;gap:8px', 'data-c': 'hoja', role: 'dialog', 'aria-label': 'Elegir factura' },
  P.card([opcion('camera', 'Elegir una imagen', N.foto), X.raya(0), opcion('doc', 'Elegir un PDF', N.pdf)], 'overflow:hidden'),
  P.card(h('a', { style: `display:flex;align-items:center;justify-content:center;min-height:56px;text-decoration:none;color:${C.r600}`, href: N.factura }, tx('boton', 'Cancelar')), 'overflow:hidden'))];

// A payment that cannot take an invoice: no drop box and no footer. Carla Mendoza's Paquete de 4 clases, voided on the web (E-D06b);
// Paula Rivas's Paquete de 4 clases in cash this morning (E-P06a), for which she asked no invoice.
const anulado = factura(PAGO.carla, { state: 'Anulado', foot: false });
const sinDatos = factura(PAGO.paula, { foot: false });

// What the picker returned: the box stays and the line heads the footer above «Elegir factura».
const rechazado = porEmitir({ failure: 'Este archivo no sirve. Sube un PDF, JPG o PNG de hasta 10 MB.' });
const selector = porEmitir({ failure: 'No pudimos abrir tus archivos. Inténtalo de nuevo.' });
const actualizar = porEmitir({ failure: 'Para subir un PDF, actualiza la app. Mientras tanto puedes subir una foto.' });

// --- no se pudo subir ----------------------------------------------------------------------------------------------------------------
// «Subir factura» failed: the file she chose stays over the footer, «Reintentar» repeats only what failed, then «Elegir otro
// archivo» and «Cancelar». A PDF (already up, so it reads its pages and size) and a photo.
const falloEnvio = (kind) => factura(V, { body: elegido(kind), failure: 'No pudimos subir la factura. Revisa tu conexión e inténtalo de nuevo.', retry: true });
// The payment changed meanwhile: the refusal heads the footer, which no longer offers a retry, only «Subir factura» again.
const cambio = factura(V, { body: elegido('pdf'), failure: 'Este pago fue anulado y ya no recibe factura.', picked: true });

module.exports = [
  board(N.facturas, 'D16 · Facturas · por subir', porSubir),
  board(N.subidas, 'D17 · Facturas · subidas', subidas),
  board('E-D18.dc.html', 'D18 · Facturas · nada por subir (dato de este tablero: las cuatro ya se subieron)', nada),
  board(N.factura, 'D19 · Factura del pago · por emitir', porEmitir()),
  board('E-D19a.dc.html', 'D19a · Factura del pago · pago anulado', anulado, ['EP-C-43']),
  board('E-D19b.dc.html', 'D19b · Factura del pago · la clienta no pidió factura', sinDatos, ['EP-C-44']),
  board('E-D19c.dc.html', 'D19c · Factura del pago · archivo rechazado', rechazado, ['EP-C-49']),
  board('E-D19d.dc.html', 'D19d · Factura del pago · no se pudieron abrir los archivos', selector, ['EP-C-50']),
  board('E-D19e.dc.html', 'D19e · Factura del pago · actualiza la app para subir un PDF', actualizar, ['EP-C-51']),
  board(N.fuente, 'D20 · Factura del pago · de dónde sale el archivo', porEmitir({ over: fuentes })),
  board('E-D22.dc.html', 'D22 · Factura del pago · no se pudo subir (PDF elegido)', falloEnvio('pdf')),
  board('E-D22a.dc.html', 'D22a · Factura del pago · no se pudo subir, con la foto elegida', falloEnvio('foto'), ['EP-C-47']),
  board('E-D22b.dc.html', 'D22b · Factura del pago · el pago fue anulado mientras tanto', cambio, ['EP-C-52']),
  board('E-D22b2.dc.html', 'D22b2 · Factura del pago · el pago todavía no está confirmado', factura(V, { body: elegido('pdf'), failure: 'Este pago todavía no está confirmado.', picked: true }), ['EP-C-52']),
  board('E-D22b3.dc.html', 'D22b3 · Factura del pago · la clienta no pidió factura', factura(V, { body: elegido('pdf'), failure: 'La clienta no pidió factura en este pago.', picked: true }), ['EP-C-52']),
];
