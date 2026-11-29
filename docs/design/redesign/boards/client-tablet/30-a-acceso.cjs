// Client tablet, part 2 · the access pages: sign-up, «Revisa tu correo», «Cambiar correo», the links (verified email, email change,
// account activated) and the two sign-in states without the form.
// 01Tb (CT-A-8) · registration-screen.tsx:179: AuthenticationScreen with `topBar` → TabletAuthScreen: the back disc on the ground, the
//   sheet holds «Crea tu cuenta», every field, «¿Cómo nos conociste?», the referral row and the actions («Crear cuenta», «¿Ya tienes una
//   cuenta? Inicia sesión»). The sheet is taller than the screen: drawn at rest, the logo at its minimum place and the form running past
//   the foot (the page scrolls as one, so the button comes into view with the form). Copy and sample as the phone board C01b.
// 01Tc (CT-A-9) · pending-registration-screens.tsx:175: the mail disc, «Revisa tu correo», the address and the line (centred, as the
//   code), then «Iniciar sesión», «Reenviar correo» and «¿Correo equivocado? Ver opciones».
// 01Tm (CT-A-10) · pending-registration-screens.tsx:284: the back disc, «Cambiar correo», the line, the field, «Enviar enlace», «Volver».
// 01Tk (CT-A-11) · verify-email-screen.tsx:96 uses StatusLayout, not the sheet: the check on its white disc and «Correo verificado» on
//   the ground, the line and «Ir a iniciar sesión» in the 480 column.
// 26T (CT-A-12) · email-change-link-screen.tsx:97: the sheet with the check disc, «Tu correo cambió», the line and «Continuar».
// 21Tb (CT-A-31) · password-link-screen.tsx:168: the sheet with the check disc, «Tu cuenta está activa», the line, «Ir a iniciar sesión».
// 01Tw (CT-A-14) · login-screen.tsx:263: the 380 pt logo (min(70 % of the width, 380)) and the sign-in sheet with BiometricWelcome:
//   «Hola de nuevo», «Entrar con Face ID», «Usar otra cuenta», no form. A sign-in page: no system header (as 01T).
// 01Tf (CT-A-15) · login-screen.tsx:172: while the automatic prompt is up (`autoPrompting`) the sheet is not drawn: the logo alone on
//   the ground and the system's Face ID window, drawn as a neutral block (it is not the app's), as on the phone board C01f.
const Z = require('./30-0-piezas.cjs');
const B = require('../client-phone/10-acceso-0-base.cjs');
const { SOMBRA } = require('../../kit/base.cjs');
const { P, S, C, h, tx, icon, screen, W, H, hoja, titulo, acciones, disco, estado, bare } = Z;

const L = { login: '01T-iniciar-sesion.dc.html', registro: '01Tb-crea-tu-cuenta.dc.html', revisa: '01Tc-revisa-tu-correo.dc.html', cambiar: '01Tm-cambiar-correo.dc.html', inicio: '02T-inicio.dc.html' };
const MAIL = 'gilian@ejemplo.com';

// --- 01Tb · Crea tu cuenta (the phone board C01b's form, composed again: 10-acceso-b exports only its boards) ------------------------
const CHANNELS = ['Instagram', 'TikTok', 'Facebook', 'Google', 'Recomendación de una amiga', 'Una instructora', 'Pasé por el estudio', 'Otro'];
const chip = (text, on) => h('a', { style: `display:inline-flex;align-items:center;min-height:44px;padding:0 14px;box-sizing:border-box;border-radius:999px;text-decoration:none;${on ? `background:${C.r600};color:${C.blanco};border:1px solid ${C.r600}` : `background:${C.blanco};color:${C.r600};border:1px solid ${C.r400}`}`, href: '#', role: 'radio', 'aria-checked': on ? 'true' : undefined, 'data-sel': on ? '1' : undefined }, tx('pastilla', text));
const canal = (on) => h('div', { style: 'display:flex;flex-direction:column;gap:6px', 'data-c': 'campo', role: 'radiogroup', 'aria-label': '¿Cómo nos conociste?' }, tx('compacto-600', '¿Cómo nos conociste?'),
  h('div', 'display:flex;flex-wrap:wrap;gap:6px', CHANNELS.map((c, i) => chip(c, i === on))));
const referido = h('a', { style: `display:flex;align-items:center;gap:12px;min-height:44px;color:${C.r600};text-decoration:none`, href: '#', 'aria-expanded': 'false' }, tx('titulo-fila', '¿Tienes un código de referido?', 'flex:1'), icon('down', 18));
const registro = hoja([titulo('Crea tu cuenta'),
  B.fld({ label: 'Nombre', value: 'Gilian Tejada', hint: 'Ej.: Lucía Mendoza' }), B.fld({ label: 'Correo electrónico', value: MAIL, hint: 'Ej.: tu@correo.com' }), B.tel({ value: '62300013' }),
  B.fld({ label: 'Contraseña', value: 1, secret: true, hint: 'Mínimo 8 caracteres' }), B.fld({ label: 'Confirmar contraseña', value: 1, secret: true }), canal(0), referido,
  acciones([P.btn('Crear cuenta', { href: L.revisa }), B.prompt('¿Ya tienes una cuenta?', 'Inicia sesión', L.login)])], { back: 'Iniciar sesión', backHref: L.login, logoMin: 120 });

