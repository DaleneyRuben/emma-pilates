// The payment in layers and «Tu pago está en revisión», as approved on 2026-12-24 (follow-up 362): the amount on the ground, then
// the QR, the receipt and one solid button that is the next step; and the friend on her whole mat. It may run again.
// Usage: node pago-en-capas.cjs [design folder]
const fs = require('fs');
const path = require('path');
const { back, board, branch, button, CRIMSON, dir, head, I, n, note, open, p, PHONE, RED, svg, TABLET, type, veil, write } = require('./pantallas.cjs');

// ── The payment. `side`: the layers on a panel, at the right.
const PAY = {
  phone: { w: 390, h: 844, top: 62, start: 110, px: 24, amount: 56, qr: 146, first: 24, end: 60, gap: 20, row: 88, last: 14, step: 20, line: 15, leaves: [112, 30, -20], back: 16 },
  p320: { w: 320, h: 760, top: 38, start: 86, px: 20, amount: 46, qr: 138, first: 24, end: 60, gap: 20, row: 88, last: 14, step: 20, line: 15, leaves: [96, 10, -20], back: 16, stacked: true },
  tablet: { w: 834, h: 1194, top: 40, start: 100, px: 157, amount: 76, qr: 256, first: 36, end: 84, gap: 52, row: 110, last: 22, step: 24, line: 18, leaves: [128, 96, -20], back: 32 },
  android: { w: 800, h: 1280, top: 40, start: 100, px: 140, amount: 76, qr: 256, first: 36, end: 84, gap: 52, row: 110, last: 22, step: 24, line: 18, leaves: [128, 96, -20], back: 32 },
  wide: { w: 1194, h: 834, top: 40, start: 92, px: 48, amount: 92, qr: 232, first: 24, end: 60, gap: 0, row: 88, last: 14, step: 22, line: 18, leaves: [128, 96, -20], back: 32, side: 590 },
};
for (const m of Object.values(PAY)) m.k = 1;
PAY.large = { ...PAY.phone, k: 1.3, amount: 61.6, stacked: true };
const ROUND = 'border-radius:44px 44px 0 0';
const title = (m, text, size = m.step) => `<h2 style="margin:0;${type(size * m.k, 600, 1.25, CRIMSON)}">${text}</h2>`;
const thumb = '<span style="width:44px;height:56px;box-sizing:border-box;border-radius:10px;background:#FFFDFA;border:1px solid #C8A09D;padding:8px 7px;flex-shrink:0;display:flex;flex-direction:column;gap:5px" aria-hidden="true"><i style="height:4px;border-radius:2px;background:#C8A09D"></i><i style="height:4px;border-radius:2px;background:#DABDB8;width:70%"></i><i style="height:9px;border-radius:2px;background:#93615D"></i></span>';
const cross = `<a style="width:36px;height:44px;display:flex;align-items:center;justify-content:center;margin-right:-8px;color:#4A4A4A;flex-shrink:0" href="#" aria-label="Quitar comprobante">${svg(I.close, 18)}</a>`;
const pill = (m, text, more = '') => `<a style="display:inline-flex;align-items:center;min-height:36px;padding:0 15px;border-radius:18px;background:#FFFDFA;color:#93615D;text-decoration:none;flex-shrink:0;${more}${type(14 * m.k, 600, 1.2)}" href="#">${text}</a>`;
const receipt = (m, state) => {
  if (!state) return `<a style="display:flex;align-items:center;gap:12px;min-height:${m.row}px;color:#4A4A4A;text-decoration:none" href="C10x-pago-sin-datos-de-factura.dc.html" data-c="campo-de-archivo"><span style="flex:1">${title(m, '2 · Sube tu comprobante')}</span>${svg(I.next, 18)}</a>`;
  const said = { preparing: 'Preparando foto…', sending: 'Subiendo · 60 %<span style="display:block;height:6px;border-radius:3px;background:#FFFDFA;margin-top:8px"><span style="display:block;width:60%;height:6px;border-radius:3px;background:#93615D"></span></span>', ready: `Falta enviarlo${m.stacked ? `<br>${pill(m, 'Cambiar', 'margin-top:7px;')}` : ''}` }[state];
  return `<div style="display:flex;align-items:${m.stacked ? 'flex-start' : 'center'};gap:12px;min-height:${m.row}px;padding:12px 0;box-sizing:border-box" data-c="campo-de-archivo">${thumb}<span style="flex:1;min-width:0;${type(15 * m.k)}">${title(m, 'Tu comprobante', m.step - 1)}${said}</span>${state === 'ready' && !m.stacked ? pill(m, 'Cambiar') : ''}${state === 'preparing' ? '' : cross}</div>`;
};
const invoice = (m, [on, text]) => `<div style="display:flex;align-items:center;gap:12px;min-height:56px" data-c="factura"><span style="width:36px;height:36px;border-radius:18px;background:#EFE1DD;display:flex;align-items:center;justify-content:center;flex-shrink:0">${svg(I.paper, 18)}</span><a style="flex:1;min-width:0;color:#4A4A4A;text-decoration:none;${type(16 * m.k, 500, 1.25)}" href="C10y-pago-cambiar-datos-de-factura.dc.html">Factura${text ? `<span style="display:block;${type(14 * m.k, 400, 1.3)}">${text}</span>` : ''}</a><span style="width:48px;height:28px;border-radius:14px;box-sizing:border-box;display:flex;align-items:center;padding:0 3px;border:1.5px solid #93615D;background:${on ? '#93615D' : '#FFFDFA'};justify-content:flex-${on ? 'end' : 'start'}" role="switch" aria-checked="${on}" aria-label="Factura"><span style="width:20px;height:20px;border-radius:10px;background:${on ? '#FFFDFA' : '#93615D'}"></span></span></div>`;
const code = (size, icon) => `<span style="width:${size}px;height:${size}px;border-radius:12px;display:flex;align-items:center;justify-content:center;color:#4A4A4A" role="img" aria-label="Código QR del estudio">${icon ? svg(I.qr, n(size * 0.98), 1.4) : ''}</span>`;
const STEPS = { save: ['Guardar QR', { icon: 'save' }], choose: ['Elegir comprobante', { icon: 'send' }], send: ['Enviar comprobante', { href: 'C11-pago-en-revision.dc.html' }], sending: ['Enviar comprobante', { spins: true }] };
function pay(m, o) {
  const [text, step] = STEPS[o.step || 'save'];
  const saved = o.saved ? note(m, 'ok', 'QR guardado en tus fotos', 'margin-top:4px;font-weight:600') : o.unsaved ? note(m, 'alert', 'No pudimos guardar el QR. Permite que Emma Pilates Studio agregue fotos en Ajustes.', `margin-top:4px;${RED}`) : '';
  const framed = (inside, more = '') => `<div style="position:relative;padding:14px;background:#FFFDFA;border-radius:24px;${more}" data-c="qr-del-estudio">${inside}</div>`;
  const zoom = `<a style="position:absolute;right:-28px;bottom:-18px;width:44px;height:44px;box-sizing:border-box;border-radius:50%;background:#FFFDFA;border:1px solid #DABDB8;display:flex;align-items:center;justify-content:center;color:#93615D" href="C10a-pago-qr-ampliado.dc.html" aria-label="Ampliar">${svg(I.zoom, 19)}</a>`;
  const qr = o.qr === 'failed'
    ? framed(`<p style="margin:0 0 10px;${type(15 * m.k)}">No pudimos cargar el QR del estudio.</p>${pill(m, 'Reintentar', 'min-height:44px;border:1px solid #93615D;')}`, `width:272px;min-height:${m.qr}px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center`)
    : o.qr === 'loading' ? framed(`<div style="background:#EFE1DD;border-radius:12px">${code(m.qr)}</div>`) : framed(`${code(m.qr, true)}${zoom}`);
  const extra = o.owes ? 'el mismo monto de tu compra' : o.starts || 'empieza hoy';
  const two = m.k > 1 || (o.owes && m.w < 500);
  const plan = `Plan Trimestral 36 clases${two ? `<br>${extra[0].toUpperCase()}${extra.slice(1)}` : ` · ${extra}`}`;
  const deadline = o.owes ? '' : note(m, 'clock', 'Envíalo hasta mañana a las 18:20', 'margin-top:3px;font-weight:600', m.line);
  const words = `<div style="padding:${m.start}px ${m.px}px 0" data-c="monto">${o.owes ? `<div style="margin-bottom:12px">${title(m, 'Regulariza tu pago')}</div>` : ''}${p(m, 'Monto exacto', 15, '', 500, 1.3)}${head(m.amount, 'Bs 1.862')}${p(m, plan, m.line, 'margin-top:6px')}${deadline}${o.rejected ? note(m, 'alert', o.rejected, `margin-top:10px;${RED}`) : ''}</div>`;
  const layer = (color, more, inside, name) => `<div style="${ROUND};background:${color};padding:${more};box-sizing:border-box" data-c="${name}">${inside}</div>`;
  const review = o.waits ? `<div style="${ROUND};background:#EFE1DD;margin-top:${m.gap}px;flex:1;padding:44px ${m.px}px;display:flex;flex-direction:column;align-items:center;gap:14px;text-align:center" data-c="en-revision"><span style="width:56px;height:56px;border-radius:50%;background:#FFFDFA;display:flex;align-items:center;justify-content:center">${svg(I.clock, 27)}</span>${p(m, o.waits, 17, 'text-wrap:balance')}</div>` : '';
  const foot = `${o.owes ? '' : invoice(m, o.invoice || [false, ''])}${o.error ? note(m, 'alert', o.error, `margin:4px 0 6px;${RED}`) : ''}<div style="margin-top:8px">${button(m, text, { ...step, off: Boolean(o.off) })}</div>${o.owes || o.fixed ? '' : `<a style="display:flex;align-items:center;justify-content:center;min-height:44px;margin-top:2px;color:#93615D;text-decoration:none;${o.step === 'sending' ? 'opacity:.4;' : ''}${type(14 * m.k, 600, 1.3)}" href="C08-elige-tu-plan.dc.html">Elegir otro plan</a>`}`;
  const layers = review || `<div style="margin-top:${m.gap}px">${layer('#EFE1DD', `${m.first}px ${m.px}px ${m.end}px`, `${title(m, '1 · Paga con el QR del estudio')}${saved}<div style="display:flex;justify-content:center;margin-top:13px">${qr}</div>`, 'paso-1')}</div><div style="margin-top:-44px">${layer('#DABDB8', `0 ${m.px}px 44px`, receipt(m, o.photo), 'paso-2')}</div><div style="margin-top:-44px;flex:1;${ROUND};background:#FAF7F2 radial-gradient(84% 60% at 0 100%,rgba(216,201,187,.7),rgba(216,201,187,0) 70%);padding:${o.owes ? 26 : m.last}px ${m.px}px 28px" data-c="pie-de-accion">${foot}</div>`;
  const leaving = back(m, o.owes ? 'Inicio' : 'Detalle del plan', o.owes ? m.home : m.plan);
  if (!m.side) return `${branch(m.leaves)}${leaving}<div style="position:relative;min-height:100%;display:flex;flex-direction:column">${words}${layers}</div>`;
  return `${branch(m.leaves)}${leaving}<div style="position:absolute;left:0;top:0;width:${m.side}px;height:100%;display:flex;align-items:center"><div style="padding-left:16px">${words.replace(`${m.start}px`, '0px')}</div></div><div style="position:absolute;left:${m.side}px;right:0;top:${m.start}px;bottom:0;display:flex;flex-direction:column">${layers}</div>`;
}
/** The QR, or her photo, over the whole screen. */
function whole(m, o) {
  const inside = o.photo
    ? `${head(34, 'Tu comprobante', '', 1.1)}${p(m, 'Revisa que se lean el monto, la fecha y el destinatario.', 16, 'margin:8px 0 22px;text-wrap:balance')}<div style="width:236px;height:400px;box-sizing:border-box;margin:0 auto;border-radius:18px;background:#FFFDFA;padding:26px 22px;display:flex;flex-direction:column;gap:12px" role="img" aria-label="Comprobante adjunto">${[[16, 60, '#C8A09D'], [10, 90, '#EFE1DD'], [10, 75, '#EFE1DD'], [34, 80, '#93615D'], [10, 90, '#EFE1DD'], [10, 55, '#EFE1DD'], [10, 85, '#EFE1DD'], [10, 70, '#EFE1DD']].map(([h, w, c]) => `<i style="display:block;height:${h}px;width:${w}%;border-radius:4px;background:${c}"></i>`).join('')}</div>`
    : `${`<h1 style="margin:14px 0 0;${type(26, 600, 1.2, CRIMSON)}">QR del estudio</h1>`}${p(m, 'Monto exacto', 15, 'margin-top:12px', 500, 1.3)}<p style="margin:2px 0 22px;${type(46, 400, 1.04, 'Oranienbaum,serif')};letter-spacing:-.01em">Bs 1.862</p><div style="align-self:center;background:#FFFDFA;border-radius:24px;padding:20px">${code(280, true)}</div>${o.saved ? note(m, 'ok', 'QR guardado en tus fotos.', 'justify-content:center;margin-top:20px') : ''}${o.unsaved ? note(m, 'alert', 'No pudimos guardar el QR. Permite que Emma Pilates Studio agregue fotos en Ajustes.', `margin-top:20px;text-align:left;${RED}`) : ''}`;
  return `${branch(m.leaves)}${back(m, 'Cerrar', o.photo ? 'C10b-pago-con-factura.dc.html' : 'C10-pago.dc.html', 'close')}<div style="position:relative;box-sizing:border-box;height:100%;padding:${m.start}px 24px 34px;display:flex;flex-direction:column;text-align:center">${inside}<div style="margin-top:auto">${o.photo ? button(m, 'Cambiar comprobante', { look: 'plain' }) : button(m, 'Guardar QR', { icon: 'save' })}</div></div>`;
}

