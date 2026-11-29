// Password recovery and the pages a link opens without a session: create the password (activation and reset), their dead
// links and the email-change link. Copy: packages/mobile-core/src/auth/recovery-request-screen.tsx, password-link-screen.tsx,
// auth-parts.tsx, request-limit-copy.ts and account/email-change-link-screen.tsx.
const { h } = require('../../kit/base.cjs');
const P = require('../../kit/parts.cjs');
const S = require('../../kit/states.cjs');
const B = require('./10-acceso-0-base.cjs');

const { A } = B;
const SEC = 'Acceso · contraseña y enlaces';
const MAIL = 'gilian@ejemplo.com';
const bd = (file, title, html, covers) => B.board(file, title, html, SEC, covers);
const toLogin = P.btn('Ir a iniciar sesión', { href: A.login });
const backToLogin = P.link('Volver a iniciar sesión', { href: A.login });

// --- Recuperar contraseña ---------------------------------------------------------------------------------------------------
// recover({ value, error, before, after, off }) — the wait notice goes over the field and the server failure under it, as in the code.
const recover = (o = {}) => B.form({ title: 'Recuperar contraseña', back: 'Iniciar sesión', backHref: A.login, body: [S.para('Te enviaremos un enlace para restablecer tu contraseña.'), o.before,
  B.fld({ label: 'Correo electrónico', value: o.value, hint: 'Ej.: tu@correo.com', error: o.error }), o.after, h('div', 'height:2px'), P.btn('Enviar enlace', o.off ? { kind: 'off' } : { href: A.enviado }), o.off && backToLogin] });
const recoverSent = B.outcome({ title: 'Recuperar contraseña', back: 'Iniciar sesión', backHref: A.login, icon: 'check', own: 'Revisa tu correo', lines: [`Si hay una cuenta con ${MAIL}, te enviamos un enlace para restablecer tu contraseña.`],
  small: ['El enlace vence en 30 minutos. Si no llega, revisa tu carpeta de spam.'], actions: [backToLogin] });

// --- Crea tu contraseña (activation) / Crea una contraseña nueva (reset) ------------------------------------------------------
const KIND = { activar: ['Activar cuenta', 'Crea tu contraseña', 'Elegir tu contraseña activa tu cuenta y confirma tu correo. Luego inicias sesión con ella.', 'Activar cuenta'], restablecer: ['Restablecer contraseña', 'Crea una contraseña nueva', 'Elige una contraseña nueva para tu cuenta.', 'Guardar contraseña'] };
// password(kind, { pass, again, errors, alert }) — the button is always on; a tap marks what is missing.
const password = (kind, o = {}) => { const [eyebrow, title, text, action] = KIND[kind]; const e = o.errors || [];
  return B.form({ brand: true, eyebrow, title, body: [S.para(text), o.alert && B.alerta(o.alert), B.fld({ label: 'Contraseña nueva', value: o.pass, placeholder: 'Mínimo 8 caracteres', secret: true, error: e[0] }),
    B.fld({ label: 'Confirmar contraseña', value: o.again, placeholder: 'Repite la contraseña', secret: true, error: e[1] }), h('div', 'height:2px'), P.btn(action, { href: kind === 'activar' ? 'C21b-cuenta-activada.dc.html' : A.inicio })] }); };
const checking = B.form({ brand: true, title: 'Comprobando enlace', body: [S.para('Estamos comprobando tu enlace seguro.'), h('div', { style: 'display:flex;flex-direction:column;gap:14px;margin-top:6px', role: 'status', 'aria-label': 'Cargando', 'data-c': 'cargando' },
  S.bone(130, 14), S.bone('100%', 52, 14), S.bone(150, 14), S.bone('100%', 52, 14), B.boneBtn())] });
const dead = (title, line, actions, brand) => B.outcome({ brand, title, icon: 'clock', lines: [line], actions });

