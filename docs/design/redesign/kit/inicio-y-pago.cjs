// Inicio without a plan and «¡Pago confirmado!», with the direction approved on 2026-12-24: one big drawing on its circle over
// the app's own ground, the words in the middle and one solid button. Redraws the C02b/c/d/f/j/m, 02Tb/m and C11b boards
// and adds the cases without one. The guest's Inicio is «Bienvenida»: the figure close up, inside an arch. The header, the tab bar and the links stay as each board has them. It may run again.
// Usage: node inicio-y-pago.cjs [design folder]   (the drawings come from the apps' own copies, assets/ill/stretch.png, leg.png, welcome.png)
const fs = require('fs');
const path = require('path');

const dir = process.argv[2] || path.join(__dirname, '../../../../design');
const [PHONE, TABLET] = ['client/phone', 'client/tablet'];
const once = (s, re, from) => {
  const all = [...s.matchAll(new RegExp(re.source, 'g'))];
  if (all.length !== 1) throw new Error(`${from} has ${all.length} times ${re}`);
  return all[0];
};

// ── Pieces
const n = (x) => +x.toFixed(2);
const type = (size, weight = 400, line = 1.4, family = "'Fira Sans',sans-serif") => `font-family:${family};font-size:${n(size)}px;font-weight:${weight};line-height:${line}`;
const CRIMSON = "'Crimson Pro',serif";
const TITLE = 'Oranienbaum,serif';
const icon = (d, size) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0;display:block">${d}</svg>`;
const I = {
  next: '<path d="M9 5l7 7-7 7"/>',
  lock: '<rect x="5.500" y="10.500" width="13" height="9.500" rx="2.500"/><path d="M8.500 10.500V8a3.500 3.500 0 0 1 7 0v2.500"/>',
  calendar: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  leaf: '<path d="M5 19c0-8 5-13 14-14 0 9-5 14-14 14zM5 19l8-8"/>',
  pin: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15 12 21 12 21z"/><circle cx="12" cy="10" r="2.3"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8v.1"/>',
  gift: '<path d="M4.500 11h15v8.500h-15zM3.500 7.500h17V11h-17zM12 7.500v12M12 7.500C9 7.500 7.500 6.500 7.500 5S10.500 3 12 7.500C13.500 3 16.500 3.500 16.500 5S15 7.500 12 7.500"/>',
  check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  alert: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500v5.500M12 16.200v.3"/>',
  upload: '<path d="M12 16V5M8 9l4-4 4 4M5 19h14"/>',
};
const GROUND = 'radial-gradient(74% 24% at 100% 0,rgba(218,189,184,.95),rgba(218,189,184,0) 72%),radial-gradient(84% 26% at 0 100%,rgba(216,201,187,.7),rgba(216,201,187,0) 70%)';
const branch = ([scale, top, right]) => `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="rama-app" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 0.7843 0 0 0 0 0.6275 0 0 0 0 0.6157 0 0 0 1 0"/></filter></svg><img src="ill/rama.png" alt="" style="position:absolute;right:${right}px;top:${top}px;width:${n(112 * scale)}px;opacity:.9;pointer-events:none;filter:url(#rama-app)" data-c="rama">`;
const disc = (size, left, top) => `<span style="position:absolute;left:${n(left)}px;top:${n(top)}px;width:${n(size)}px;height:${n(size)}px;border-radius:50%;background:linear-gradient(200deg,#C8A09D,#DABDB8 60%,#EFE1DD)" data-c="circulo" aria-hidden="true"></span>`;
const picture = (file, w, h, left, top) => `<img src="ill/${file}.png" alt="" style="position:absolute;left:${n(left)}px;top:${n(top)}px;width:${n(w)}px;height:${n(h)}px" data-c="figura">`;
const solid = (m, text, href, glyph) => `<a style="display:flex;align-items:center;justify-content:center;gap:8px;min-height:54px;padding:6px 10px;box-sizing:border-box;border-radius:18px;background:#93615D;color:#FFFFFF;text-align:center;text-decoration:none" href="${href}" data-c="boton-solido">${glyph && m.k < 1.2 ? icon(I[glyph], 20) : ''}<span style="${type(19 * m.k, 700, 1.2)}">${text}</span></a>`;
const textLink = (m, text, href) => `<a style="display:flex;align-items:center;justify-content:center;min-height:46px;color:#93615D;text-align:center;text-decoration:none" href="${href}" data-c="enlace"><span style="${type(16 * m.k, 600, 1.3)}">${text}</span></a>`;
const strip = (m, glyph, text, { title, danger, center } = {}) => `<div style="display:flex;align-items:${title ? 'flex-start' : 'center'};${center ? 'justify-content:center;min-height:54px;box-sizing:border-box;' : ''}gap:8px;padding:10px 12px;border-radius:14px;background:#FFFDFA;color:${danger ? '#A04640' : '#4A4A4A'}" data-c="aviso">${icon(I[glyph], 18)}<span style="${type(14 * m.k)};color:inherit">${title ? `<b style="font-weight:600">${title}</b><br>` : ''}${text}</span></div>`;