// ── «Tu pago está en revisión»: t, ty the title; mat, its margin; d, the circle; b, their foot; y, the layer.
const REVIEW = {
  phone: { w: 390, h: 844, t: 44, ty: 88, mat: 16, d: 244, b: 546, y: 596, leaves: [69, 34, -12], line: 17, pads: [16, 42], tall: 54 },
  p320: { w: 320, h: 568, t: 34, ty: 34, mat: 16, d: 168, b: 366, y: 392, leaves: [47, 12, -8], line: 16, pads: [10, 14], tall: 50 },
  large: { w: 390, h: 844, t: 48, ty: 76, mat: 16, d: 226, b: 552, y: 596, leaves: [62, 34, -12], line: 17, pads: [16, 42], tall: 54, k: 1.3 },
  tablet: { w: 834, h: 1194, t: 78, ty: 120, mat: 83, d: 480, b: 889, y: 924, leaves: [146, 39, -26], line: 20, pads: [24, 42], tall: 60, col: 460 },
  android: { w: 800, h: 1280, t: 78, ty: 120, mat: 80, d: 460, b: 936, y: 1010, leaves: [146, 39, -26], line: 20, pads: [24, 42], tall: 60, col: 460 },
  wide: { w: 1194, h: 834, t: 62, ty: 62, mat: 352, d: 336, b: 556, y: 604, leaves: [146, 39, -26], line: 20, pads: [24, 22], tall: 60, col: 460, row: true },
};
for (const m of Object.values(REVIEW)) m.k ??= 1;
function review(m, o) {
  const scale = (m.w - 2 * m.mat) / 1770;
  const cut = m.row ? ' ' : '<br>';
  const fact = (label, value, ruled) => `<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;min-height:46px;padding:6px 0;box-sizing:border-box;${ruled ? 'border-top:1px solid #C8A09D;' : ''}${type((m.col ? 18 : 16) * m.k, 400, 1.3)}"><span>${label}</span><b style="font-weight:600;text-align:right">${value}</b></div>`;
  const words = `<div style="position:absolute;left:0;right:0;top:${m.ty}px;text-align:center" data-c="resultado">${head(m.t, `Tu pago está${cut}en revisión`)}${p(m, `Suele tomar unos minutos${cut}en horario de atención.`, m.line, `margin-top:${m.w < 360 ? 8 : 12}px`)}</div>`;
  const drawing = `<div aria-hidden="true" data-c="dibujo"><div style="position:absolute;left:${n((m.w - m.d) / 2)}px;top:${m.b - m.d}px;width:${m.d}px;height:${m.d}px;border-radius:50%;background:linear-gradient(200deg,#C8A09D,#DABDB8 60%,#EFE1DD)"></div><img src="ill/friend-whole.png" alt="" style="position:absolute;left:${n(m.mat - 16 * scale)}px;top:${n(m.b - 893 * scale)}px;width:${n(1800 * scale)}px;height:${n(910 * scale)}px;transform:scaleX(-1)"></img></div>`;
  const column = m.col ? `width:${m.col}px;margin:0 auto` : '';
  const layer = `<div style="position:absolute;left:0;right:0;bottom:0;top:${m.y}px;box-sizing:border-box;background:#EFE1DD;border-radius:${m.col ? 40 : 32}px ${m.col ? 40 : 32}px 0 0;padding:${m.pads[0]}px 16px ${m.pads[1]}px;display:flex;flex-direction:column;justify-content:space-between" data-c="datos"><div style="${column}">${fact('Plan', 'Trimestral 36 clases')}${fact('Monto', 'Bs 1.862', true)}</div><div style="${column}">${button(m, 'Listo', { href: m.home, tall: m.tall })}</div></div>`;
  return `${branch(m.leaves)}${words}${drawing}${layer}${o.sheet || ''}`;
}