module.exports = [
  bd(A.recuperar, 'C20 · Recuperar contraseña', recover()),
  bd('C20a-recuperar-correo-no-valido.dc.html', 'C20a · Recuperar contraseña · correo no válido', recover({ value: 'gilian.ejemplo.com', error: 'Escribe un correo electrónico válido.' }), ['CP-A-25']),
  bd('C20c-recuperar-error-del-servidor.dc.html', 'C20c · Recuperar contraseña · no pudimos enviar el enlace', recover({ value: MAIL, after: B.alerta('No pudimos enviar el enlace. Inténtalo de nuevo.') }), ['CP-A-26']),
  bd(A.enviado, 'C20b · Recuperar contraseña · enviado', recoverSent),
  bd('C20l-recuperar-limite.dc.html', 'C20l · Recuperar contraseña · demasiadas solicitudes', recover({ value: MAIL, off: true, before: B.espera('Demasiadas solicitudes. Intenta de nuevo en un momento; si ya recibiste un enlace, sigue sirviendo.', 'Podrás pedirlo en') })),
  bd('C21a-comprobando-enlace.dc.html', 'C21a · Enlace de contraseña · comprobando el enlace', checking, ['CP-A-27']),
  bd('C21-crear-contrasena.dc.html', 'C21 · Crea tu contraseña (activar cuenta)', password('activar')),
  bd('C21f-crear-contrasena-campos-por-revisar.dc.html', 'C21f · Crea tu contraseña · campos por revisar', password('activar', { pass: 1, errors: ['Mínimo 8 caracteres.', 'Repite la contraseña.'] }), ['CP-A-28']),
  bd('C21g-crear-contrasena-nueva-no-coinciden.dc.html', 'C21g · Crea una contraseña nueva · las contraseñas no coinciden', password('restablecer', { pass: 1, again: 1, errors: [null, 'Las contraseñas no coinciden.'] }), ['CP-A-28']),
  bd('C21h-crear-contrasena-error-del-servidor.dc.html', 'C21h · Crea tu contraseña · no pudimos guardarla', password('activar', { pass: 1, again: 1, alert: 'No pudimos guardar la contraseña. Inténtalo de nuevo.' }), ['CP-A-29']),
  bd('C21b-cuenta-activada.dc.html', 'C21b · Tu cuenta está activa', B.outcome({ brand: true, title: 'Tu cuenta está activa', icon: 'check', lines: ['Tu correo quedó verificado. Inicia sesión con tu correo y la contraseña que acabas de crear.'], actions: [toLogin] })),
  bd('C21c-enlace-vencido.dc.html', 'C21c · Este enlace ya no es válido', dead('Este enlace ya no es válido', 'Las invitaciones vencen a los 7 días y sirven una sola vez. Pide en el estudio que te envíen una nueva.', [toLogin])),
  bd('C21d-invitacion-eliminada.dc.html', 'C21d · Esta invitación ya no está activa', dead('Esta invitación ya no está activa', 'Pasaron 30 días sin activarla, así que se eliminó. Para tener una cuenta, el estudio tiene que crear una invitación nueva.', [toLogin])),
  bd('C21e-enlace-vencido-restablecer.dc.html', 'C21e · Este enlace ya no es válido (restablecer)', dead('Este enlace ya no es válido', 'Los enlaces para restablecer la contraseña vencen a los 30 minutos y sirven una sola vez. Pide uno nuevo.', [P.btn('Pedir un enlace nuevo', { href: A.recuperar }), backToLogin])),
  bd('C21r-crear-contrasena-nueva.dc.html', 'C21r · Crea una contraseña nueva (restablecer)', password('restablecer')),
  bd('C26-cambio-de-correo-enlace.dc.html', 'C26 · Enlace de cambio de correo', B.outcome({ brand: true, title: 'Tu correo cambió', icon: 'check', lines: ['Desde ahora inicia sesión con tu correo nuevo.'], actions: [P.btn('Continuar', { href: A.inicio })] })),
];
