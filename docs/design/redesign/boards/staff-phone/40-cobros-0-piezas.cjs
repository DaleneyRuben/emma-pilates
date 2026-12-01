// Shared pieces of the staff's payment boards on a phone (40-cobros-*.cjs): «Elige un plan», «Registrar pago» in cash and by QR,
// and the two endings. It exports no boards. Conventions are those of the approved «Registrar pago · efectivo» (E-P02,
// 05-referencia-b-clientas.cjs): what is collected as the main card, «Cómo paga» as two large options, «Empieza» as a strip of days,
// «Pide factura» as a switch, the reminder and the one solid button ending the content (rule 27; the code keeps them in a footer).
// Copy follows apps/staff-mobile/src/assistant (select-plan-screen.tsx, confirm-cash-payment-screen.tsx, payment-charge-block.tsx,
// payment-method-options.tsx, payment-start-days.tsx, invoice-switch.tsx, front-desk-receipt-card.tsx, payment-done.tsx),
// ui/branch-chips.tsx and mobile-core's InvoiceDataFields, StartDateStrip, ReceiptUploadingRow, PrimaryButton and NoticeRow.
// Sample, Friday 27 November 2026 at 09:41. Every plan but «Clase suelta» carries the 15 % founder price of E-P02 (booking ADR-0008):
// Clase suelta Bs 85, Paquete de 4 clases Bs 289 (Bs 340), Paquete de 8 clases Bs 476 (Bs 560), Paquete de 12 clases Bs 697 (Bs 820),
// Trimestral 36 clases Bs 1.862 (Bs 2.190). Achumani's three cash sales of today make the Bs 850 of E-S05: Lorena Gutiérrez's first
// Paquete de 8 clases (Bs 476, E-P06), Paula Rivas's next Paquete de 4 clases (Bs 289, E-P04 → E-P06a) and a Clase suelta (Bs 85).
// Valentina Arce (pending, E-C12*) has no plan yet: E-P02 is her sale still open at 09:41. Valeria Quiroga's Paquete de 12 clases of
// this morning was a QR the administrator already confirmed. The three QR payments of E-D02a (Bs 3.035): Mariana Peña's next Paquete
// de 8 clases (Bs 476), Sofía Guzmán's next Trimestral 36 clases (Bs 1.862, E-P07a) and Fabiola Torrez's first Paquete de 12 clases
// (Bs 697), sent from the desk two hours ago (E-P05 → E-P07); Fabiola has no booking today, and her pending payment closes cash on
// E-P02a. Mariana and Sofía have classes today, so theirs are next plans. The assistant of E-P02 works at Achumani only (no branch card); the one with two
// branches holds Achumani and Norte (as in 25-hoy-y-caja-*.cjs).
const X = require('./05-referencia-0-piezas.cjs');
const I = require('./15-instructora-0-piezas.cjs');

const { F, P, S, C, RADIO, h, tx, icon, screen } = X;
const BG = X.K.BG;
const N = { planes: 'E-P01.dc.html', pago: F.pago, qr: 'E-P05.dc.html', hecho: 'E-P06.dc.html', enviado: 'E-P07.dc.html', ficha: F.ficha, buscar: F.buscar };

// --- the main card (PaymentChargeBlock) ---------------------------------------------------------------------------------------------
// cobro({ ini, name, plan, amount, classes, list, discount }) — as E-P02: her initials, the plan, «A cobrar» large, the list price
// and the discount on the right (the discount line only when there is one).
const cobro = (o) => X.main([h('div', 'display:flex;align-items:center;gap:10px', X.ini(o.ini, 32), tx('compacto-600', `${o.name} · ${o.plan}`, 'flex:1;min-width:0')),
  h('div', 'display:flex;align-items:flex-end;justify-content:space-between;gap:12px;margin-top:10px', h('div', 'display:flex;flex-direction:column;gap:4px', tx('etiqueta', 'A cobrar'), tx('cifra-grande', o.amount)),
    h('div', 'display:flex;flex-direction:column;gap:2px;text-align:right;padding-bottom:2px', tx('compacto', `${o.classes} · ${o.list || o.amount}`), o.discount && tx('compacto', `Descuento · −${o.discount}`)))], { pad: '16px 20px 18px' });
