// «Revisar pago» (administrator/review-payment-screen.tsx, payment-breakdown.tsx, administrator-format.ts and mobile-core's
// FullScreenImage): a pending payment from its top and from its end, the receipt missing, loading or failing, the decision that
// failed, the receipt enlarged, the refusal step, and the read-only states (confirmed, rejected, voided) a notification opens.
// The amount is the main card with its state; the breakdown, the facts and the receipt follow; «Confirmar pago» is the one solid
// button, «Rechazar» ends the payment so it is a Destructivo link; the refusal's «Confirmar rechazo» is a Destructivo outline.
const A = require('./60-admin-0-piezas.cjs');

const { X, K, N, P, S, C, RADIO, h, tx, icon, PAGO, monto, desglose, datos, comprobante, pie, revisar, alFinalPago, pendiente, papel, centro, aviso } = A;
const board = X.board('Administradora · revisar pago');

// --- pending -----------------------------------------------------------------------------------------------------------------------
// Sofía Guzmán's next plan with an invoice: from the top, the amount, the breakdown, the facts and the receipt as they open.
const arriba = revisar(pendiente(PAGO.sofia));
// Scrolled to its end: the receipt, the invoice note above «Confirmar pago», «Rechazar».
const alFinal = alFinalPago(pendiente(PAGO.sofia));
// A first plan that starts later and is not a next plan: «Empieza · lun 30 nov». Fabiola's plan starts today on E-P05; this board
// alone has her choose Monday.
const empieza = revisar(pendiente({ ...PAGO.fabiola, start: ['Empieza', 'lun 30 nov'] }));
// Mariana Peña's next plan, scrolled to its end, with the receipt in each of its other states: «Confirmar pago» is off until the
// photo shows, and «Ampliar» is gone. Without a receipt (this board alone has Mariana's still unsent); while it loads; when it fails.
const sinComprobante = alFinalPago(pendiente(PAGO.mariana, { receipt: 'none' }));
const cargando = alFinalPago(pendiente(PAGO.mariana, { receipt: 'loading' }));
const errorComprobante = alFinalPago(pendiente(PAGO.mariana, { receipt: 'error' }));
// The decision failed: NoticeRow at the head of the footer, the actions still there.
const errorDecision = alFinalPago(pendiente(PAGO.mariana, { failure: 'No pudimos registrar la decisión. Inténtalo de nuevo.' }));

// The receipt enlarged (FullScreenImage «dark»): the photo whole on rosa profundo, the × to close it; no header.
const cerrar = h('a', { style: `position:absolute;top:56px;right:12px;width:44px;height:44px;display:inline-flex;align-items:center;justify-content:center;color:${C.blanco}`, href: N.revisar, 'aria-label': 'Cerrar' }, icon('x', 24));
const ampliado = X.screen({ deco: 'none', bg: `background-color:${C.r600};`, gap: 0, over: cerrar,
  body: [h('div', { style: 'flex:1;display:flex;align-items:center;justify-content:center', role: 'img', 'aria-label': 'Comprobante ampliado' }, papel(560, 270).replace('height:560px', 'height:560px;width:100%'))] }).replace('data-c="pantalla"', 'data-c="pantalla" data-sin-encabezado="1"');

// --- Rechazar --------------------------------------------------------------------------------------------------------------------------
// Who and what in one row, the reason she will read, the line on what she can do, the warning, then the two actions.
const quien = (p) => P.rows([{ initials: p.ini, title: p.name, sub: p.plan, amount: p.amount, chev: false }]);
const rechazo = (value) => revisar([quien(PAGO.fabiola),
  P.card([S.field({ label: 'Motivo del rechazo', value, area: true, focus: !!value, hint: 'Ej.: El monto no coincide con la transferencia recibida.' }), tx('secundario', 'La clienta verá este mensaje para corregir y volver a enviar.')], 'padding:14px;display:flex;flex-direction:column;gap:10px'),
  aviso('El plan no se activa hasta que envíe un comprobante válido.').replace('role="alert"', 'role="note"'),
  h('div', { style: 'display:flex;flex-direction:column;gap:8px;margin-top:2px', 'data-c': 'pie-de-accion' }, P.btn('Confirmar rechazo', value ? { kind: 'danger', href: 'E-D01c.dc.html' } : { kind: 'off' }), P.link('Volver', { href: N.revisar }))]);
// Fabiola Torrez's transfer is short of the plan's price; and the same step as it opens, nothing written yet.
const rechazar = rechazo('La transferencia es de Bs 600 y el plan cuesta Bs 697. Envía el comprobante del monto completo.');
const motivoVacio = rechazo();

// --- read-only -------------------------------------------------------------------------------------------------------------------------
// From a notification: no footer. Valeria Quiroga's plan confirmed this morning (it started today, so no «Empieza»); Natalia Cruz's
// first plan rejected last night (her file says «Sin plan activo», E-C10); Carla Mendoza's Paquete de 4 clases voided on the web.
const leer = (p) => revisar([monto(p), desglose(p), datos(p), comprobante()], 'Notificaciones');
const confirmado = leer(PAGO.valeria);
const rechazadoLectura = leer(PAGO.natalia);
const anulado = leer(PAGO.carla);

module.exports = [
  board('E-D04.dc.html', 'D04 · Revisar pago · con descuento y factura', arriba),
  board('E-D04a.dc.html', 'D04a · Revisar pago · al final, aviso de la factura sobre el botón', alFinal, ['EP-C-12']),
  board('E-D04b.dc.html', 'D04b · Revisar pago · empieza más adelante, sin ser plan siguiente (dato de este tablero: Fabiola empieza el lun 30 nov)', empieza, ['EP-C-11']),
  board('E-D04c.dc.html', 'D04c · Revisar pago · todavía sin comprobante (dato de este tablero: Mariana no lo envió)', sinComprobante, ['EP-C-13']),
  board('E-D04d.dc.html', 'D04d · Revisar pago · cargando el comprobante', cargando, ['EP-C-14']),
  board('E-D04e.dc.html', 'D04e · Revisar pago · no se pudo mostrar el comprobante', errorComprobante, ['EP-C-15']),
  board('E-D04f.dc.html', 'D04f · Revisar pago · no se pudo registrar la decisión', errorDecision, ['EP-C-16']),
  board('E-D04g.dc.html', 'D04g · Revisar pago · comprobante ampliado', ampliado, ['EP-C-18']),
  board('E-D05.dc.html', 'D05 · Revisar pago · rechazar', rechazar),
  board('E-D05a.dc.html', 'D05a · Revisar pago · rechazar, sin motivo todavía', motivoVacio, ['EP-C-17']),
  board('E-D06.dc.html', 'D06 · Revisar pago · confirmado (solo lectura)', confirmado),
  board('E-D06a.dc.html', 'D06a · Revisar pago · rechazado (solo lectura)', rechazadoLectura, ['EP-C-9']),
  board('E-D06b.dc.html', 'D06b · Revisar pago · anulado (solo lectura)', anulado, ['EP-C-10']),
];
