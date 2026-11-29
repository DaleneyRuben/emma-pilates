// Shared pieces of «Pago por transferencia» (apps/client-mobile/src/payments: payment-screen.tsx, transfer-qr-card.tsx,
// qr-save-outcome.tsx, receipt-row.tsx, invoice-row.tsx, invoice-data-sheet.tsx; packages/mobile-core/src/ui/full-screen-image.tsx,
// receipt-uploading-row.tsx). It exports no boards: the 31-pago-* modules compose their states from `pago`.
// A task opened on top of «Detalle del plan»: back control, no tab bar. The amount to transfer is the main card; the studio's QR
// sits in a white card as a neutral block with the QR icon (never a code that could be scanned); the receipt and the invoice
// are two rows of one white card; «Enviar comprobante» is the one solid button, at the end of the form (rule 27).
// Audit rows 28 and 29: the old «¿Necesitas factura?» section is gone; the code has one «Factura» row with a switch.
const K = require('./30-planes-0-piezas.cjs');
const { P, S, L, C, RADIO, h, tx, icon, any, tarea, alerta, pie, centro, screen } = K;

const disco = (ic) => h('span', `width:36px;height:36px;border-radius:18px;background:${C.r100};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0`, any(ic, 18));
// --- the amount: the screen's main card -----------------------------------------------------------------------------------
const monto = (o = {}) => h('div', { style: `${P.HERO}padding:18px 20px 16px;display:flex;flex-direction:column;gap:6px`, 'data-c': 'tarjeta-principal' },
  P.fig('plank_w.png', { bottom: 10, w: 128, right: -8 }),
  tx('etiqueta', 'Monto exacto a transferir', 'position:relative'), tx('cifra-grande', 'Bs 1.862', 'position:relative'),
  tx('compacto', `Plan Trimestral 36 clases · ${o.starts || 'empieza hoy'}`, 'position:relative;max-width:214px'));

