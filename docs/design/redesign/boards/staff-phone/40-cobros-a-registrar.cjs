// «Elige un plan» and «Registrar pago» in its other states (select-plan-screen.tsx, confirm-cash-payment-screen.tsx and its
// payment-* parts, invoice-switch.tsx, front-desk-receipt-card.tsx). Both are tasks: back control, no tab bar. A form taller than the
// screen is drawn scrolled to its end, the header fixed, so the reminder and the button close the content (rule 27).
const Z = require('./40-cobros-0-piezas.cjs');

const { X, N, P, C, h, tx, icon, cobro, VA, FT, PR, VM, comoPaga, empieza, factura, sucursal, EFECTIVO, VENTA, qrCard, recibo, pie, registrar, alFinal } = Z;
const board = X.board('Cobros · registrar pago');

// --- Elige un plan ---------------------------------------------------------------------------------------------------------------------
// ClientBanner «Registrando pago para», then «Planes disponibles» as the rows of one white card: the name and its terms, the list
// price struck over the price, the chevron. The quotes are hers; every plan but «Clase suelta» carries the 15 % founder price.
const banner = P.card([P.avatar('VA'), tx('compacto', `Registrando pago para ${P.b('Valentina Arce')}`, 'flex:1;min-width:0', { raw: true })], 'display:flex;align-items:center;gap:10px;padding:8px 12px', { 'data-c': 'para-quien' });
const plan = (name, terms, price, list) => h('a', { style: `display:flex;align-items:center;gap:10px;padding:8px 12px 8px 14px;min-height:64px;box-sizing:border-box;text-decoration:none;color:${C.r600}`, href: N.pago, 'data-c': 'fila' },
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px', tx('titulo-fila', name), tx('secundario', terms)),
  h('span', 'display:flex;flex-direction:column;align-items:flex-end;gap:1px', list && tx('secundario', list, 'text-decoration:line-through;white-space:nowrap'), tx('cifra', price, 'white-space:nowrap')), icon('chev', 16));
const PLANES = [['Clase suelta', '1 clase · válido por 30 días', 'Bs 85'], ['Paquete de 4 clases', '4 clases · válido por 30 días', 'Bs 289', 'Bs 340'], ['Paquete de 8 clases', '8 clases · válido por 30 días', 'Bs 476', 'Bs 560'],
  ['Paquete de 12 clases', '12 clases · válido por 30 días', 'Bs 697', 'Bs 820'], ['Bimestral 16 clases', '16 clases · válido por 60 días · hasta 3 por semana', 'Bs 952', 'Bs 1.120'], ['Trimestral 36 clases', '36 clases · válido por 90 días · hasta 4 por semana', 'Bs 1.862', 'Bs 2.190']];
const lista = P.card([tx('etiqueta', 'Planes disponibles', 'padding:14px 14px 4px'), ...PLANES.map((p, i) => [i > 0 && X.raya(14), plan(...p)])], 'overflow:hidden;display:flex;flex-direction:column', { 'data-c': 'lista' });
const elige = X.K.tarea({ title: 'Elige un plan', back: 'Valentina Arce', href: N.ficha, gap: 12, body: [banner, lista] });