// ── Inicio. `fig`: the drawing's width, alone and when the words need more room.
const HOME = {
  phone: { w: 390, h: 844, top: 62, px: 16, hello: 40, fig: [346, 320, 290], branch: [1, 108, -20], title: 24 },
  p360: { w: 360, h: 800, top: 24, px: 16, hello: 40, fig: [326, 306, 280], branch: [1, 70, -24], title: 24 },
  p375: { w: 375, h: 667, top: 20, px: 16, hello: 36, fig: [262, 240, 200], branch: [0.8, 66, -16], title: 24 },
  p320: { w: 320, h: 568, top: 20, px: 16, hello: 34, fig: [206, 190, 170], branch: [0.7, 66, -16], title: 22 },
  tablet: { w: 834, h: 1194, top: 44, px: 57, hello: 60, fig: [640, 600, 560], branch: [1.3, 104, -26], title: 36, col: 460, big: true },
  android: { w: 800, h: 1280, top: 44, px: 40, hello: 60, fig: [640, 600, 560], branch: [1.3, 104, -26], title: 36, col: 460, big: true },
  wide: { w: 1194, h: 834, top: 44, px: 57, hello: 60, fig: [530, 530, 530], branch: [1.3, 104, -26], title: 36, col: 460, big: true, side: 610 },
};
for (const m of Object.values(HOME)) m.k = 1;
HOME.large = { ...HOME.phone, k: 1.5, fig: [250, 250, 230] };

// The guest's arch: [width, the space over it, the title, its width over a promotion]; 240 is the approved one and the rest is in proportion.
const ARCH = { phone: [240, 20, 32, 180], p360: [220, 18, 30, 170], p375: [190, 12, 30, 104], p320: [120, 10, 26, 120], tablet: [420, 40, 52, 330], android: [440, 56, 52, 400], wide: [370, 30, 46, 370], large: [170, 16, 32, 170] };
for (const [size, arch] of Object.entries(ARCH)) HOME[size].arch = arch;
const arch = (m, o) => {
  const w = m.arch[o.promotion ? 3 : 0];
  const h = w * 1.325;
  return `<div style="position:relative;width:${n(w)}px;height:${n(h)}px;margin:0 auto;overflow:hidden;border-radius:${n(w / 2)}px ${n(w / 2)}px 0 0;background:linear-gradient(200deg,#C8A09D,#DABDB8 60%,#EFE1DD)" data-c="arco" aria-hidden="true">${picture('welcome', w, (w * 1051) / 853, 0, h - (w * 1051) / 853)}</div>`;
};
const stretch = (m, o) => {
  const w = m.fig[o.room || 0];
  const h = (w * 850) / 1220;
  const size = w * 0.64;
  const width = m.side ? w : m.w;
  const left = (width - w) / 2 + (m.big ? 0 : 4);
  return `<div style="position:relative;height:${n(h)}px;margin:0 ${m.side ? 0 : -m.px}px" aria-hidden="true">${disc(size, left + w * 0.4566 - size / 2, h - w * 0.023 - size)}${picture('stretch', w, h, left, 0)}</div>`;
};
const row = (m, [glyph, label, href, note, locked]) => `<a style="display:flex;align-items:center;gap:12px;min-height:58px;padding:8px 0;box-sizing:border-box;border-top:1px solid #DABDB8;color:#4A4A4A;text-decoration:none" ${locked ? 'aria-disabled="true"' : `href="${href}"`} data-c="fila"><span style="width:40px;height:40px;border-radius:50%;background:#EFE1DD;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0">${icon(I[glyph], 20)}</span><span style="flex:1;min-width:0;display:flex;flex-direction:column;gap:1px"><span style="${type((m.big ? 17 : 16) * m.k, 500, 1.25)}">${label}</span>${note ? `<span style="${type((m.big ? 15 : 14) * m.k)}">${note}</span>` : ''}</span>${icon(I[locked ? 'lock' : 'next'], 16)}</a>`;