const VA = { ini: 'VA', name: 'Valentina Arce', plan: 'Paquete de 8 clases', amount: 'Bs 476', classes: '8 clases', list: 'Bs 560', discount: 'Bs 84' };
const FT = { ini: 'FT', name: 'Fabiola Torrez', plan: 'Paquete de 12 clases', amount: 'Bs 697', classes: '12 clases', list: 'Bs 820', discount: 'Bs 123' };
const PR = { ini: 'PR', name: 'Paula Rivas', plan: 'Paquete de 4 clases', amount: 'Bs 289', classes: '4 clases', list: 'Bs 340', discount: 'Bs 51' };
const VM = { ...VA, ini: 'VM', name: 'Valeria Mendoza' };

// --- Cómo paga (PaymentMethodOptions) -----------------------------------------------------------------------------------------------
// The chosen way in rosa profundo with the tick; a way closed by a pending payment is never drawn as chosen and says why: the 50
// ground with the dashed 400 outline of an unavailable control (the kit's «off» button).
const opcion = (label, next, st) => h(st === 'off' ? 'span' : 'a', { style: `display:flex;flex-direction:column;justify-content:center;gap:2px;min-height:64px;padding:8px 8px 8px 10px;box-sizing:border-box;border-radius:${RADIO.boton}px;text-decoration:none;color:${C.r600};${st === 'on' ? `background:${C.r600};color:${C.blanco};border:1.5px solid ${C.r600};` : st === 'off' ? `background:${C.r50};border:1.5px dashed ${C.r400};` : `background:${C.blanco};border:1.5px solid ${C.r400};`}`, href: st === 'off' ? undefined : '#', role: 'radio', 'aria-checked': st === 'on' ? 'true' : 'false', 'aria-disabled': st === 'off' ? 'true' : undefined, 'data-sel': st === 'on' ? '1' : undefined },
  h('span', 'display:flex;align-items:center;justify-content:space-between;gap:6px', tx('titulo-fila', label), st === 'on' && icon('check', 16)), tx('secundario', next));
