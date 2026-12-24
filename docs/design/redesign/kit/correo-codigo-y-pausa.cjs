// «Revisa tu correo», her friend's code and Inicio in a pause, as approved on 2026-12-24 (follow-up 362): the e-mail drawn as it
// reaches her, one button for whoever did not get it; the code under the answer it belongs to; and «Reservar una clase» only when
// some day can be booked. The registration and Inicio boards keep their own drawing and change those parts. It may run again.
// Usage: node correo-codigo-y-pausa.cjs [design folder]
const { back, board, branch, button, CRIMSON, head, I, note, once, open, p, PHONE, RED, svg, TABLET, type, veil, write } = require('./pantallas.cjs');

// ── 14B. `art`: the drawing's scale and top; `side`: the words beside it.
const MAIL = {
  phone: { w: 390, h: 844, top: 62, start: 110, px: 24, art: 1, title: 42, gap: 22, line: 17, mail: 18, foot: 36, leaves: [112, 30, -20], back: 16 },
  p320: { w: 320, h: 640, top: 38, start: 86, px: 20, art: 0.772, title: 36, gap: 10, line: 17, mail: 18, foot: 20, leaves: [96, 10, -20], back: 16 },
  tablet: { w: 834, h: 1194, top: 44, start: 180, px: 157, art: 1.4, title: 58, gap: 22, line: 20, mail: 21, foot: 44, leaves: [128, 100, -20], back: 32 },
  android: { w: 800, h: 1280, top: 44, start: 180, px: 140, art: 1.4, title: 58, gap: 22, line: 20, mail: 21, foot: 44, leaves: [128, 100, -20], back: 32 },
  wide: { w: 1194, h: 834, top: 44, start: 60, px: 70, art: 1.4, title: 58, gap: 0, line: 20, mail: 21, foot: 0, leaves: [128, 100, -20], back: 32, side: true },
};
for (const m of Object.values(MAIL)) m.k = 1;
MAIL.large = { ...MAIL.phone, k: 1.3, title: 46 };
const stroke = 'stroke="#93615D" stroke-width="1.800" stroke-linejoin="round" stroke-linecap="round"';
/** The letter out of its envelope, or the envelope closed with a warning when it never arrived. */
function envelope(m, closed) {
  const paths = closed
    ? '<path d="M67 118h208a16 16 0 0 1 16 16v136a16 16 0 0 1-16 16H67a16 16 0 0 1-16-16V134a16 16 0 0 1 16-16z" fill="#EFE1DD"/><path d="M55 124l116 92 116-92M56 281l84-90M286 281l-84-90" fill="none"/>'
    : '<path d="M51 158L171 78l120 80v112a16 16 0 0 1-16 16H67a16 16 0 0 1-16-16z" fill="#C8A09D"/><rect x="69" y="30" width="204" height="190" rx="16" fill="#FFFDFA"/><path d="M51 158l120 74 120-74v112a16 16 0 0 1-16 16H67a16 16 0 0 1-16-16z" fill="#EFE1DD"/><path d="M56 281l84-68M286 281l-84-68" fill="none"/>';
  const inside = closed
    ? `<span style="position:absolute;left:143px;top:50px;width:56px;height:56px;border-radius:50%;background:#FFFDFA;color:#93615D;display:flex;align-items:center;justify-content:center">${svg(I.alert, 30, 1.6)}</span>`
    : `<span style="position:absolute;left:69px;width:204px;top:46px;text-align:center"><span style="display:block;${type(14, 600, 1.4)};color:#93615D">Emma Pilates Studio</span><span style="display:block;${type(18, 600, 1.2, CRIMSON)};margin:7px 14px 12px">Confirma tu correo para activar tu cuenta</span><span style="display:inline-block;background:#93615D;color:#FFFFFF;${type(14, 600, 1.2)};padding:9px 14px;border-radius:10px">Confirmar mi correo</span></span>`;
  return `<div style="position:relative;width:${342 * m.art}px;height:${300 * m.art}px;margin:0 auto;flex-shrink:0" role="img" aria-label="${closed ? 'El correo no llegó' : 'Así se ve el correo'}" data-c="dibujo"><div style="position:absolute;left:0;top:0;width:342px;height:300px;transform:scale(${m.art});transform-origin:0 0"><span style="position:absolute;width:270px;height:270px;left:36px;top:6px;border-radius:50%;background:linear-gradient(200deg,#C8A09D,#DABDB8 60%,#EFE1DD)"></span><svg width="342" height="300" viewBox="0 0 342 300" ${stroke} style="position:absolute;left:0;top:0" aria-hidden="true">${paths}</svg>${inside}</div></div>`;
}
function mail(m, o) {
  const [name, line, text, look, to] = o.bounced
    ? ['El correo no llegó', 'No pudimos entregar el correo a', 'Cambiar correo', 'solid', 'C01m-cambiar-correo.dc.html']
    : ['Revisa tu correo', 'Te enviamos este mensaje a', 'No me llegó', 'rose', 'C01o-revisa-tu-correo-opciones.dc.html'];
  const words = `<div style="text-align:center;margin-top:${m.gap}px" data-c="resultado">${head(m.title, name, '', 1.1)}${p(m, line, m.line, 'margin-top:10px')}${p(m, o.bounced ? 'gilian@ejemplo.con' : 'gilian@ejemplo.com', m.mail, 'overflow-wrap:anywhere', 600)}</div>`;
  const said = o.said ? note(m, o.failed ? 'alert' : 'ok', o.said, `justify-content:center;margin:0 0 16px;${o.failed ? RED : ''}`, m.w > 500 ? 17 : 15) : '';
  const foot = `<div style="${m.w > 500 ? 'margin-top:44px' : 'margin-top:auto;padding-top:22px'}">${said}${button(m, text, { look, tall: 56, href: to })}</div>`;
  const leave = back(m, 'Iniciar sesión', 'C01h-iniciar-sesion-hoja-con-logo.dc.html');
  const box = m.side
    ? `<div style="position:absolute;inset:0;box-sizing:border-box;padding:${m.start}px 90px 0 ${m.px}px;display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:center">${envelope(m, o.bounced)}<div>${words}${foot}</div></div>`
    : `<div style="position:relative;box-sizing:border-box;min-height:100%;padding:${m.start}px ${m.px}px ${m.foot}px;display:flex;flex-direction:column">${envelope(m, o.bounced)}${words}${foot}</div>`;
  return `${branch(m.leaves)}${box}${leave}${o.sheet ? o.sheet(m) : ''}`;
}
const options = (waits) => (m) => {
  const row = (icon, text, to, off, ruled) => `<a style="display:flex;align-items:center;gap:12px;min-height:64px;color:#4A4A4A;text-decoration:none;${ruled ? 'border-top:1px solid #DABDB8;' : ''}${off ? 'opacity:.45' : ''}" href="${to}"${off ? ' aria-disabled="true"' : ''}><span style="width:36px;height:36px;border-radius:18px;background:#EFE1DD;display:flex;align-items:center;justify-content:center;flex-shrink:0">${svg(I[icon], 18)}</span><span style="flex:1;${type(16 * m.k, 500, 1.25)}">${text}</span>${off ? '' : svg(I.next, 16)}</a>`;
  const rows = row('mail', waits ? 'Reenviar en 0:30' : 'Reenviar correo', 'C01c4-revisa-tu-correo-reenviado.dc.html', waits) + row('pencil', 'Cambiar correo', 'C01m-cambiar-correo.dc.html', false, true) + row('close', 'Cancelar registro', 'C01x-cancelar-registro.dc.html', false, true);
  return `<div style="position:absolute;inset:0;background:rgba(74,74,74,.5)" data-c="velo"></div><div style="position:absolute;left:0;right:0;bottom:0;border-radius:28px 28px 0 0;background:#FFFDFA;padding:12px 16px 34px;box-sizing:border-box;display:flex;flex-direction:column;color:#4A4A4A" data-c="hoja" role="dialog" aria-label="¿No te llegó?"><a href="C01c-revisa-tu-correo.dc.html" aria-label="Cerrar" data-c="cerrar-hoja" style="position:absolute;top:6px;right:8px;width:44px;height:44px;display:flex;align-items:center;justify-content:center;color:rgba(74,74,74,.7)">${svg(I.close, 20, 1.8)}</a><span style="width:36px;height:5px;border-radius:3px;background:#D8C9BB;align-self:center;margin-bottom:16px"></span><span style="${type(24 * m.k, 600, 1.2, CRIMSON)};padding-right:40px">¿No te llegó?</span>${p(m, 'Mira en correo no deseado. El enlace vence en 24 horas.', 15, 'margin:6px 0 10px')}${waits ? note(m, 'clock', 'El enlace que te enviamos sigue sirviendo.', 'margin-bottom:6px') : ''}${rows}</div>`;
};
const SENT = { said: 'Te enviamos otro correo. Usa el enlace más reciente.' };
const mails = [
  ['C01c-revisa-tu-correo', 'phone', {}],
  ['C01c3-revisa-tu-correo-rebotado', 'phone', { bounced: true }],
  ['C01c4-revisa-tu-correo-reenviado', 'phone', SENT],
  ['C01c5-revisa-tu-correo-espera', 'phone', { sheet: options(true) }],
  ['C01c6-revisa-tu-correo-error-al-reenviar', 'phone', { said: 'No pudimos reenviar el correo. Inténtalo de nuevo.', failed: true }],
  ['C01c7-revisa-tu-correo-error-al-cancelar', 'phone', { said: 'No pudimos cancelar el registro. Inténtalo de nuevo.', failed: true }],
  ['C01o-revisa-tu-correo-opciones', 'phone', { sheet: options(false) }],
  ['C01x-cancelar-registro', 'phone', { sheet: () => veil(open(PHONE, 'C01x-cancelar-registro').body, 'C01x') }],
  ['C01c8-revisa-tu-correo-320', 'p320', {}, 'C01c8 · Revisa tu correo · teléfono de 320'],
  ['C01c9-revisa-tu-correo-letra-grande', 'large', SENT, 'C01c9 · Revisa tu correo · letra grande'],
];
const MAILS = '01Tc-revisa-tu-correo';
const tabletMails = [
  [MAILS, 'tablet', {}],
  [`${MAILS}-horizontal`, 'wide', {}, '01Tc · Revisa tu correo, horizontal'],
  [`${MAILS}-android`, 'android', {}, '01Tc · Revisa tu correo, tableta Android'],
];
const drawMail = (d, from) => ([id, size, o, title]) => {
  const m = MAIL[size];
  let body = mail(m, o);
  if (d === TABLET) body = body.replace('C01h-iniciar-sesion-hoja-con-logo.dc.html', '01T Iniciar Sesión (Tablet).dc.html').replace('C01o-revisa-tu-correo-opciones.dc.html', '#');
  return board(d, { id, from: title ? from : id, title, w: m.w, h: m.h, ground: true, body });
};