function home(m, o, keep) {
  const words = `<div style="display:flex;flex-direction:column;gap:${o.guest ? 6 : 4}px;text-align:center;text-wrap:balance" data-c="mensaje">${o.eyebrow ? `<span style="${type((m.big ? 18 : o.guest ? 16 : 14) * m.k, 600, 1.3)}">${o.eyebrow}</span>` : ''}<h2 style="${o.guest ? type(m.arch[2] * Math.min(m.k, 1.25), 400, 1.08, TITLE) : type(m.title * Math.min(m.k, 1.25), 600, 1.15, CRIMSON)};margin:0">${o.title}</h2>${(o.lines || []).map((l) => `<span style="${type((m.big ? 18 : 16) * m.k)}">${l}</span>`).join('')}</div>`;
  const does = `<div style="display:flex;flex-direction:column;gap:${o.failed ? 12 : 2}px;margin-top:${o.guest ? (m.big ? 26 : m.h < 700 ? 12 : 22) : m.big ? 20 : 14}px">${o.waits ? strip(m, o.waits[0], o.waits[1], { center: true }) : solid(m, o.button[0], o.button[1], o.button[2])}${o.failed ? strip(m, 'alert', o.failed, { danger: true }) : ''}${o.second ? textLink(m, ...o.second) : ''}</div>`;
  const promo = o.promotion ? `<div style="margin-top:14px" data-c="promociones">${keep.promotion}</div>` : '';
  const short = o.rows ? `<h2 style="${type((m.big ? 22 : 20) * Math.min(m.k, 1.25), 600, 1.2, CRIMSON)};margin:${m.big ? 28 : o.second ? 10 : 20}px 0 8px">Accesos rápidos</h2><div style="border-bottom:1px solid #DABDB8" data-c="lista">${o.rows.map((r) => row(m, r)).join('')}</div>` : '';
  const hello = `<h1 style="${type(m.hello * Math.min(m.k, 1.1), 400, 1.1, TITLE)};margin:${m.big ? 12 : 6}px 0 0;letter-spacing:-.01em" data-c="saludo">Hola, Gilian</h1>`;
  const above = o.above ? `<div style="${m.big ? 'max-width:460px;' : ''}margin-top:12px;position:relative">${strip(m, ...o.above)}</div>` : '';
  const column = (body, more = '') => `<div style="${m.col ? `width:${m.col}px;margin:0 auto;` : ''}${more}" data-c="columna">${body}</div>`;
  const text = words + does + promo + short;
  const [space, below] = [o.guest && m.arch[1], m.big ? 34 : m.h < 700 ? 12 : 18];
  const body = o.guest && m.side
    ? `<div style="position:absolute;left:46px;top:206px;width:${m.fig[0]}px">${arch(m, o)}</div><div style="position:absolute;left:${m.side}px;top:150px;height:580px;width:${m.col}px;display:flex;flex-direction:column;justify-content:center" data-c="columna">${text}</div>`
    : o.guest ? `<div style="margin-top:${space}px">${arch(m, o)}</div><div style="height:${below}px"></div>${column(text)}`
    : m.side
    ? `<div style="position:absolute;left:46px;top:226px;width:${m.fig[0]}px">${stretch(m, o)}</div><div style="position:absolute;left:${m.side}px;top:150px;height:580px;width:${m.col}px;display:flex;flex-direction:column;justify-content:center" data-c="columna">${text}</div>`
    : `<div style="margin-top:${o.above ? 12 : (m.big ? 44 : 8) + (o.rows ? 0 : m.big ? 60 : 36)}px">${stretch(m, o)}</div><div style="height:${m.big ? 34 : m.h < 700 ? 8 : 14}px"></div>${column(text)}`;
  const shift = o.end ? 'bottom:0' : 'top:0';
  return `${branch(o.above && !m.big ? [0.8, 240, -16] : m.branch)}<div style="position:absolute;left:0;right:0;${shift};box-sizing:border-box;padding:${m.top}px ${m.px}px 116px">${keep.header}${hello}${above}${body}</div>${keep.bar}`;
}