const bloque = (label, kids, style = '') => P.card([tx('etiqueta', label), kids], `padding:14px;display:flex;flex-direction:column;gap:10px;${style}`);
// comoPaga(chosen, closed) — chosen: 'cash' | 'qr'; closed: the way a pending payment shut.
const comoPaga = (chosen = 'cash', closed) => { const st = (k) => (k === closed ? 'off' : k === chosen ? 'on' : 'idle'); const why = (k, next) => (k === closed ? 'Hay un pago en revisión' : next);
  return bloque('Cómo paga', h('div', { style: 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px', role: 'radiogroup', 'aria-label': 'Cómo paga' }, opcion('Efectivo', why('cash', 'Entra a la caja de hoy'), st('cash')), opcion('QR', why('qr', 'Subes el comprobante'), st('qr')))); };

// --- Empieza (PaymentStartDays) ---------------------------------------------------------------------------------------------------
const dia = (l, n, m, on) => h('a', { style: `flex:none;width:52px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-height:62px;box-sizing:border-box;border-radius:${RADIO.celda}px;text-decoration:none;${on ? `background:${C.r600};color:${C.blanco};border:1px solid ${C.r600};` : `background:${C.blanco};color:${C.r600};border:1px solid ${C.r300};`}`, href: '#', 'data-sel': on ? '1' : undefined }, tx('pastilla', l), tx('titulo-lista', String(n)), tx('pastilla', m));
const tira = (days) => h('div', { style: 'display:flex;gap:6px;margin-right:-14px;overflow:hidden', 'data-c': 'fecha-de-inicio', 'data-asoma': '1' }, days.map(([l, n, m], i) => dia(l, n, m, i === 0)));
const HOY = [['Hoy', 27, 'nov'], ['sáb', 28, 'nov'], ['dom', 29, 'nov'], ['lun', 30, 'nov'], ['mar', 1, 'dic'], ['mié', 2, 'dic']];
// empieza() — a first plan from today; empieza({ renewal: [aside, days, line] }) — a next plan: the current end beside the title,
// the days after it, and the chosen start with the last day it allows under the strip.
const empieza = (o = {}) => (o.renewal ? P.card([h('div', 'display:flex;align-items:baseline;justify-content:space-between;gap:10px', tx('etiqueta', 'Empieza'), tx('secundario', o.renewal[0], 'text-align:right')), tira(o.renewal[1]), tx('cuerpo', o.renewal[2])], 'padding:14px;display:flex;flex-direction:column;gap:10px;overflow:hidden')
  : bloque('Empieza', tira(HOY), 'overflow:hidden'));

// --- Pide factura (InvoiceSwitch, InvoiceDataFields) --------------------------------------------------------------------------------
// factura() off: «Sin factura si no la pide»; factura({ nit, name, error, prefilled }) on: the two fields, the field error under
// the NIT, and the note of a prefilled sale.
const factura = (o) => P.card([h('div', 'display:flex;align-items:center;gap:10px;min-height:44px', h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:1px', tx('titulo-fila', 'Pide factura'), !o && tx('secundario', 'Sin factura si no la pide')), X.interruptor(!!o, 'Pide factura')),
  o && S.field({ label: 'NIT o CI', value: o.nit, error: o.error }), o && S.field({ label: 'Nombre o razón social', value: o.name }), o && o.prefilled && tx('secundario', 'Datos de su última compra. Confírmalos con la clienta.')],
`padding:${o ? '10px 14px 16px' : '8px 12px 8px 14px'};display:flex;flex-direction:column;gap:${o ? 12 : 0}px`, { 'data-c': 'factura' });

// --- Sucursal (BranchCard: only with a choice to make) ------------------------------------------------------------------------------
const sucursal = (label, on = 0) => bloque(label, P.chips(['Achumani', 'Norte'], on, true));
const EFECTIVO = 'Sucursal donde recibes el efectivo';
const VENTA = 'Sucursal de la venta';

// --- QR (StudioQrCard, FrontDeskReceiptCard) ----------------------------------------------------------------------------------------
// The studio QR in its 140 box (the drawing stands for the studio's real image), the exact amount beside it.
const qrCard = (amount) => P.card([h('span', { style: `width:132px;height:132px;border-radius:${RADIO.celda}px;background:${C.blanco};border:1px solid ${C.r200};box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;color:${C.r600}`, role: 'img', 'aria-label': 'QR del estudio para transferir' }, icon('qr', 96)),
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:4px', tx('secundario', 'Monto exacto a transferir'), tx('cifra-grande', amount), tx('secundario', 'QR del estudio · muéstraselo a la clienta'))], 'display:flex;align-items:center;gap:14px;padding:14px', { 'data-c': 'qr' });
// The receipt (FIX-089: the icon stands alone): «empty» with the two sources, «preparing», «uploading» with its progress, «ready».
const fuente = (label) => h('a', { style: `flex:1;display:flex;align-items:center;justify-content:center;min-height:48px;padding:0 8px;box-sizing:border-box;border-radius:${RADIO.boton}px;background:${C.blanco};border:1.5px solid ${C.r600};color:${C.r600};text-decoration:none;text-align:center`, href: '#', 'data-c': 'boton' }, tx('boton-chico', label));
const foto = () => h('span', { style: `width:44px;height:48px;border-radius:8px;background:${C.r100};border:1px solid ${C.r200};box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;color:${C.r600}`, role: 'img', 'aria-label': 'Foto del comprobante' }, icon('camera', 20));
const recibo = (st = 'empty') => {
  if (st === 'empty') return P.card([h('div', 'display:flex;align-items:flex-start;gap:12px', h('span', 'padding-top:1px;display:inline-flex', icon('camera', 22)), h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px', tx('titulo-fila', 'Comprobante'), tx('secundario', 'Fotografíalo o elígelo de la galería si llegó por WhatsApp'))),
    h('div', 'display:flex;gap:10px', fuente('Fotografiar comprobante'), fuente('Elegir de la galería'))], 'padding:14px;display:flex;flex-direction:column;gap:12px', { 'data-c': 'comprobante' });
  if (st === 'preparing') return P.card([h('span', `width:36px;height:36px;border-radius:18px;background:${C.r50};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0`, icon('upload', 18)), tx('titulo-fila', 'Preparando foto…', 'flex:1;min-width:0')], 'display:flex;align-items:center;gap:12px;min-height:64px;padding:8px 14px', { 'data-c': 'comprobante', 'aria-busy': 'true' });
  if (st === 'uploading') return P.card([foto(), h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:8px', tx('titulo-fila', 'Subiendo comprobante'),
    h('span', { style: `display:block;height:6px;border-radius:3px;background:${C.r100}`, role: 'progressbar', 'aria-label': 'Avance de la subida', 'aria-valuenow': '60' }, h('span', `display:block;width:60%;height:100%;border-radius:3px;background:${C.r600}`))), tx('titulo-fila', '60 %')], 'display:flex;align-items:center;gap:12px;min-height:64px;padding:8px 14px', { 'data-c': 'comprobante', 'aria-busy': 'true' });
  return P.card([h('span', 'display:inline-flex;width:24px;justify-content:center', icon('check', 22)), h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px', tx('titulo-fila', 'Comprobante listo'), tx('secundario', 'Todavía no se envió')), P.link('Cambiar')], 'display:flex;align-items:center;gap:12px;padding:10px 6px 10px 14px', { 'data-c': 'comprobante' });
};

// --- the end of the form (FooterPanel) -------------------------------------------------------------------------------------------
const NOTA = { cash: 'Confirma con el efectivo en mano: el plan se activa al instante.', renewal: 'Confirma con el efectivo en mano: el plan queda programado para esa fecha.', qr: 'Queda pendiente hasta que administración lo apruebe. No entra en la caja.' };
// pie({ way, amount, failure, off, reason }) — NoticeRow for a refusal, the reminder, the button; off, its reason under it.
const pie = (o) => h('div', { style: 'display:flex;flex-direction:column;gap:8px;margin-top:2px', 'data-c': 'pie-de-accion' },
  o.failure && h('div', { role: 'alert' }, I.aviso(o.failure)),
  X.K.centro(NOTA[o.way || 'cash']), P.btn(`Confirmar ${o.amount || 'Bs 476'} ${o.way === 'qr' ? 'por QR' : 'en efectivo'}`, o.off ? { kind: 'off' } : { href: o.way === 'qr' ? N.enviado : N.hecho }), o.off && o.reason && X.K.centro(o.reason));

// --- the task frame ------------------------------------------------------------------------------------------------------------------
const cabeza = () => P.title('Registrar pago', { back: 'Elige un plan', href: N.planes });
// registrar({ body, end }) — the top of the form, as it opens. alFinal({ body }) — the same task scrolled to its end: the header
// stays fixed and the content, anchored to the bottom, passes under it (the code's ScrollView clips under BackBar).
const registrar = (body) => X.K.tarea({ title: 'Registrar pago', back: 'Elige un plan', href: N.planes, gap: 10, body });
const fijo = (head, hh = 160) => h('div', `position:absolute;left:0;right:0;top:0;height:${hh + 4}px;padding:62px 16px 0;box-sizing:border-box;background:linear-gradient(${C.r50} ${hh}px,rgba(254,246,242,0))`, head);
const alFinal = (body, o = {}) => screen({ deco: 'none', bg: `background-color:${C.r50};`, gap: 0, tabs: o.tabs, on: o.on, body: [], over: [h('div', `position:absolute;left:0;right:0;top:0;bottom:${o.tabs ? 132 : 34}px;padding:0 16px ${o.shift || 0}px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:flex-end;gap:${o.gap ?? 10}px`, body.map((b) => h('div', 'flex-shrink:0;display:flex;flex-direction:column', b))), fijo(o.head || cabeza(), o.headH), o.over] });

module.exports = [];
Object.assign(module.exports, { X, N, BG, cobro, VA, FT, PR, VM, opcion, bloque, comoPaga, dia, tira, HOY, empieza, factura, sucursal, EFECTIVO, VENTA, qrCard, recibo, NOTA, pie, cabeza, registrar, fijo, alFinal, F, P, S, C, RADIO, h, tx, icon, screen });