// --- Efectivo ------------------------------------------------------------------------------------------------------------------------------
// With invoice (Valeria Mendoza bought before, so her data comes prefilled) and two branches: «Sucursal donde recibes el efectivo».
const conFactura = alFinal([cobro(VM), comoPaga(), empieza(), factura({ nit: '6123457', name: 'Valeria Mendoza', prefilled: true }), sucursal(EFECTIVO), pie({})]);
// «Pide factura» on with no earlier sale: the empty fields and the button off with what is missing (InvoiceIncompleteNote).
const sinDatos = alFinal([cobro(VA), comoPaga(), empieza(), factura({}), pie({ off: true, reason: 'Completa el NIT o CI, o cierra la factura' })]);
// A NIT with a character it does not take: the field error under it and the second reason.
const nitMalo = alFinal([cobro(VA), comoPaga(), empieza(), factura({ nit: '6123457/LP', name: 'Valentina Arce', error: 'Usa solo números, letras y guiones.' }), pie({ off: true, reason: 'Revisa el NIT o CI, o cierra la factura' })], { shift: 10 });
// A next plan: Paula Rivas's Paquete de 4 clases ends on lun 7 dic, so the new one may start from mar 8 dic to lun 4 ene.
const RENUEVA = ['el actual vence el lun 7 dic', [['mar', 8, 'dic'], ['mié', 9, 'dic'], ['jue', 10, 'dic'], ['vie', 11, 'dic'], ['sáb', 12, 'dic'], ['dom', 13, 'dic']], 'El nuevo empieza el mar 8 dic; se puede elegir hasta el lun 4 ene.'];
const renovacion = registrar([cobro(PR), comoPaga(), empieza({ renewal: RENUEVA }), factura(), pie({ way: 'renewal', amount: 'Bs 289' })]);
// Fabiola Torrez's QR is in review (E-D02a): cash was refused, so cash is closed with its reason and neither way stays chosen.
const cerrada = registrar([cobro(FT), comoPaga('cash', 'cash'), empieza(), factura(), pie({ amount: 'Bs 697', failure: 'La clienta tiene un pago en revisión.', off: true })]);
// No branch to collect at (none came back for her): the button off with its reason; BranchCard shows only with a choice.
const sinSucursal = registrar([cobro(VA), comoPaga(), empieza(), factura(), pie({ off: true, reason: 'Elige la sucursal de la venta' })]);
// The sale failed: NoticeRow over the reminder, the button available to try again (one design for the eleven refusals).
const rechazo = registrar([cobro(VA), comoPaga(), empieza(), factura(), pie({ failure: 'No pudimos registrar el pago. Inténtalo de nuevo.' })]);

// --- QR -----------------------------------------------------------------------------------------------------------------------------------
// Fabiola Torrez pays her first plan, Paquete de 12 clases, by QR at the desk (E-D02a, two hours ago). At the top: what is collected, QR chosen, the studio
// QR and the receipt; the rest of the form follows below the edge.
const qrArriba = registrar([cobro(FT), comoPaga('qr'), qrCard('Bs 697'), recibo()]);
// qrFin(state, o) — the QR form scrolled to its end, receipt in `state`; `two` adds «Sucursal de la venta».
const qrFin = (st, o = {}) => alFinal([cobro(FT), comoPaga('qr'), qrCard('Bs 697'), recibo(st), empieza(), factura(), o.two && sucursal(VENTA), pie({ way: 'qr', amount: 'Bs 697', off: o.reason !== undefined, reason: o.reason })].filter(Boolean), { shift: o.shift });
const FOTO = 'Primero fotografía el comprobante';
const SUBE = 'Espera a que termine de subir';

module.exports = [
  board(N.planes, 'P01 · Elige un plan', elige),
  board('E-P02a.dc.html', 'P02a · Registrar pago · efectivo cerrado por un pago en revisión', cerrada, ['EP-B-48']),
  board('E-P02b.dc.html', 'P02b · Registrar pago · sin sucursal donde cobrar', sinSucursal, ['EP-B-49']),
  board('E-P02c.dc.html', 'P02c · Registrar pago · aviso de rechazo en el pie (mismo diseño, once textos)', rechazo, ['EP-B-50']),
  board('E-P03.dc.html', 'P03 · Registrar pago · efectivo con factura (dos sucursales, al final)', conFactura),
  board('E-P03a.dc.html', 'P03a · Registrar pago · factura sin datos de una venta anterior', sinDatos, ['EP-B-47']),
  board('E-P03b.dc.html', 'P03b · Registrar pago · NIT o CI con caracteres que no acepta', nitMalo, ['EP-B-47']),
  board('E-P04.dc.html', 'P04 · Registrar pago · renovación', renovacion),
  board(N.qr, 'P05 · Registrar pago · QR sin comprobante (al final)', qrFin('empty', { reason: FOTO })),
  board('E-P05a.dc.html', 'P05a · Registrar pago · QR completo, arriba', qrArriba, ['EP-B-43']),
  board('E-P05b.dc.html', 'P05b · Registrar pago · QR completo, al final con la sucursal de la venta', qrFin('empty', { two: true, reason: FOTO }), ['EP-B-43']),
  board('E-P05c.dc.html', 'P05c · Registrar pago · QR, preparando foto', qrFin('preparing', { reason: SUBE, shift: 59 }), ['EP-B-44']),
  board('E-P05d.dc.html', 'P05d · Registrar pago · QR, subiendo la foto', qrFin('uploading', { reason: SUBE, shift: 59 }), ['EP-B-45']),
  board('E-P05e.dc.html', 'P05e · Registrar pago · QR, comprobante listo para enviar', qrFin('ready'), ['EP-B-46']),
];