// ── «¡Pago confirmado!». `fig`: the drawing's width; 322 is the approved one and the rest is in proportion.
const PAID = {
  phone: { w: 390, h: 844, px: 24, fig: 322, at: 0, branch: [1, 30, -20], title: 50, two: true, gap: 22 },
  p360: { w: 360, h: 800, px: 24, fig: 290, at: -26, branch: [0.9, 24, -20], title: 48, two: true, gap: 22 },
  p375: { w: 375, h: 667, px: 24, fig: 250, at: -24, branch: [0.75, 18, -16], title: 42, gap: 12 },
  p320: { w: 320, h: 568, px: 16, fig: 188, at: -14, branch: [0.6, 14, -12], title: 36, gap: 8 },
  tablet: { w: 834, h: 1194, px: 56, fig: 590, at: -30, branch: [1.3, 39, -26], title: 84, gap: 44, big: true, col: 460 },
  android: { w: 800, h: 1280, px: 56, fig: 590, at: -10, branch: [1.3, 39, -26], title: 84, gap: 44, big: true, col: 460 },
  wide: { w: 1194, h: 834, px: 48, fig: 520, at: 56, branch: [1.3, 39, -26], title: 64, big: true, col: 460, side: 630 },
};
for (const m of Object.values(PAID)) m.k = 1;
PAID.large = { ...PAID.phone, k: 1.5, fig: 230, at: 20, gap: 14 };
const DOTS = [[30, 170, 16, 'C8A09D'], [22, 270, 9, '93615D'], [76, 96, 12, '93615D'], [350, 262, 18, 'D8C9BB'], [40, 226, 7, 'D8C9BB'], [118, 72, 8, 'C8A09D'], [46, 122, 10, 'D8C9BB'], [334, 300, 8, 'C8A09D'], [262, 84, 10, 'DABDB8']];

function paid(m, o) {
  const s = m.fig / 322;
  const middle = m.side ? m.side / 2 : m.w / 2;
  const x = (v) => middle + (v - 195) * s;
  const y = (v) => m.at + v * s;
  const art = disc(250 * s, x(60), y(108))
    + DOTS.map(([a, b, size, color]) => `<span style="position:absolute;left:${n(x(a))}px;top:${n(y(b))}px;width:${n(size * s)}px;height:${n(size * s)}px;border-radius:50%;background:#${color}" aria-hidden="true"></span>`).join('')
    + picture('leg', 322 * s, (322 * s * 1154) / 1221, x(36), y(66));
  const end = y(66) + (322 * s * 1154) / 1221;
  const words = `<h1 style="${type(m.title * Math.min(m.k, 1.1), 400, 1, TITLE)};margin:0;letter-spacing:-.01em">¡Pago${m.two ? '<br>' : ' '}confirmado!</h1>${o.lines.map((l, i) => `<span style="${type((m.big ? 19 : 17) * m.k)};display:block;margin-top:${i ? 2 : m.big ? 14 : 10}px;text-wrap:balance">${l}</span>`).join('')}`;
  const [radius, over] = m.big ? [40, 36] : [32, 30];
  const inner = m.col ? `max-width:${m.col}px;margin:0 auto` : '';
  const sheet = `<div style="position:relative" data-c="capas"><div style="padding:${m.big ? 28 : m.h < 700 ? 14 : 20}px ${m.px}px ${over + (m.big ? 26 : m.h < 700 ? 14 : 20)}px;border-radius:${radius}px ${radius}px 0 0;background:#EFE1DD;text-align:center" data-c="plan"><span style="${type((m.big ? 42 : m.h < 700 ? 28 : 32) * Math.min(m.k, 1.25), 400, 1.1, TITLE)};display:block">Trimestral 36 clases</span>${o.ends ? `<span style="${type((m.big ? 18 : 16) * m.k)};display:block;margin-top:6px">Vence: ${o.ends}</span>` : ''}</div><div style="position:relative;margin-top:-${over}px;padding:${m.big ? 30 : 18}px ${m.px}px ${m.h < 700 ? 14 : 34}px;border-radius:${radius}px ${radius}px 0 0;background:linear-gradient(#FAF7F2 34px,rgba(250,247,242,0) 90px)" data-c="acciones"><div style="${inner}">${o.done ? solid(m, 'Listo', 'C02b-inicio-sin-plan.dc.html') : solid(m, 'Reservar una clase', o.book) + textLink(m, 'Ir al inicio', o.home)}</div></div></div>`;
  if (m.side) return `${branch(m.branch)}<div aria-hidden="true">${art}</div><div style="position:absolute;left:${m.side}px;right:0;top:0;bottom:0;display:flex;flex-direction:column"><div style="flex:1;display:flex;flex-direction:column;justify-content:flex-end;padding:0 32px 64px;text-align:center">${words}</div>${sheet}</div>`;
  return `${branch(m.branch)}<div style="position:absolute;left:0;right:0;${o.end ? 'bottom:0' : 'top:0'};min-height:${m.h}px;display:flex;flex-direction:column"><div aria-hidden="true">${art}</div><div style="position:relative;flex:1;padding:${n(end + m.gap)}px ${m.px}px 20px;text-align:center">${words}</div>${sheet}</div>`;
}