// --- 1 · the studio's QR ----------------------------------------------------------------------------------------------------
// The QR is a picture the studio uploads: here a neutral block with the icon.
const qr = (size, href) => h(href ? 'a' : 'span', { style: `width:${size}px;height:${size}px;border-radius:${RADIO.celda}px;background:${C.r100};border:1px solid ${C.r200};box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;color:${C.r600}`, href, role: 'img', 'aria-label': 'Código QR del estudio' }, icon('qr', Math.round(size * 0.42)));
// «Ampliar» and «Guardar QR» are quiet text actions in the code: the system's underlined link with its line icon.
const accion = (ic, label, href) => h('a', { style: `display:inline-flex;align-items:center;gap:6px;min-height:44px;color:${C.r600};text-decoration:none`, href: href || '#' }, any(ic, 16), tx('enlace', label));
const QR = 108;
const SCAN = 'Escanéalo con tu app bancaria y transfiere el monto exacto.';
// QrSavedNotice and QrSaveFailure: one line with its icon under the actions (the saved line rides on rosa 50 inside the white
// card and on white over the ground of the enlarged view; no outline, so it is not taken for a field).
const guardado = (ground) => h('div', { style: `display:flex;align-items:center;gap:8px;padding:10px 12px;border-radius:${RADIO.celda}px;background:${ground ? C.blanco : C.r50}`, 'data-c': 'aviso', role: 'status' }, icon('check', 18), tx('compacto-600', 'QR guardado en tus fotos.'));
// QrSaveFailure is plain: the sentence centred on its own white strip, in no error colour.
const noGuardado = () => h('div', { style: `padding:8px 12px;border-radius:${RADIO.celda}px;background:${C.blanco};text-align:center`, 'aria-live': 'polite' }, tx('secundario', 'No pudimos guardar el QR. Permite que Emma Pilates agregue fotos en Ajustes.'));
// qrCard({ state: 'ok' | 'loading' | 'error', notice }) — the QR on the left, what to do with it on the right. When the QR cannot
// load, QueryFailure takes its place: the alert icon on a disc, the sentence and a solid «Reintentar» (the screen's own button is off then).
const qrCard = (o = {}) => { const st = o.state || 'ok';
  if (st === 'error') return P.card([h('div', { style: 'display:flex;align-items:center;gap:12px', role: 'alert' }, h('span', `width:48px;height:48px;border-radius:24px;background:${C.r50};border:1px solid ${C.r200};box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0`, icon('alert', 24)), tx('cuerpo', 'No pudimos cargar el QR del estudio.', 'flex:1;min-width:0')),
    P.btn('Reintentar', { small: true }), tx('cuerpo', SCAN, 'text-align:center')], 'padding:14px;display:flex;flex-direction:column;gap:10px', { 'data-c': 'qr-del-estudio' });
  return P.card([h('div', 'display:flex;align-items:center;gap:14px', st === 'ok' ? qr(QR, L.qr) : S.bone(QR, QR, RADIO.celda),
    h('div', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:4px', tx('compacto', SCAN), st === 'ok' && h('span', 'display:flex;flex-wrap:wrap;gap:0 14px', accion('expand', 'Ampliar', L.qr), accion('download', 'Guardar QR')))), o.notice], 'padding:14px;display:flex;flex-direction:column;gap:10px', { 'data-c': 'qr-del-estudio' }); };

// --- 2 · the receipt and the invoice ----------------------------------------------------------------------------------------
// The receipt and the invoice are two rows of one white card with a hairline between them (payment-screen.tsx).
const CAJA = `display:flex;align-items:center;gap:12px;min-height:64px;padding:8px 14px;box-sizing:border-box;color:${C.r600};text-decoration:none`;
// The picked photo: a neutral photo placeholder (never a fake receipt); on the ready row it opens the receipt big.
const foto = (href) => h(href ? 'a' : 'span', { style: `width:44px;height:48px;border-radius:8px;background:${C.r100};border:1px solid ${C.r200};box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;color:${C.r600}`, href, role: 'img', 'aria-label': href ? 'Ver comprobante en grande' : 'Comprobante adjunto' }, icon('camera', 20));
// receipt(state): 'empty' | 'preparing' | 'uploading' | 'ready' (ReceiptRow). Only the ready row carries controls of its own.
const comprobante = (st = 'empty') => st === 'empty'
  ? h('a', { style: CAJA, href: L.listo, 'aria-label': 'Sube tu comprobante de transferencia', 'data-c': 'campo-de-archivo' }, disco('upload'), h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:1px', tx('titulo-fila', 'Elegir comprobante'), tx('secundario', 'JPG o PNG · hasta 5 MB')), icon('chev', 16))
  : st === 'preparing' ? h('div', { style: CAJA, 'data-c': 'campo-de-archivo', 'aria-busy': 'true' }, disco('upload'), tx('titulo-fila', 'Preparando foto…', 'flex:1;min-width:0'))
    : st === 'uploading' ? h('div', { style: CAJA, 'data-c': 'campo-de-archivo', 'aria-busy': 'true' }, foto(), h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:8px', tx('titulo-fila', 'Subiendo comprobante'),
      h('span', { style: `display:block;height:6px;border-radius:3px;background:${C.r100}`, role: 'progressbar', 'aria-label': 'Avance de la subida', 'aria-valuenow': '60' }, h('span', `display:block;width:60%;height:100%;border-radius:3px;background:${C.r600}`))), tx('titulo-fila', '60 %'))
      : h('div', { style: `${CAJA};padding-right:4px;gap:8px`, 'data-c': 'campo-de-archivo' }, foto(L.comprobante), tx('compacto-600', 'Comprobante listo', 'flex:1;min-width:0'),
        h('a', { style: `display:inline-flex;align-items:center;min-height:44px;padding:0 12px;box-sizing:border-box;border-radius:999px;border:1px solid ${C.r400};color:${C.r600};text-decoration:none;flex-shrink:0`, href: '#', 'data-c': 'boton' }, tx('boton-chico', 'Cambiar')),
        h('a', { style: `width:44px;height:44px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;color:${C.r600}`, href: L.pago, 'aria-label': 'Quitar comprobante' }, icon('x', 16)));
// A switch: on = rosa profundo with the knob on the right; off = outline with the knob on the left (position, never colour alone).
const interruptor = (on, label) => h('a', { style: 'display:inline-flex;align-items:center;justify-content:flex-end;width:52px;min-height:44px;flex-shrink:0', href: '#', role: 'switch', 'aria-checked': on ? 'true' : 'false', 'aria-label': label },
  h('span', { style: `width:48px;height:28px;border-radius:14px;box-sizing:border-box;display:flex;align-items:center;padding:0 3px;${on ? `background:${C.r600};border:1.5px solid ${C.r600};justify-content:flex-end` : `background:${C.blanco};border:1.5px solid ${C.r500};justify-content:flex-start`}`, 'data-sel': on ? '1' : undefined },
    h('span', `width:20px;height:20px;border-radius:10px;background:${on ? C.blanco : C.r600}`)));
// InvoiceRow: «Factura», her data or «Sin factura en este pago» under it, and the switch for this payment only.
const DATA = 'NIT 78228282 · Tejada';
const factura = (o = {}) => h('div', { style: 'display:flex;align-items:center;gap:10px;padding:8px 12px 8px 14px', 'data-c': 'factura' }, [h('a', { style: `flex:1;min-width:0;display:flex;align-items:center;gap:12px;min-height:44px;color:${C.r600};text-decoration:none`, href: L.datos, 'aria-label': 'Cambiar datos de facturación' }, disco('doc'),
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:1px', tx('titulo-fila', 'Factura'), o.line && tx('secundario', o.line))), interruptor(o.on, 'Factura')]);
const paso2 = (st, inv) => P.card([comprobante(st), h('div', `height:1px;background:${C.r100};margin:0 14px`), factura(inv)], 'overflow:hidden', { 'data-c': 'comprobante-y-factura' });

// --- the screen -------------------------------------------------------------------------------------------------------------
const NOTE = 'El estudio revisa tu pago y te avisa por la app';
// The foot follows the receipt: without one the button is off and says why; with one it carries the studio's line above it.
const enviar = (st, o = {}) => st === 'ready' ? pie({ note: NOTE, label: 'Enviar comprobante', href: L.revision, busy: o.busy })
  : pie({ label: 'Enviar comprobante', off: st === 'empty' ? 'Adjunta tu comprobante para continuar' : 'Espera a que termine de subir' });
const pantalla = (body, o = {}) => tarea({ title: 'Pago por transferencia', back: 'Detalle del plan', href: L.detalle, gap: o.gap ?? 8, over: o.over, body });
// pago({ starts, qr, notice, receipt, invoice, error, over }) — `invoice` is the «Factura» row ({ on, line }); null while her data loads.
const pago = (o = {}) => { const st = o.receipt || 'empty';
  return pantalla([monto(o), P.sec('1 · Paga con el QR del estudio'), qrCard({ state: o.qr, notice: o.notice }), P.sec('2 · Sube tu comprobante'), paso2(st, o.invoice || {}), o.error && alerta(o.error), enviar(st, o)], o); };

// --- the full-screen views (FullScreenImage, light tone): its own title and «Cerrar», no back control. The ground is plain, so
// «Cerrar» in the top-right corner keeps its contrast (rule 8) ---
const visor = (o) => screen({ deco: 'none', bg: `background-color:${C.r50};`, gap: 14, body: [h('div', { style: 'display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:44px;margin-top:7px', 'data-c': 'encabezado' },
  tx('titulo-pagina', o.title, '', { tag: 'h1', attrs: { style: `${require('../../kit/base.cjs').T['titulo-pagina']}margin:0` } }),
  P.smallBtn('Cerrar', 'x', o.back).replace('align-self:flex-start', 'flex-shrink:0')),
  o.banner, P.card(o.media, 'padding:16px;display:flex;align-items:center;justify-content:center', { 'data-c': 'imagen' }), tx('cuerpo', o.note, 'text-align:center'), h('div', 'display:flex;flex-direction:column;gap:8px;margin-top:auto', o.foot)] });

module.exports = [];
Object.assign(module.exports, { K, QR, disco, monto, qr, accion, guardado, noGuardado, qrCard, comprobante, foto, interruptor, factura, DATA, enviar, pantalla, pago, visor, centro, P, S, L, C, RADIO, h, tx, icon, any });