// ── The boards: [id, size, draws, case, title for a new one, the board that lends its frame].
const ready = { photo: 'ready', saved: true, step: 'send' };
const DATA = [true, 'NIT 78228282 · Tejada'];
const REVIEWING = 'Te avisamos apenas el estudio lo confirme. Hasta entonces no puedes reservar.';
const REJECTED = 'Tu comprobante fue rechazado: no se lee el monto.';
const chosen = (error) => ({ saved: true, step: 'choose', error });
const sheet = (id) => veil(open(PHONE, id).body, id);
const over = (id, o) => [id, 'phone', (m, c) => pay(m, c) + sheet(id), o];
const asks = () => {
  const s = sheet('C11n-pago-en-revision-permiso');
  if (s.includes('novedades de tu plan')) return s;
  return s.replace('<div style="display:flex;flex-direction:column;gap:8px;margin-top:6px">', `<span style="${type(15, 400, 1.45)};text-align:center">Te avisamos antes de cada clase y de novedades de tu plan.</span>$&`);
};
const phone = [
  ['C10-pago', 'phone', pay, {}],
  ['C10a-pago-qr-ampliado', 'phone', whole, {}],
  ['C10a2-pago-qr-ampliado-guardado', 'phone', whole, { saved: true }],
  ['C10a3-pago-qr-ampliado-no-se-guardo', 'phone', whole, { unsaved: true }],
  ['C10b-pago-con-factura', 'phone', pay, { ...ready, invoice: DATA }],
  over('C10c-pago-factura-sin-completar', ready),
  ['C10d-pago-empieza-otro-dia', 'phone', pay, { starts: 'empieza el lun 30 nov' }],
  ['C10e-pago-errores', 'phone', pay, { unsaved: true }],
  ['C10e2-pago-fallo-la-subida', 'phone', pay, chosen('No pudimos subir el comprobante. Inténtalo de nuevo.')],
  ['C10e3-pago-tipo-de-archivo', 'phone', pay, chosen('Elige una imagen JPEG, PNG o WebP.')],
  ['C10e4-pago-imagen-ilegible', 'phone', pay, chosen('No pudimos leer esa imagen. Prueba con otra captura.')],
  ['C10e5-pago-fallo-el-envio', 'phone', pay, { ...ready, invoice: DATA, error: 'No pudimos enviar el comprobante. Inténtalo de nuevo.' }],
  ['C10e6-pago-no-se-guardaron-los-datos', 'phone', pay, { ...ready, invoice: DATA, error: 'No pudimos guardar tus datos. Inténtalo de nuevo.' }],
  ['C10q-pago-qr-cargando', 'phone', pay, { qr: 'loading', off: true }],
  ['C10q2-pago-qr-error', 'phone', pay, { qr: 'failed', off: true }],
  ['C10q3-pago-qr-guardado', 'phone', pay, { saved: true, step: 'choose' }],
  ['C10r-regulariza-tu-pago', 'phone', pay, { ...ready, owes: true }],
  ['C10u-pago-subiendo-comprobante', 'phone', pay, { ...ready, photo: 'sending', off: true }],
  ['C10u2-pago-preparando-foto', 'phone', pay, { ...ready, photo: 'preparing', off: true }],
  ['C10v-pago-comprobante-ampliado', 'phone', whole, { photo: true }],
  ['C10w-pago-sin-factura-esta-vez', 'phone', pay, { ...ready, invoice: [false, 'Sin factura en este pago'] }],
  ['C10w2-pago-factura-apagada-con-datos', 'phone', pay, { ...ready, invoice: [false, DATA[1]] }],
  ['C10x-pago-sin-datos-de-factura', 'phone', pay, ready],
  over('C10y-pago-cambiar-datos-de-factura', { ...ready, invoice: DATA }),
  over('C10z-pago-agregar-datos-de-factura', ready),
  over('C10z2-pago-datos-de-factura-nit-no-valido', ready),
  ['C11-pago-en-revision', 'phone', review, {}],
  ['C11n-pago-en-revision-permiso', 'phone', (m) => review(m, { sheet: asks() }), {}],
  ['C10h-pago-enviando', 'phone', pay, { ...ready, invoice: DATA, step: 'sending' }, 'C10h · Pago · enviando'],
  ['C10h2-pago-otro-comprobante', 'phone', pay, { fixed: true, starts: 'empieza el lun 30 nov' }, 'C10h2 · Pago · otro comprobante tras un rechazo'],
  ['C10r2-regulariza-tu-pago-al-entrar', 'phone', pay, { owes: true }, 'C10r2 · Regulariza tu pago · al entrar'],
  ['C10r3-regulariza-tu-pago-rechazado', 'phone', pay, { owes: true, rejected: REJECTED }, 'C10r3 · Regulariza tu pago · comprobante rechazado'],
  ['C10r4-regulariza-tu-pago-en-revision', 'phone', pay, { owes: true, waits: REVIEWING }, 'C10r4 · Regulariza tu pago · en revisión'],
  ['C10r5-regulariza-tu-pago-320', 'p320', pay, { ...ready, owes: true, rejected: REJECTED }, 'C10r5 · Regulariza tu pago · teléfono de 320'],
  ['C10r6-regulariza-tu-pago-letra-grande', 'large', pay, { ...ready, owes: true, rejected: REJECTED }, 'C10r6 · Regulariza tu pago · letra grande'],
  ['C10s-pago-320', 'p320', pay, {}, 'C10s · Pago · teléfono de 320'],
  ['C10s2-pago-320-con-comprobante', 'p320', pay, ready, 'C10s2 · Pago · teléfono de 320, con el comprobante'],
  ['C10s3-pago-letra-grande', 'large', pay, {}, 'C10s3 · Pago · letra grande'],
  ['C10s4-pago-letra-grande-con-comprobante', 'large', pay, { ...ready, invoice: DATA }, 'C10s4 · Pago · letra grande, con el comprobante'],
  ['C11p-pago-en-revision-320', 'p320', review, {}, 'C11p · Tu pago está en revisión · teléfono de 320', 'C11-pago-en-revision'],
  ['C11p2-pago-en-revision-letra-grande', 'large', review, {}, 'C11p2 · Tu pago está en revisión · letra grande', 'C11-pago-en-revision'],
];
const [T10, T11] = ['10T Pago (Tablet)', '11T Estado del Pago (Tablet)'];
const SHAPES = [['', 'tablet', ''], ['-horizontal', 'wide', ', horizontal'], ['-android', 'android', ', tableta Android']];
const three = (id, own, from, name, draws, o) => SHAPES.map(([end, size, said]) => (own && !end ? [own, size, draws, o] : [id + end, size, draws, o, `${name}${said}`, from]));
const tablet = [
  ...three('10T-pago', T10, T10, '10T · Pago', pay, {}),
  ...three('10Tb-pago-con-comprobante', null, T10, '10Tb · Pago · con el comprobante', pay, { ...ready, invoice: DATA }),
  ...three('10Tr-regulariza-tu-pago', null, T10, '10Tr · Regulariza tu pago', pay, { ...ready, owes: true }),
  ...three('11T-pago-en-revision', T11, T11, '11T · Tu pago está en revisión', review, {}),
];