// ── What each board shows
const EVALUATION = ['leaf', 'Evaluación nutricional', '#'];
const noted = (note) => ['leaf', 'Evaluación nutricional', '#', note];
const BOOK = ['calendar', 'Reservar una clase', 'C03-reservar.dc.html'];
const locked = (note) => ['calendar', 'Reservar una clase', '', note, true];
const STUDIO = [['pin', 'El estudio', 'C29-el-estudio-una-sucursal.dc.html'], ['info', 'Cómo funciona el estudio', 'C28-como-funciona-el-estudio.dc.html']];
const PLANS = 'C08-elige-tu-plan.dc.html';
const BUY = ['Comprar un plan', PLANS];
const NONE = { title: 'Elige tu plan y empieza a moverte', lines: ['Desde Bs 560'], button: BUY, rows: [BOOK, EVALUATION] };
const REVIEW = { room: 1, title: 'Tu pago está en revisión', lines: ['Paquete de 8 clases · Bs 502', 'Te avisamos apenas el estudio lo confirme.'], button: ['Ver estado del pago', 'C11-pago-en-revision.dc.html'], rows: [locked('Tu pago está en revisión'), noted('Agenda tu cita')] };
const REJECTED = { room: 2, title: 'No pudimos confirmar tu pago', lines: ['Paquete de 8 clases · Bs 502', 'El monto del comprobante no coincide con el plan.'], button: ['Subir otro comprobante', '#', 'upload'], rows: [locked(), noted('Agenda tu cita')] };
const UNSENT = { room: 2, title: 'Te falta enviar tu comprobante', lines: ['Paquete de 8 clases · Bs 502', 'Tienes hasta hoy a las 18:30.'], button: ['Enviar comprobante', '#', 'upload'], second: ['Elegir otro plan', PLANS], rows: [locked(), EVALUATION] };
const GUEST = { guest: true, eyebrow: 'Te invitó Lucía', title: 'Tu clase gratis de invitada', lines: ['Úsala antes del vie 25 dic'], button: ['Reservar mi clase gratis', 'C03-reservar.dc.html'] };
const USED = { guest: true, title: 'Clase de invitada usada', lines: ['mié 25, 10:00'], button: BUY };
const AHEAD = { eyebrow: 'Tu plan · Trimestral 36 clases', title: 'Empieza el lun 1 mar', button: ['Mi plan', '#'], rows: [EVALUATION] };
const BOUGHT = { ...AHEAD, guest: true, title: 'Empieza el lun 30 nov', lines: ['Tu clase de invitada ya se usó.'], rows: null };
const SOON = { room: 1, eyebrow: 'Muy pronto', title: 'Abrimos Emma Pilates Studio', button: ['Avísame cuando empiece la preventa', 'C08m3-elige-tu-plan-agrega-tu-celular.dc.html'], second: ['Ver lo que viene', 'C08m-elige-tu-plan.dc.html'], rows: STUDIO };
const TOLD = { ...SOON, waits: ['check', 'Te avisaremos cuando empiece la preventa.'] };
const WAIT = 'Te avisaremos cuando puedas reservar.';

const ACTIVE = { lines: ['Tu plan ya está activo.'], ends: 'mié 24 feb', book: 'C03-reservar.dc.html', home: 'C02-inicio-con-plan.dc.html' };
const LATER = { ...ACTIVE, lines: ['Tu plan empieza el lun 1 mar.', 'Podrás reservar desde el lun 22 feb.'], ends: 'lun 31 may', done: true };

