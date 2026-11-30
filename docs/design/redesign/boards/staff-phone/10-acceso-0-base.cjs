// Shared pieces of the staff access boards on a phone (10-acceso-*.cjs): sign-in, biometrics, recovery, the password and
// email-change links, and the states every screen shares. It exports no boards.
// The layout is the approved staff sign-in (E-A14, E-A15 in 00-referencia.cjs): the logo with «Acceso del equipo» on the ground
// and the white sheet anchored to the bottom. Every staff page that opens without a session (the code's band with the wordmark
// and its white card, auth-layout.tsx) takes that same layout; the code names the team capsule only on sign-in and recovery.
// Form pieces come from the client's access boards (client-phone/10-acceso-0-base.cjs): the field, its error, the form alert
// and the wait notice are the same mobile-core components in both apps.
const X = require('./05-referencia-0-piezas.cjs');
const B = require('../client-phone/10-acceso-0-base.cjs');

const { P, S, C, T, h, tx, icon, screen } = X;
const A = { login: 'E-A14.dc.html', escrito: 'E-A01.dc.html', bio: 'E-A15.dc.html', recuperar: 'E-A04.dc.html', enviado: 'E-A05.dc.html', agenda: 'E-I01.dc.html' };
const MAIL = 'daniela@ejemplo.com';

// --- the sign-in layout --------------------------------------------------------------------------------------------------------------
// The logo (and the team capsule where the code draws it) fills what the sheet leaves free.
const marca = (o = {}) => h('div', `flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;min-height:${o.min ?? 0}px`,
  h('img', { src: 'emma-logo.png', alt: 'Emma Pilates Studio', style: `width:${o.logoW || 250}px` }), o.capsule !== false && X.role('Acceso del equipo'));
// auth(kids, { capsule, over, logoW, min }) — kids null draws the bare logo (the launch waiting for the system's biometric prompt).
const auth = (kids, o = {}) => B.bare(screen({ gap: 0, over: o.over, body: [marca(o), kids && B.sheetBox(kids)] }));
const h1 = (text) => h('h1', `${T['titulo-seccion']}margin:0`, text);
const centro = (text, style = 'cuerpo') => S.para(text, style, 'text-align:center');

// --- the outcome of a link, in the sheet -----------------------------------------------------------------------------------------------
// The code's OutcomeDisc carries five glyphs; the kit has check, clock and mail. «at» and «blocked» are drawn here in the kit's stroke.
const svg = (d) => `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0">${d}</svg>`;
const GLIFO = { at: svg('<circle cx="12" cy="12" r="3.5"/><path d="M15.5 12v1.5a2.5 2.5 0 0 0 5 0V12a8.5 8.5 0 1 0-3.3 6.7"/>'), blocked: svg('<circle cx="12" cy="12" r="8.5"/><path d="M6 18L18 6"/>') };
const disco = (ic) => h('span', `width:56px;height:56px;border-radius:28px;background:${C.r100};display:inline-flex;align-items:center;justify-content:center;align-self:center;flex-shrink:0`, GLIFO[ic] || icon(ic, 28));
// salida({ icon, title, lines, small, actions, capsule }) — staff outcomes keep disc, title, text and actions together, centred.
const salida = (o) => auth([disco(o.icon), B.h1(o.title), ...(o.lines || []).map((l) => centro(l)), ...(o.small || []).map((l) => centro(l, 'secundario')),
  o.actions && h('div', 'display:flex;flex-direction:column;gap:8px;margin-top:4px', o.actions)], { capsule: o.capsule ?? false });

// --- the form of a password link, in the sheet ---------------------------------------------------------------------------------------
const KIND = { activar: ['Activar cuenta', 'Crea tu contraseña', 'Elegir tu contraseña activa tu cuenta y confirma tu correo. Luego inicias sesión con ella.', 'Activar cuenta'],
  restablecer: ['Restablecer contraseña', 'Crea una contraseña nueva', 'Elige una contraseña nueva para tu cuenta.', 'Guardar contraseña'] };
// clave(kind, { pass, again, errors, alert }) — the button is always on; a tap marks what is missing under each field.
const clave = (kind, o = {}) => { const [eyebrow, title, text, action] = KIND[kind]; const e = o.errors || [];
  return auth([h('div', 'display:flex;flex-direction:column;gap:6px', tx('etiqueta', eyebrow), h1(title)), S.para(text), o.alert && B.alerta(o.alert, { hoja: true }),
    B.fld({ label: 'Contraseña nueva', value: o.pass, placeholder: 'Mínimo 8 caracteres', secret: true, error: e[0] }),
    B.fld({ label: 'Confirmar contraseña', value: o.again, placeholder: 'Repite la contraseña', secret: true, error: e[1] }), h('div', 'height:2px'),
    P.btn(action, { href: kind === 'activar' ? 'E-A07.dc.html' : A.agenda })], { capsule: false, logoW: o.logoW }); };

// --- recovery: a screen with the way back -------------------------------------------------------------------------------------------
// RecoveryRequestScreen: the bar names the screen and its way back; the team capsule sits at the start under the title.
const recuperar = (body) => B.form({ title: 'Recuperar contraseña', back: 'Iniciar sesión', backHref: A.login, body: [X.role('Acceso del equipo'), ...body] });

module.exports = [];
Object.assign(module.exports, { X, B, A, MAIL, marca, auth, h1, centro, disco, salida, clave, recuperar, P, S, C, h, tx, icon, screen });