// --- 01Tc · Revisa tu correo -------------------------------------------------------------------------------------------------------
const centro = (style, text) => tx(style, text, 'text-align:center');
const revisa = hoja([disco('mail'), titulo('Revisa tu correo'), h('div', 'display:flex;flex-direction:column;gap:2px', centro('cuerpo', 'Te enviamos un enlace a'), centro('titulo-fila', MAIL)),
  centro('cuerpo', 'Ábrelo para activar tu cuenta y después inicia sesión.'),
  acciones([P.btn('Iniciar sesión', { href: L.login }), P.btn('Reenviar correo', { kind: 'outline' }), P.link('¿Correo equivocado? Ver opciones')])]);

// --- 01Tm · Cambiar correo ---------------------------------------------------------------------------------------------------------
const cambiar = hoja([titulo('Cambiar correo'), S.para('Escribe el correo correcto y te enviamos un enlace nuevo.'), B.fld({ label: 'Correo electrónico', value: MAIL }),
  h('div', 'height:2px'), P.btn('Enviar enlace', { href: L.revisa }), P.link('Volver', { href: L.revisa })], { back: 'Revisa tu correo', backHref: L.revisa });

// --- 01Tk · Correo verificado (StatusLayout) ------------------------------------------------------------------------------------------
const verificado = estado({ icon: 'check', title: 'Correo verificado', note: 'Tu cuenta está lista. Ahora puedes iniciar sesión.', actions: P.btn('Ir a iniciar sesión', { href: L.login }) });

// --- 26T, 21Tb · the outcome sheets ------------------------------------------------------------------------------------------------------
const resultado = (title, line, action) => hoja([disco('check'), titulo(title), S.para(line), acciones(action)]);
const cambioCorreo = resultado('Tu correo cambió', 'Desde ahora inicia sesión con tu correo nuevo.', P.btn('Continuar', { href: L.inicio }));
const activa = resultado('Tu cuenta está activa', 'Tu correo quedó verificado. Inicia sesión con tu correo y la contraseña que acabas de crear.', P.btn('Ir a iniciar sesión', { href: L.login }));

// --- 01Tw, 01Tf · sign-in without the form -------------------------------------------------------------------------------------------
const hola = hoja([B.h1('Hola de nuevo'), h('div', 'height:2px'), P.btn('Entrar con Face ID', { icon: 'face', href: L.inicio }), P.btn('Usar otra cuenta', { kind: 'outline', href: L.login })], { logoW: 380 });
const faceId = h('div', { style: `position:absolute;left:50%;top:800px;width:170px;height:170px;margin-left:-85px;border-radius:32px;background:${C.blanco};box-shadow:${SOMBRA.flotante};display:flex;align-items:center;justify-content:center;color:${C.r600}`, 'aria-hidden': 'true', 'data-c': 'aviso-del-sistema' }, icon('face', 72));
const automatico = bare(screen({ w: W, h: H, gap: 0, deco: 'none', over: faceId, body: h('div', 'flex:1;display:flex;align-items:center;justify-content:center', h('img', { src: 'emma-logo.png', alt: 'Emma Pilates Studio', style: 'width:380px' })) }));

const board = Z.M.board('Clientas en tablet · acceso sin sesión');
module.exports = [
  board('01Tb-crea-tu-cuenta.dc.html', '01Tb · Crea tu cuenta', registro, { covers: ['CT-A-8'] }),
  board('01Tc-revisa-tu-correo.dc.html', '01Tc · Revisa tu correo (registro)', revisa, { covers: ['CT-A-9'] }),
  board('01Tm-cambiar-correo.dc.html', '01Tm · Cambiar correo (registro)', cambiar, { covers: ['CT-A-10'] }),
  board('01Tk-correo-verificado.dc.html', '01Tk · Correo verificado (enlace)', verificado, { covers: ['CT-A-11'] }),
  board('26T-cambio-de-correo-enlace.dc.html', '26T · Enlace de cambio de correo', cambioCorreo, { covers: ['CT-A-12'] }),
  board('21Tb-cuenta-activada.dc.html', '21Tb · Tu cuenta está activa', activa, { covers: ['CT-A-31'] }),
  board('01Tw-hola-de-nuevo.dc.html', '01Tw · Iniciar sesión · «Hola de nuevo» con Face ID', hola, { covers: ['CT-A-14'] }),
  board('01Tf-iniciar-sesion-face-id.dc.html', '01Tf · Iniciar sesión · aviso automático de Face ID (solo el logo y el aviso del sistema)', automatico, { covers: ['CT-A-15'] }),
];