// ── The boards: [id, the board it starts from, title (null: it keeps its own), size, what it shows]
const H = 'C02b-inicio-sin-plan';
const TH = '02Tb-inicio-sin-plan';
const P = 'C11b-pago-confirmado';
const TP = '11T Estado del Pago (Tablet)';
const phone = [
  [H, null, null, 'phone', NONE],
  ['C02b2-inicio-sin-plan-evaluacion-reservada', null, null, 'phone', { ...NONE, rows: [BOOK, noted('Próxima: jue 3 dic')] }],
  ['C02c-inicio-pago-en-revision', null, null, 'phone', REVIEW],
  ['C02d-inicio-pago-rechazado', null, null, 'phone', REJECTED],
  ['C02d3-inicio-pago-rechazado-error', null, null, 'phone', { ...REJECTED, failed: 'No pudimos iniciar un nuevo pago. Inténtalo de nuevo.' }],
  ['C02f-inicio-clase-de-invitada', null, null, 'phone', GUEST],
  ['C02f2-inicio-clase-de-invitada-usada', null, null, 'phone', USED],
  ['C02f3-inicio-invitada-con-plan-por-empezar', null, null, 'phone', BOUGHT],
  ['C02j-inicio-codigo-no-activo', null, null, 'phone', { ...NONE, room: 2, above: ['gift', 'Esta vez tu cuenta no incluye la clase gratis.', { title: 'El código de Lucía todavía no está activo' }] }],
  ['C02m-inicio', null, null, 'phone', SOON],
  ['C02m2-inicio-te-avisaremos', null, null, 'phone', TOLD],
  ['C02f4-inicio-clase-de-invitada-sin-reservas-aun', 'C02f-inicio-clase-de-invitada', 'C02f4 · Inicio · clase de invitada, aún sin reservas', 'phone', { ...GUEST, waits: ['info', WAIT] }],
  ['C02f5-inicio-clase-de-invitada-sin-nombre', 'C02f-inicio-clase-de-invitada', 'C02f5 · Inicio · clase de invitada, sin el nombre de su amiga', 'phone', { ...GUEST, eyebrow: '' }],
  ['C02f6-inicio-clase-de-invitada-nombre-largo', 'C02f-inicio-clase-de-invitada', 'C02f6 · Inicio · clase de invitada, nombre largo', 'phone', { ...GUEST, eyebrow: 'Te invitó María de los Ángeles Guadalupe' }],
  ['C02f7-inicio-clase-de-invitada-con-promociones', 'C02f-inicio-clase-de-invitada', 'C02f7 · Inicio · clase de invitada, con promociones', 'phone', { ...GUEST, promotion: true }],
  ['C02f8-inicio-clase-de-invitada-360', 'C02f-inicio-clase-de-invitada', 'C02f8 · Inicio · clase de invitada, celular de 360 puntos', 'p360', GUEST],
  ['C02f9-inicio-clase-de-invitada-375', 'C02f-inicio-clase-de-invitada', 'C02f9 · Inicio · clase de invitada, celular bajo de 375 × 667', 'p375', GUEST],
  ['C02f10-inicio-clase-de-invitada-320', 'C02f-inicio-clase-de-invitada', 'C02f10 · Inicio · clase de invitada, celular de 320 puntos', 'p320', GUEST],
  ['C02f11-inicio-clase-de-invitada-letra-grande', 'C02f-inicio-clase-de-invitada', 'C02f11 · Inicio · clase de invitada, letra grande (1,5)', 'large', GUEST],
  ['C02x-inicio-sin-plan-con-promociones', H, 'C02x · Inicio · sin plan, con promociones', 'phone', { ...NONE, room: 1, promotion: true }],
  ['C02x2-inicio-falta-el-comprobante', H, 'C02x2 · Inicio · falta enviar el comprobante', 'phone', UNSENT],
  ['C02x3-inicio-plan-por-empezar', H, 'C02x3 · Inicio · plan por empezar', 'phone', { ...AHEAD, lines: ['Podrás reservar desde el lun 22 feb.'] }],
  ['C02x4-inicio-plan-por-empezar-ya-reserva', H, 'C02x4 · Inicio · plan por empezar, ya puede reservar', 'phone', { ...AHEAD, room: 1, lines: ['Ya puedes reservar tu primera clase.'], button: ['Reservar una clase', 'C03-reservar.dc.html'], second: ['Mi plan', '#'] }],
  ['C02x5-inicio-plan-por-empezar-sin-fecha', H, 'C02x5 · Inicio · plan por empezar, aún sin reservas', 'phone', { ...AHEAD, lines: [WAIT] }],
  ['C02y-inicio-sin-plan-360', H, 'C02y · Inicio · sin plan, celular de 360 puntos', 'p360', NONE],
  ['C02y2-inicio-sin-plan-375', H, 'C02y2 · Inicio · sin plan, celular bajo de 375 × 667', 'p375', NONE],
  ['C02y3-inicio-sin-plan-320', H, 'C02y3 · Inicio · sin plan, celular de 320 puntos', 'p320', NONE],
  ['C02y4-inicio-pago-rechazado-375', 'C02d-inicio-pago-rechazado', 'C02y4 · Inicio · pago rechazado, celular bajo de 375 × 667', 'p375', REJECTED],
  ['C02y5-inicio-sin-plan-letra-grande', H, 'C02y5 · Inicio · sin plan, letra grande (1,5)', 'large', NONE],
  ['C02y6-inicio-pago-rechazado-letra-grande', 'C02d-inicio-pago-rechazado', 'C02y6 · Inicio · pago rechazado, letra grande (1,5)', 'large', REJECTED],
  ['C02y7-inicio-pago-rechazado-letra-grande-abajo', 'C02d-inicio-pago-rechazado', 'C02y7 · Inicio · pago rechazado, letra grande (1,5), al deslizar', 'large', { ...REJECTED, end: true }],
  [P, null, null, 'phone', { paid: true, ...ACTIVE }],
  ['C11b2-pago-confirmado-sin-vencimiento', null, null, 'phone', { paid: true, ...ACTIVE, ends: '' }],
  ['C11b3-pago-confirmado-plan-por-empezar', P, 'C11b3 · Pago confirmado · plan por empezar', 'phone', { paid: true, ...LATER }],
  ['C11b4-pago-confirmado-aun-sin-reservas', P, 'C11b4 · Pago confirmado · aún sin reservas', 'phone', { paid: true, ...LATER, lines: [LATER.lines[0], WAIT] }],
  ['C11b5-pago-confirmado-ya-puede-reservar', P, 'C11b5 · Pago confirmado · plan por empezar, ya puede reservar', 'phone', { paid: true, ...LATER, done: false, lines: [LATER.lines[0], 'Ya puedes reservar tu primera clase.'] }],
  ['C11y-pago-confirmado-360', P, 'C11y · Pago confirmado · celular de 360 puntos', 'p360', { paid: true, ...ACTIVE }],
  ['C11y2-pago-confirmado-375', P, 'C11y2 · Pago confirmado · celular bajo de 375 × 667', 'p375', { paid: true, ...ACTIVE }],
  ['C11y3-pago-confirmado-320', P, 'C11y3 · Pago confirmado · celular de 320 puntos', 'p320', { paid: true, ...ACTIVE }],
  ['C11y4-pago-confirmado-letra-grande', P, 'C11y4 · Pago confirmado · letra grande (1,5)', 'large', { paid: true, ...ACTIVE }],
];
const SHAPES = [['', 'tablet', ''], ['-horizontal', 'wide', ', horizontal'], ['-android', 'android', ', tableta Android']];
/** The three shapes of a tablet board that has none, or only the upright one. */
const three = (id, base, title, o, own) => SHAPES.map(([end, size, said]) => (own && !end ? [id, null, null, size, o] : [id + end, base, `${title}${said}`, size, o]));
const tablet = [
  ...three(TH, TH, '02Tb · Inicio · sin plan', NONE, true),
  ...['02Tm-inicio', '02Tm2-inicio-te-avisaremos'].flatMap((id, i) => SHAPES.map(([end, size]) => [id + end, null, null, size, i ? TOLD : SOON])),
  ...three('02Tc-inicio-pago-en-revision', TH, '02Tc · Inicio · pago en revisión', REVIEW),
  ...three('02Td-inicio-pago-rechazado', TH, '02Td · Inicio · pago rechazado', REJECTED),
  ...three('02Tg-inicio-clase-de-invitada', TH, '02Tg · Inicio · clase de invitada', GUEST),
  ...three('02Tg2-inicio-clase-de-invitada-usada', TH, '02Tg2 · Inicio · clase de invitada usada', USED),
  ...three('02Tg3-inicio-invitada-con-plan-por-empezar', TH, '02Tg3 · Inicio · invitada con plan por empezar', BOUGHT),
  ...three('02Tg4-inicio-clase-de-invitada-sin-reservas-aun', TH, '02Tg4 · Inicio · clase de invitada, aún sin reservas', { ...GUEST, waits: ['info', WAIT] }),
  ...three('02Tg7-inicio-clase-de-invitada-con-promociones', TH, '02Tg7 · Inicio · clase de invitada, con promociones', { ...GUEST, promotion: true }),
  ...three('02Tx-inicio-sin-plan-con-promociones', TH, '02Tx · Inicio · sin plan, con promociones', { ...NONE, room: 1, promotion: true }),
  ...three('02Tx2-inicio-falta-el-comprobante', TH, '02Tx2 · Inicio · falta enviar el comprobante', UNSENT),
  ...three('02Tx3-inicio-plan-por-empezar', TH, '02Tx3 · Inicio · plan por empezar', { ...AHEAD, lines: ['Podrás reservar desde el lun 22 feb.'] }),
  ...three('11Tb-pago-confirmado', TP, '11Tb · Pago confirmado', { paid: true, ...ACTIVE }),
  ...three('11Tb3-pago-confirmado-plan-por-empezar', TP, '11Tb3 · Pago confirmado · plan por empezar', { paid: true, ...LATER }),
];

