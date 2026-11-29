// Shared pieces of the access flow of the client app on a phone (sign-in, sign-up, email and password links, invite page).
// It exports no boards: the list is empty and the helpers hang from it, so build.cjs and coverage.cjs can load it like any module.
// Copy follows packages/mobile-core/src/auth; the field errors of «Crea tu cuenta» drop the code's leading «!» because the
// system's field error already carries the alert icon (rule 27).
const { C, SOMBRA, RADIO, h, tx, icon } = require('../../kit/base.cjs');
const { screen } = require('../../kit/shell.cjs');
const P = require('../../kit/parts.cjs');
const S = require('../../kit/states.cjs');
const { F } = require('./00-referencia.cjs');

const A = {
  login: F.login, bio: F.bio, inicio: F.inicio,
  registro: 'C01b-registrate.dc.html', revisa: 'C01c-revisa-tu-correo.dc.html', opciones: 'C01o-revisa-tu-correo-opciones.dc.html',
  cancelar: 'C01x-cancelar-registro.dc.html', cambiar: 'C01m-cambiar-correo.dc.html', recuperar: 'C20-recuperar-contrasena.dc.html',
  enviado: 'C20b-recuperar-enviado.dc.html', pais: 'C01b9-registrate-elige-el-pais.dc.html',
};
const board = (file, title, html, section, covers) => ({ file, title, w: 390, h: 844, html, section, ...(covers ? { covers } : {}) });
const bare = (html) => html.replace('data-c="pantalla"', 'data-c="pantalla" data-sin-encabezado="1"');

// --- sign-in layout: the logo on the ground, the form in a white sheet anchored to the bottom (as C01h) ---------------
const logo = (w = 250) => h('div', 'flex:1;display:flex;align-items:center;justify-content:center;min-height:96px', h('img', { src: 'emma-logo.png', alt: 'Emma Pilates Studio', style: `width:${w}px` }));
const sheetBox = (kids) => h('div', { style: `margin:0 -16px -34px;padding:26px 20px 40px;background:${C.blanco};border-radius:28px 28px 0 0;box-shadow:${SOMBRA.flotante};display:flex;flex-direction:column;gap:14px`, 'data-c': 'hoja-de-acceso' }, kids);
// auth(kids, { over, logoW }) — kids null draws the bare logo (the launch waiting for the system's biometric prompt).
const auth = (kids, o = {}) => bare(screen({ gap: 0, over: o.over, body: [logo(o.logoW), kids && sheetBox(kids)] }));
const h1 = (text, style = 'titulo-seccion') => tx(style, text, '', { tag: 'h1', attrs: { style: `${require('../../kit/base.cjs').T[style]}margin:0;text-align:center` } });
const prompt = (question, action, href) => h('div', 'display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:0 6px;min-height:44px', tx('compacto', question), h('a', { style: `color:${C.r600};display:inline-flex;align-items:center;min-height:44px`, href: href || '#' }, tx('enlace', action)));
// The small logo of the pages a link opens without a session (the code's wordmark).
const marca = () => h('img', { src: 'emma-logo.png', alt: 'Emma Pilates Studio', style: 'width:132px;align-self:flex-start;margin:-6px 0 2px -6px' });