// Boards taller than their screen, which scrolls: whole.
const TALL = { C10e: 846, C10e2: 871, C10e3: 850, C10e4: 871, C10e5: 871, C10e6: 871, C10r5: 803, C10r6: 916, C10s2: 808, C10s3: 861, C10s4: 928 };

const PLACES = {
  [PHONE]: { home: 'C02-inicio-con-plan.dc.html', plan: 'C09-detalle-del-plan.dc.html' },
  [TABLET]: { home: '02T Inicio (Tablet).dc.html', plan: '09T Detalle del Plan (Tablet).dc.html' },
};
const LINKS = { 'C10a-pago-qr-ampliado': '#', 'C10x-pago-sin-datos-de-factura': '10Tb-pago-con-comprobante.dc.html', 'C10y-pago-cambiar-datos-de-factura': '#', 'C11-pago-en-revision': `${T11}.dc.html`, 'C08-elige-tu-plan': '08T Elegir Plan (Tablet).dc.html' };
const out = [[PHONE, phone], [TABLET, tablet]].map(([d, boards]) => [d, boards.map(([id, size, draws, o, name, from = name && 'C10-pago']) => {
  const m = { ...(id.startsWith('C11') || id.startsWith('11T') ? REVIEW : PAY)[size], ...PLACES[d] };
  let body = draws(m, o);
  if (d === TABLET) for (const [a, b] of Object.entries(LINKS)) body = body.split(`href="${a}.dc.html"`).join(`href="${b}"`);
  return board(d, { id, from, title: name, w: m.w, h: TALL[id.split('-')[0]] || m.h, ground: true, body });
})]);
const app = path.join(__dirname, '../../../../packages/mobile-core/assets/ill/friend-whole.png');
for (const d of [PHONE, TABLET]) fs.copyFileSync(app, path.join(dir, d, 'ill/friend-whole.png'));
write(out, 'n-pago-en-capas', 'Pago y Tu pago está en revisión · tableros nuevos');