const SCREEN = /<div style="width:\d+px;height:\d+px;position:relative;overflow:hidden;[^"]*" data-c="pantalla"[^>]*>/;
const HEADER = /<div style="[^"]*" data-c="encabezado-inicio">[\s\S]*?<\/a><\/div>/;
const BAR = /<div style="position:absolute;left:0;right:0;bottom:0;height:126px;[^"]*"><\/div><nav[\s\S]*?<\/nav>/;
const promotion = once(fs.readFileSync(path.join(dir, PHONE, 'C02p-inicio-con-promociones.dc.html'), 'utf8'), /data-c="promociones">(<a [\s\S]*?<\/a>)/, 'C02p')[1];
const LINKS = {
  [PHONE]: {},
  [TABLET]: { 'C29-el-estudio-una-sucursal': '29T-el-estudio-una-sucursal', 'C28-como-funciona-el-estudio': '28T-como-funciona-el-estudio', 'C03-reservar': '03T Reservar (Tablet)', 'C02-inicio-con-plan': '02T Inicio (Tablet)', 'C02b-inicio-sin-plan': TH, 'C02v-promocion-pantalla-completa': '02Tv-promocion-pantalla-completa-horizontal', 'C08-elige-tu-plan': '08T Elegir Plan (Tablet)', 'C08m-elige-tu-plan': '08Tm-elige-tu-plan', 'C08m3-elige-tu-plan-agrega-tu-celular': '08Tm3-elige-tu-plan-agrega-tu-celular', 'C11-pago-en-revision': '11T Estado del Pago (Tablet)' },
};