// --- form pieces ----------------------------------------------------------------------------------------------------
const box = (o) => `display:flex;align-items:center;gap:10px;min-height:52px;padding:0 14px;box-sizing:border-box;border-radius:${RADIO.celda}px;background:${C.blanco};border:${o.error ? `2px solid ${C.destructivo}` : o.focus ? `2px solid ${C.r600}` : `1px solid ${C.r400}`}`;
const fieldError = (text) => h('span', { style: `display:flex;align-items:flex-start;gap:6px;color:${C.destructivo}`, role: 'alert' }, icon('alert', 16, 'currentColor', 'margin-top:1px'), tx('secundario', text));
const caret = h('span', { style: `width:2px;height:22px;background:${C.r600};margin:0 -8px 0 -2px;flex-shrink:0`, 'aria-hidden': 'true' });
// fld({ label, value, placeholder, secret, hint, error, focus }) — as the kit's field, in the code's order: the hint stays and the error goes under it.
const fld = (o) => h('label', { style: 'display:flex;flex-direction:column;gap:6px', 'data-c': 'campo' }, tx('compacto-600', o.label),
  h('span', box(o), o.focus && !o.value && caret, tx('cuerpo', o.secret && o.value ? '••••••••••' : o.value || o.placeholder || '', `min-width:0;${o.focus && o.value ? '' : 'flex:1;'}${!o.value && o.placeholder ? 'font-style:italic;' : ''}`), o.focus && o.value && [caret, h('span', 'flex:1')], o.secret && h('span', { style: 'display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;margin-right:-12px', role: 'img', 'aria-label': 'Mostrar contraseña' }, icon('eye', 20))),
  o.hint && tx('secundario', o.hint), o.error && fieldError(o.error));
// The phone field: country prefix (opens «Elige el país»), then the digits. The error replaces the helper line, as in the code.
const tel = (o = {}) => h('label', { style: 'display:flex;flex-direction:column;gap:6px', 'data-c': 'campo' }, tx('compacto-600', 'Celular'),
  h('span', box(o), h('a', { style: `display:inline-flex;align-items:center;gap:6px;min-height:44px;color:${C.r600};text-decoration:none;padding-right:10px;border-right:1px solid ${C.r200}`, href: A.pais, 'aria-label': 'País: Bolivia, +591' }, tx('destacado', '🇧🇴'), tx('cuerpo', '+591'), icon('down', 16)),
    tx('cuerpo', o.value || '8 dígitos', `flex:1;min-width:0;${o.value ? '' : 'font-style:italic;'}`)),
  o.error ? fieldError(o.error) : tx('secundario', 'Te escribimos por WhatsApp si hace falta.'));