// ── 12A: the row «¿Tienes un código de referido?» goes; the code stands under her answer.
const CHANNELS = ['Instagram', 'TikTok', 'Facebook', 'Google', 'Recomendación de una amiga', 'Una instructora', 'Pasé por el estudio', 'Otro'];
const [FRIEND, TRAINER] = CHANNELS.slice(4, 6);
const chip = (text, on) => `<a style="display:inline-flex;align-items:center;min-height:44px;padding:0 14px;box-sizing:border-box;border-radius:999px;text-decoration:none;background:${on ? '#93615D' : '#FFFDFA'};color:${on ? '#FFFDFA' : '#4A4A4A'};border:1px solid ${on ? '#93615D' : '#C8A09D'}" href="#"${on ? ' data-sel="1"' : ''} role="radio"${on ? ' aria-checked="true"' : ''}><span style="${type(12, 600, 1.2)}">${text}</span></a>`;
const CHIPS = /(<div style="display:flex;flex-wrap:wrap;gap:6px">)(?:<(a|span) style="[^"]*"[^>]*role="radio"[^>]*><span style="[^"]*">[^<]*<\/span><\/\2>)+/;
const ROW = /<a style="[^"]*" href="#" aria-expanded="(?:true|false)"><span style="[^"]*">¿Tienes un código de referido\?<\/span><svg.*?<\/svg><\/a>/;
const CARD = /<div style="[^"]*" data-c="codigo-de-referido">.*?<\/label><\/div>/;
const OLD_CODE = /<div style="display:flex;flex-direction:column;gap:6px"><label style="[^"]*" data-c="campo"><span style="[^"]*">Código de referido<\/span>.*?(?=<a style="[^"]*" href="[^"]*" data-c="boton-solido">)/;
const field = ({ whose, value = '', typing, name, wrong }) => {
  const edge = wrong ? '2px solid #A04640' : typing ? '2px solid #4A4A4A' : '1px solid #4A4A4A';
  const caret = typing ? '<span style="width:2px;height:22px;background:#93615D;margin:0 -8px 0 -2px;flex-shrink:0" aria-hidden="true"></span>' : '';
  const line = (icon, text, color, weight) => `<span style="display:flex;align-items:flex-start;gap:6px;${color}">${svg(I[icon], 18)}<span style="${type(14, weight, 1.35)}">${text}</span></span>`;
  return `<div style="background:#EFE1DD;border-radius:24px;padding:16px;box-sizing:border-box" data-c="codigo-de-referido"><label style="display:flex;flex-direction:column;gap:6px" data-c="campo"><span style="${type(14, 500)}">Código de tu ${whose} <span style="font-weight:400">(opcional)</span></span><span style="display:flex;align-items:center;gap:10px;min-height:52px;padding:0 14px;box-sizing:border-box;border-radius:14px;background:#FFFDFA;border:${edge}">${caret}<span style="${type(15, 400, 1.45)};min-width:0;flex:1">${value}</span></span>${name ? line('ok', `Código de ${name}`, '', 600) : ''}${wrong ? line('alert', wrong, RED, 400) : ''}</label></div>`;
};
/** One registration board without the row and with, or without, her code. */
function register(d, [id, code, title, from = id, more = {}]) {
  const o = open(d, from);
  let body = o.body.replace(OLD_CODE, '').replace(ROW, '').replace(CARD, '');
  const chips = once(body, CHIPS, from);
  if (code) {
    const drawn = chips[1] + CHANNELS.map((c) => chip(c, c === (code.whose === 'amiga' ? FRIEND : TRAINER))).join('');
    const end = chips.index + chips[0].length;
    // Both the row of chips and its group close before the card.
    if (!body.startsWith('</div></div>', end)) throw new Error(`${from}: the chips do not end their group`);
    body = `${body.slice(0, chips.index)}${drawn}</div></div>${field(code)}${body.slice(end + 12)}`;
  }
  const [, w, h] = o.tag.match(/width:(\d+)px;(?:min-)?height:(\d+)px/).map(Number);
  return board(d, { id, from, title, w: more.w || w, h: more.h || h, body });
}
const LUCIA = { whose: 'amiga', value: 'LUCIA', name: 'Lucía' };
const UNKNOWN = { whose: 'amiga', value: 'LUCIAA', wrong: 'No encontramos el código LUCIAA. Revisa cómo lo escribiste.' };
const registers = [
  ...['', 'b11-registrate-guardar-contrasena', 'b2-registrate-errores', 'b2a-registrate-todos-los-errores', 'b2b-registrate-todos-los-errores-final', 'b2d-registrate-contrasenas-no-coinciden', 'b2e-registrate-celular-no-valido', 'b2f-registrate-error-del-servidor', 'b2g-registrate-demasiadas-solicitudes', 'b2h-registrate-demasiadas-solicitudes-final', 'b8-codigo-copiado-de-una-amiga', 'b8b-codigo-copiado-de-una-instructora', 'b9-registrate-elige-el-pais'].map((name) => [name ? `C01${name}` : 'C01b-registrate']),
  ['C01b2c-registrate-codigo-rechazado', { whose: 'amiga', value: 'EMMA-20', wrong: 'Revisa el código de referido' }],
  ['C01b3-registrate-teclado', { whose: 'amiga', typing: true }],
  ['C01b4-registrate-teclado-final', { whose: 'amiga', typing: true }],
  ['C01b5-registrate-codigo-de-una-amiga', LUCIA],
  ['C01b5b-registrate-codigo-de-una-instructora', { whose: 'instructora', value: 'DANIELA', name: 'Daniela' }],
  ['C01b6-registrate-codigo-no-existe', UNKNOWN],
  ['C01b5c-registrate-codigo-de-una-amiga-320', LUCIA, 'C01b5c · Regístrate · código de una amiga, teléfono de 320', 'C01b5-registrate-codigo-de-una-amiga', { w: 320, h: 640 }],
];
const R = '01Tb2-crea-tu-cuenta-guardar-contrasena';
const tabletRegisters = [
  ['01Tb-crea-tu-cuenta'],
  [R], [`${R}-horizontal`], [`${R}-android`],
  ['01Tb3-crea-tu-cuenta-codigo-de-una-amiga', LUCIA, '01Tb3 · Crea tu cuenta · código de una amiga', '01Tb-crea-tu-cuenta', { h: 1260 }],
  ['01Tb3-crea-tu-cuenta-codigo-de-una-amiga-horizontal', LUCIA, '01Tb3 · Crea tu cuenta · código de una amiga, horizontal', '01Tb-crea-tu-cuenta', { w: 1194, h: 1260 }],
  ['01Tb3-crea-tu-cuenta-codigo-de-una-amiga-android', LUCIA, '01Tb3 · Crea tu cuenta · código de una amiga, tableta Android', '01Tb-crea-tu-cuenta', { w: 800, h: 1280 }],
];

// ── 19A: Inicio in a pause.
const BOOK = /<a style="[^"]*" href="[^"]*" data-c="boton-solido"><span style="[^"]*">Reservar (?:una|otra) clase<\/span><\/a>/;
const LEFT = `<span style="${type(14, 400, 1.5)}">Te quedan 35 clases</span>`;
const PLAN = /<a style="[^"]*" data-c="plan".*?<\/a>/;
const NOTICE = /<div style="position:relative;overflow:hidden;border-radius:24px;[^"]*" data-c="tarjeta-principal">/;
const quiet = (day, breaks) => `<a style="display:flex;align-items:center;gap:12px;padding:12px 0;border-top:1px solid #DABDB8;border-bottom:1px solid #DABDB8;color:#4A4A4A;text-decoration:none" href="#" data-c="proxima-clase"><span style="width:48px;height:48px;border-radius:50%;background:#EFE1DD;box-shadow:inset 0 0 0 1px #DABDB8;overflow:hidden;flex-shrink:0"><img src="ill/class-mat.png" alt="" style="width:48px;height:48px;display:block"></img></span><span style="flex:1;min-width:0;display:flex;flex-direction:column;gap:2px"><span style="${type(14, 600, 1.2)};letter-spacing:.12em;text-transform:uppercase">Tu próxima clase${breaks ? '<br>' : ' · '}${day}</span><span style="${type(20, 600, 1.2, CRIMSON)}">09:00 · Mat Pilates</span><span style="${type(14)}">Achumani · Daniela Ortiz</span></span>${svg(I.next, 18)}</a>`;
const TODAY = { today: 'Viernes 27 de noviembre', until: 'Hasta el dom&nbsp;20&nbsp;dic' };
const SOON = { today: 'Martes 15 de diciembre', until: TODAY.until, book: 'una' };
const AHEAD = { today: TODAY.today, until: 'Del lun&nbsp;30&nbsp;nov al dom&nbsp;20&nbsp;dic', book: 'otra', next: 'mañana' };
/** Inicio from `C02g`, which keeps its button, with the pause, the class and the button of each moment. */
function paused(d, [id, o, title, from, { w = 390, h = 844, k = 1, pair } = {}]) {
  const lent = open(d, from).body;
  const plan = once(lent, PLAN, from)[0];
  const card = plan.includes('Te quedan') ? plan : plan.replace('Trimestral 36 clases</span>', `$&${LEFT}`);
  const href = d === PHONE ? 'C03-reservar.dc.html' : '03T Reservar (Tablet).dc.html';
  const book = o.book ? button({ k: 1 }, `Reservar ${o.book} clase`, { href }) : '';
  const next = o.next ? quiet(o.next, w < 360 || k > 1) : '';
  let body = lent.replace(BOOK, '').replace(/<a [^>]*data-c="proxima-clase">.*?<\/a>/, '');
  const both = `<div style="display:grid;grid-template-columns:${pair === 'wide' ? '1.15fr 1fr;gap:24px' : '1fr 1fr;gap:16px'};align-items:start" data-c="pareja"><div>${next}</div>`;
  const middle = !pair || !next ? next + book + card : pair === 'wide' ? `${both}<div style="display:flex;flex-direction:column;gap:12px">${card}${book}</div></div>` : `${both}<div>${card}</div></div>${book}`;
  body = body.replace(plan, () => middle);
  once(body, NOTICE, from);
  body = body.replace(/(?:Hasta el|Del) [^<]*(?:nov|dic)(?=<\/span>)/, o.until).replace(/(?:Viernes 27 de noviembre|Martes 15 de diciembre)/, o.today);
  if (pair === 'wide' && next) body = body.replaceAll('width:720px;max-width:100%', 'width:100%;max-width:100%');
  if (k > 1) {
    // The tab bar and the ring's count keep their size, as in the app.
    const kept = /<nav.*?<\/nav>|<div style="position:relative;width:72px;height:72px.*?<\/div><\/div>/g;
    const larger = (s) => s.replace(/font-size:(\d+)px/g, (_, size) => `font-size:${Math.round(size * (size > 30 ? 1.1 : k))}px`);
    const still = body.match(kept);
    body = body.split(kept).map((part, i) => larger(part) + (still[i] || '')).join('');
  }
  if (w < 360) body = body.replace(/<nav.*?<\/nav>/, (nav) => nav.replaceAll('font-size:', 'white-space:nowrap;font-size:'));
  return board(d, { id, from, title, w, h, body });
}
const G = 'C02g-inicio-plan-congelado';
const W = 'C02w-inicio-en-pausa';
const pauses = [
  [W, TODAY, '', W],
  ['C02w2-inicio-en-pausa-ya-hay-dias', SOON, 'C02w2 · Inicio en pausa · ya hay días libres', G],
  ['C02w3-inicio-en-pausa-con-clase', AHEAD, 'C02w3 · Inicio · con una clase antes de la pausa', G, { h: 848 }],
  ['C02w4-inicio-en-pausa-320', AHEAD, 'C02w4 · Inicio · la pausa, teléfono de 320', G, { w: 320, h: 910 }],
  ['C02w5-inicio-en-pausa-letra-grande', AHEAD, 'C02w5 · Inicio · la pausa, letra grande', G, { h: 965, k: 1.3 }],
];
const V = '02Tr-inicio-en-pausa';
const IN_PAUSE = { w: 834, h: 1194 };
const tabletPauses = [
  [V, TODAY, '', V, IN_PAUSE],
  [`${V}-horizontal`, TODAY, '02Tr · Inicio en pausa, horizontal', V, { w: 1194, h: 834 }],
  [`${V}-android`, TODAY, '02Tr · Inicio en pausa, tableta Android', V, { w: 800, h: 1280 }],
  ['02Tr2-inicio-en-pausa-con-clase', AHEAD, '02Tr2 · Inicio · con una clase antes de la pausa', V, { ...IN_PAUSE, pair: 'wide' }],
  ['02Tr2-inicio-en-pausa-con-clase-horizontal', AHEAD, '02Tr2 · Inicio · con una clase antes de la pausa, horizontal', V, { w: 1194, h: 834, pair: 'wide' }],
  ['02Tr2-inicio-en-pausa-con-clase-android', AHEAD, '02Tr2 · Inicio · con una clase antes de la pausa, tableta Android', V, { w: 800, h: 1280, pair: 'narrow' }],
];

write([
  [PHONE, [...mails.map(drawMail(PHONE, 'C01c-revisa-tu-correo')), ...registers.map((r) => register(PHONE, r)), ...pauses.map((b) => paused(PHONE, b))]],
  [TABLET, [...tabletMails.map(drawMail(TABLET, MAILS)), ...tabletRegisters.map((r) => register(TABLET, r)), ...tabletPauses.map((b) => paused(TABLET, b))]],
], 'n-correo-codigo-y-pausa', 'Revisa tu correo, código de una amiga e Inicio en pausa · tableros nuevos');