function draw(d, [id, base, title, size, o]) {
  const from = `${d}/${base || id}`;
  const m = (o.paid ? PAID : HOME)[size];
  const s = fs.readFileSync(path.join(dir, `${from}.dc.html`), 'utf8');
  const open = once(s, SCREEN, from);
  const start = open.index + open[0].length;
  const close = s.indexOf('</div>\n</x-dc>', start);
  if (close < 0) throw new Error(`${from}: the screen's end is not there`);
  const keep = o.paid ? null : { header: once(s, HEADER, from)[0], bar: once(s, BAR, from)[0], promotion };
  let body = o.paid ? paid(m, o) : home(m, o, keep);
  for (const [a, b] of Object.entries(LINKS[d])) body = body.split(`href="${a}.dc.html"`).join(`href="${b}.dc.html"`);
  const tag = open[0]
    .replace(/width:\d+px;height:\d+px/, `width:${m.w}px;height:${m.h}px`)
    .replace(/background-image:.*?;font-family|font-family/, `background-image:${GROUND};font-family`);
  const name = title || once(s, /<title>([^<]*)<\/title>/, from)[1];
  const html = (s.slice(0, open.index) + tag + body + s.slice(close))
    .replace(/<title>[^<]*<\/title>/, () => `<title>${name}</title>`)
    .replace(/"\$preview":\{"width":\d+,"height":\d+\}/, `"$preview":{"width":${m.w},"height":${m.h}}`);
  return { f: `${id}.dc.html`, title: title && name, w: m.w, h: m.h, html };
}

// Every board is worked out before any is written.
const out = [[PHONE, phone], [TABLET, tablet]].map(([d, boards]) => [d, boards.map((b) => draw(d, b))]);
const assets = path.join(__dirname, '../../../../packages/mobile-core/assets/ill');
const pictures = ['stretch.png', 'leg.png', 'welcome.png'].map((f) => [f, fs.readFileSync(path.join(assets, f))]);
// Every folder of boards carries the pictures its boards load.
for (const d of ['system', PHONE, TABLET]) for (const [f, png] of pictures) fs.writeFileSync(path.join(dir, d, 'ill', f), png);

for (const [d, boards] of out) {
  const sheet = path.join(dir, d, 'canvas.json');
  const canvas = JSON.parse(fs.readFileSync(sheet, 'utf8'));
  const bottom = Math.max(...Object.values(canvas.boards).map((b) => b.y + b.h));
  let x = 0;
  for (const { f, title, w, h, html } of boards) {
    fs.writeFileSync(path.join(dir, d, f), html);
    if (canvas.boards[f]) { Object.assign(canvas.boards[f], title ? { w, h, title } : { w, h }); continue; }
    canvas.notes['n-inicio-y-pago'] ??= { x: 0, y: bottom + 200, text: 'Inicio sin plan y Pago confirmado · tableros nuevos', kind: 'title1', maxW: 3000 };
    canvas.boards[f] = { x, y: bottom + 480, w, h, title };
    canvas.order.push(f);
    x += w + 80;
  }
  fs.writeFileSync(sheet, `${JSON.stringify(canvas, null, 1)}\n`);
}
console.log(out.map(([d, b]) => `${d}: ${b.length}`).join(', '));