// A notice inside a form. On the white sheet it rides on rosa 50; on the ground it is the kit's white strip.
const aviso = (ic, html, o = {}) => h('div', { style: `display:flex;align-items:flex-start;gap:10px;padding:12px 14px;border-radius:${RADIO.celda}px;background:${o.hoja ? C.r50 : C.blanco};border:1px solid ${o.danger ? C.destructivo : C.r200};color:${o.danger ? C.destructivo : C.r600}`, 'data-c': 'aviso', role: o.danger ? 'alert' : 'status' }, icon(ic, 18, 'currentColor', 'margin-top:2px'),
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px', o.title && tx('titulo-fila', o.title), tx('cuerpo', html, '', { raw: true }), o.more));
const alerta = (text, o = {}) => aviso('alert', S.esc(text), { danger: true, ...o });
// The server's wait with its countdown: the time is the sentence's key datum, in weight.
const espera = (message, label, o = {}) => aviso('clock', S.esc(message), { ...o, more: tx('cuerpo', `${S.esc(label)} ${tx('titulo-fila', o.time || '0:30')}.`, '', { raw: true }) });
// A neutral keyboard: only its place and height, no keys.
const teclado = () => h('div', { style: `position:absolute;left:0;right:0;bottom:0;height:291px;background:${C.r100};border-radius:18px 18px 0 0;border-top:1px solid ${C.r200};box-sizing:border-box`, 'aria-hidden': 'true', 'data-c': 'teclado' });
// An outcome under the header: icon on a disc, optional own title, the sentences.
const resultado = (o) => P.card([h('span', `width:56px;height:56px;border-radius:28px;background:${C.r100};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0`, icon(o.icon, 28)),
  o.title && tx('titulo-bloque', o.title), o.body, (o.lines || []).map((l) => S.para(l)), (o.small || []).map((l) => S.para(l, 'secundario'))], 'display:flex;flex-direction:column;align-items:flex-start;gap:10px;padding:18px 18px 20px', { 'data-c': 'resultado' });
// form({ title, back, backHref, body, scroll, end, below, over, keyboard, brand, gap }) — a form screen. scroll shifts the form up as if
// scrolled; end anchors its last block to the bottom (above the keyboard when there is one), below pushes that end under the fold.
// Long forms carry small text down to the bottom edge, so their ground keeps only the top-right blob (rule 7); a scrolled form
// passes under a strip of ground that keeps the status bar zone clear (rule 4).
const FORM_BG = `background-color:${C.r50};background-image:radial-gradient(242px 169px at 100% 0,rgba(231,204,191,.95),rgba(231,204,191,0) 72%);`;
const tope = () => h('div', { style: `position:absolute;left:0;right:0;top:0;height:60px;background:linear-gradient(${C.r50} 82%,rgba(254,246,242,0))`, 'aria-hidden': 'true' });
const form = (o) => { const moved = o.scroll || o.end;
  return screen({ gap: 0, bg: moved ? `background-color:${C.r50};` : FORM_BG, deco: moved || o.back || o.brand || o.title.length > 18 ? 'none' : undefined, over: [moved && tope(), o.keyboard && teclado(), o.over], body: h('div', `display:flex;flex-direction:column;gap:${o.gap ?? 12}px;${o.end ? `position:absolute;left:16px;right:16px;bottom:${(o.keyboard ? 303 : 34) - (o.below || 0)}px` : `margin-top:-${o.scroll || 0}px`}`,
    o.brand && marca(), o.eyebrow && tx('etiqueta', o.eyebrow), P.title(o.title, { back: o.back, href: o.backHref }), o.body) }); };

// The branch of the ground is left out where a long title, a back control or the form's text would run over it.
// outcome({ brand, title, back, backHref, icon, own, lines, small, body, after, actions, over }) — a page that says how something ended:
// the system header, the outcome card, then what the code stacks under it and the actions.
const outcome = (o) => screen({ over: o.over, deco: o.back || o.brand || o.title.length > 18 ? 'none' : undefined, body: [o.brand && marca(), P.title(o.title, { back: o.back, href: o.backHref }), resultado({ icon: o.icon, title: o.own, lines: o.lines, small: o.small, body: o.body }), o.after, o.actions && h('div', 'display:flex;flex-direction:column;gap:8px;margin-top:4px', o.actions)] });
// The shape of a button while the page still loads.
const boneBtn = () => S.bone('100%', 52, RADIO.boton);

// --- the home behind the sheets that open over it (same composition as C02) -------------------------------------------
const inicioBody = [P.topHome({ date: 'Viernes 27 de noviembre', bell: '3', initials: 'GT', bellHref: '#', avatarHref: F.perfil }), P.greeting('Hola, Gilian'),
  P.hero({ ey: 'Tu próxima clase · lun 30', title: '09:00 · Mat Pilates', lines: [['pin', 'Achumani · Daniela Ortiz']], fig: 'cobra_w.png', figO: { w: 200, bottom: 54, right: -46 }, pill: 'En 3 días', link: 'Ver mi reserva', linkHref: F.reservas }),
  P.btn('Reservar otra clase', { href: F.reservar }), P.planCard({ n: 35, of: 36, name: 'Trimestral 36 clases', lines: ['Esta semana te quedan 4', 'Vence el mié 24 feb'], href: '#' }),
  P.sec('Accesos rápidos'), P.tiles([{ icon: 'leaf', label: 'Evaluación nutricional' }, { icon: 'heart', label: 'Invita a una amiga' }])];
const inicio = (over) => screen({ tabs: P.TABS.client, on: 0, body: inicioBody, over });

module.exports = [];
Object.assign(module.exports, { A, board, bare, logo, sheetBox, auth, h1, prompt, marca, fld, tel, aviso, alerta, espera, teclado, resultado, form, outcome, boneBtn, inicio, fieldError });
