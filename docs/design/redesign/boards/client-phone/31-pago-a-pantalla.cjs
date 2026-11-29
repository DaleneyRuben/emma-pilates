// «Pago por transferencia» · the screen and its states (payment-screen.tsx, transfer-qr-card.tsx, receipt-row.tsx, invoice-row.tsx,
// use-payment-invoice.ts): the boards that existed (C10, C10b, C10e, C10u, C10w, C10x), redrawn, and inventory rows 12–17 and 19–24
// (CP-C-12…17, CP-C-19…24). The old C10e packed two failures in one screen: it is now one board per failure.
const G = require('./31-pago-0-piezas.cjs');
const { K, P, S, C, RADIO, h, pago, pantalla, guardado, noGuardado, DATA } = G;
const board = K.board('Pago');

const CON = { on: true, line: DATA };
const listo = (o = {}) => pago({ receipt: 'ready', invoice: CON, ...o });

// --- Cargando y sin pago abierto ----------------------------------------
const boneCaja = () => h('div', `display:flex;align-items:center;gap:12px;min-height:64px;padding:8px 14px;box-sizing:border-box;border-radius:${RADIO.celda}px;background:${C.blanco};border:1px solid ${C.r100}`, S.bone(36, 36, 18), h('span', 'flex:1;display:flex;flex-direction:column;gap:7px', S.bone('48%', 14), S.bone('62%', 12)));
const cargando = pantalla(K.cargando('Cargando pago', [S.boneHero(118), S.bone(230, 18, 8, 'margin-top:6px'),
  P.card(h('div', 'display:flex;align-items:center;gap:14px', S.bone(G.QR, G.QR, RADIO.celda), h('span', 'flex:1;display:flex;flex-direction:column;gap:9px', S.bone('100%', 12), S.bone('86%', 12), S.bone('54%', 12))), 'padding:14px'),
  S.bone(200, 18, 8, 'margin-top:6px'), boneCaja(), boneCaja(), S.bone('100%', 52, RADIO.boton)]), { gap: 10 });
const sinPago = pantalla(K.fallo('No encontramos un pago pendiente.'), { gap: 10 });

module.exports = [
  board('C10-pago.dc.html', 'C10 · Pago por transferencia', pago()),
  board('C10l-pago-cargando.dc.html', 'C10l · Pago · cargando', cargando, ['CP-C-12']),
  board('C10l2-pago-sin-pago-pendiente.dc.html', 'C10l2 · Pago · sin pago abierto o error al cargar', sinPago, ['CP-C-13']),
  board('C10d-pago-empieza-otro-dia.dc.html', 'C10d · Pago · el plan empieza otro día', pago({ starts: 'empieza el lun 30 nov' }), ['CP-C-14']),
  board('C10q-pago-qr-cargando.dc.html', 'C10q · Pago · el QR todavía carga', pago({ qr: 'loading' }), ['CP-C-15']),
  board('C10q2-pago-qr-error.dc.html', 'C10q2 · Pago · no se pudo cargar el QR', pago({ qr: 'error' }), ['CP-C-16']),
  board('C10q3-pago-qr-guardado.dc.html', 'C10q3 · Pago · QR guardado desde la tarjeta', pago({ notice: guardado() }), ['CP-C-17']),
  board('C10e-pago-errores.dc.html', 'C10e · Pago · no se guardó el QR', pago({ notice: noGuardado() })),
  board('C10e2-pago-fallo-la-subida.dc.html', 'C10e2 · Pago · falló la subida del comprobante', pago({ error: 'No pudimos subir el comprobante. Inténtalo de nuevo.' })),
  board('C10e3-pago-tipo-de-archivo.dc.html', 'C10e3 · Pago · subida rechazada: tipo de archivo', pago({ error: 'Elige una imagen JPEG, PNG o WebP.' }), ['CP-C-20']),
  board('C10e4-pago-imagen-ilegible.dc.html', 'C10e4 · Pago · subida rechazada: imagen ilegible', pago({ error: 'No pudimos leer esa imagen. Prueba con otra captura.' }), ['CP-C-21']),
  board('C10e5-pago-fallo-el-envio.dc.html', 'C10e5 · Pago · falló el envío del comprobante', listo({ error: 'No pudimos enviar el comprobante. Inténtalo de nuevo.' }), ['CP-C-22']),
  board('C10e6-pago-no-se-guardaron-los-datos.dc.html', 'C10e6 · Pago · «Guardar para próximos pagos» no se pudo guardar', listo({ error: 'No pudimos guardar tus datos. Inténtalo de nuevo.' }), ['CP-C-23']),
  board('C10u2-pago-preparando-foto.dc.html', 'C10u2 · Pago · preparando la foto del comprobante', pago({ receipt: 'preparing' }), ['CP-C-19']),
  board('C10u-pago-subiendo-comprobante.dc.html', 'C10u · Pago · subiendo el comprobante', pago({ receipt: 'uploading' })),
  board('C10b-pago-con-factura.dc.html', 'C10b · Pago · comprobante listo y con factura', listo()),
  board('C10w-pago-sin-factura-esta-vez.dc.html', 'C10w · Pago · sin factura esta vez', listo({ invoice: { on: false, line: 'Sin factura en este pago' } })),
  board('C10w2-pago-factura-apagada-con-datos.dc.html', 'C10w2 · Pago · factura apagada con los datos a la vista', listo({ invoice: { on: false, line: DATA } }), ['CP-C-24']),
  board('C10x-pago-sin-datos-de-factura.dc.html', 'C10x · Pago · sin datos de facturación', listo({ invoice: {} })),
];
Object.assign(module.exports, { listo, CON });
