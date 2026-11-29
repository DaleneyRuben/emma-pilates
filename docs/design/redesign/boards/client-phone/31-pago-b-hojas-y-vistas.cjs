// «Pago por transferencia» · what opens over the screen: the «Datos de facturación» sheet (invoice-data-sheet.tsx, fields in
// packages/mobile-core/src/payments/invoice-data-card.tsx) and the two full-screen views (FullScreenImage: the QR and the receipt).
// The boards that existed (C10a, C10c, C10v, C10y, C10z), redrawn, and inventory rows 18 and 25–27 (CP-C-18, CP-C-25…27).
// C10c drew the old inline invoice fields; that state now lives in the sheet, whose confirm button stays off with its reason.
// C10z drew the empty sheet with its button on: in the code a payment's sheet needs the data, so it is off (row 25).
// The old C10a packed the enlarged QR and its saved notice: it is now one board per state.
const G = require('./31-pago-0-piezas.cjs');
const A = require('./31-pago-a-pantalla.cjs');
const { K, P, S, L, C, RADIO, h, tx, icon, visor, qr, guardado, noGuardado, interruptor, centro } = G;
const board = K.board('Pago · hojas y vistas ampliadas');

// --- Hoja «Datos de facturación» ----------------------------------------
// SwitchRow: the label and the switch, on a line of the sheet.
const guardar = (on = true) => h('div', 'display:flex;align-items:center;gap:12px;min-height:44px', tx('titulo-fila', 'Guardar para próximos pagos', 'flex:1;min-width:0'), interruptor(on, 'Guardar para próximos pagos'));
// datos({ nit, name, why, invoice }) — `why` turns the confirm button off and says the reason under it (confirmDisabledReason).
const datos = (o = {}) => A.listo({ invoice: o.invoice || A.CON, over: S.sheet({ title: 'Datos de facturación',
  body: [S.field({ label: 'NIT o CI', value: o.nit }), S.field({ label: 'Nombre o razón social', value: o.name }), guardar()],
  actions: [P.btn('Usar en este pago', { kind: o.why ? 'off' : 'solid', href: o.why ? undefined : L.listo }), o.why && centro(o.why), P.link('Volver', { href: L.listo })] }) });

// --- Vistas ampliadas ---------------------------------------------------
const qrGrande = (o = {}) => visor({ title: 'QR del estudio', back: L.pago, banner: o.saved && guardado(true), media: qr(294), note: 'Guárdalo para elegirlo desde la galería en tu app bancaria.',
  foot: [P.btn('Guardar QR'), o.failed && noGuardado()] });
// The receipt she picked, big: a neutral block in the proportions of a phone capture.
const captura = h('span', { style: `width:236px;height:400px;border-radius:${RADIO.celda}px;background:${C.r100};border:1px solid ${C.r200};box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;color:${C.r600}`, role: 'img', 'aria-label': 'Comprobante adjunto' }, icon('doc', 56));
const comprobanteGrande = visor({ title: 'Tu comprobante', back: L.listo, media: captura, note: 'Revisa que se lean el monto, la fecha y el destinatario.', foot: P.btn('Cambiar comprobante', { kind: 'outline' }) });

module.exports = [
  board('C10y-pago-cambiar-datos-de-factura.dc.html', 'C10y · Pago · hoja «Datos de facturación», cambiar los datos', datos({ nit: '78228282', name: 'Tejada' })),
  board('C10z-pago-agregar-datos-de-factura.dc.html', 'C10z · Pago · hoja «Datos de facturación» vacía: falta el NIT o CI', datos({ invoice: {}, why: 'Completa el NIT o CI.' }), ['CP-C-25']),
  board('C10z2-pago-datos-de-factura-nit-no-valido.dc.html', 'C10z2 · Pago · hoja «Datos de facturación», NIT o CI no válido', datos({ invoice: {}, nit: 'SIN-NIT', name: 'Tejada', why: 'Revisa el NIT o CI.' }), ['CP-C-26']),
  board('C10c-pago-factura-sin-completar.dc.html', 'C10c · Pago · hoja «Datos de facturación», falta el nombre', datos({ invoice: {}, nit: '78228282', why: 'Completa el nombre o razón social.' }), ['CP-C-27']),
  board('C10a-pago-qr-ampliado.dc.html', 'C10a · Pago · QR ampliado', qrGrande()),
  board('C10a2-pago-qr-ampliado-guardado.dc.html', 'C10a2 · Pago · QR ampliado y guardado', qrGrande({ saved: true })),
  board('C10a3-pago-qr-ampliado-no-se-guardo.dc.html', 'C10a3 · Pago · QR ampliado, no se pudo guardar', qrGrande({ failed: true }), ['CP-C-18']),
  board('C10v-pago-comprobante-ampliado.dc.html', 'C10v · Pago · comprobante en grande', comprobanteGrande),
];
