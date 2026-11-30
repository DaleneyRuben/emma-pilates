// Staff password recovery and the pages the activation and reset links open without a session.
// Copy: packages/mobile-core/src/auth/recovery-request-screen.tsx (teamAccess: the capsule and «Ej.: tu@emmapilates.bo»),
// request-limit-copy.ts, password-link-screen.tsx (audience «staff»: administración, outcomes inside the card, centred).
const D = require('./10-acceso-0-base.cjs');

const { B, A, MAIL, P, S, h, tx } = D;
const board = D.X.board('Acceso · contraseña y enlaces');
const toLogin = (kind) => P.btn('Ir a iniciar sesión', { kind, href: A.login });
const backToLogin = () => P.link('Volver a iniciar sesión', { href: A.login });

// --- Recuperar contraseña ---------------------------------------------------------------------------------------------------------------
// recover({ value, error, before, failure, off }) — the wait goes over the field; the send failure is a plain sentence under it
// (the code draws no icon there); while the wait runs the button is off and the way back to sign-in appears.
const recover = (o = {}) => D.recuperar([S.para('Te enviaremos un enlace para restablecer tu contraseña.'), o.before,
  B.fld({ label: 'Correo electrónico', value: o.value, hint: 'Ej.: tu@emmapilates.bo', error: o.error }),
  o.failure && tx('cuerpo', o.failure, '', { attrs: { role: 'alert' } }), h('div', 'height:2px'), P.btn('Enviar enlace', o.off ? { kind: 'off' } : { href: A.enviado }), o.off && backToLogin()]);
// Sent: the bar keeps «Recuperar contraseña»; the outcome, its two sentences and the way back sit in one card, centred.
const sent = D.X.screen({ deco: 'none', body: [P.title('Recuperar contraseña', { back: 'Iniciar sesión', href: A.login }),
  P.card([D.disco('check'), D.B.h1('Revisa tu correo'), D.centro(`Si hay una cuenta con ${MAIL}, te enviamos un enlace para restablecer tu contraseña.`),
    D.centro('El enlace vence en 30 minutos. Si no llega, revisa tu carpeta de spam.', 'secundario'), backToLogin()], 'display:flex;flex-direction:column;align-items:center;gap:12px;padding:24px 18px 8px', { 'data-c': 'resultado' })] });

// --- the link's page ----------------------------------------------------------------------------------------------------------------------
// While the link is checked the sheet says so and keeps the shape of the form that follows.
const checking = D.auth([D.h1('Comprobando enlace'), S.para('Estamos comprobando tu enlace seguro.'), h('div', { style: 'display:flex;flex-direction:column;gap:14px;margin-top:4px', role: 'status', 'aria-label': 'Cargando', 'data-c': 'cargando' },
  S.bone(130, 14), S.bone('100%', 52, 14), S.bone(150, 14), S.bone('100%', 52, 14), B.boneBtn())], { capsule: false });
const expiredInvite = 'Las invitaciones vencen a los 7 días y sirven una sola vez. Pide a administración que te envíe una nueva.';
const removedInvite = 'Pasaron 30 días sin activarla, así que se eliminó. Para tener una cuenta, administración tiene que crear una invitación nueva.';
const expiredReset = 'Los enlaces para restablecer la contraseña vencen a los 30 minutos y sirven una sola vez. Pide uno nuevo.';

module.exports = [
  board(A.recuperar, 'A04 · Recuperar contraseña', recover()),
  board('E-A04a.dc.html', 'A04a · Recuperar contraseña · correo no válido', recover({ value: 'daniela.ejemplo.com', error: 'Escribe un correo electrónico válido.' }), ['EP-A-9']),
  board('E-A04b.dc.html', 'A04b · Recuperar contraseña · demasiadas solicitudes', recover({ value: MAIL, off: true, before: B.espera('Demasiadas solicitudes. Intenta de nuevo en un momento; si ya recibiste un enlace, sigue sirviendo.', 'Podrás pedirlo en', { time: '0:45' }) }), ['EP-A-10']),
  board('E-A04c.dc.html', 'A04c · Recuperar contraseña · no pudimos enviar el enlace', recover({ value: MAIL, failure: 'No pudimos enviar el enlace. Inténtalo de nuevo.' }), ['EP-A-11']),
  board(A.enviado, 'A05 · Recuperar contraseña · revisa tu correo', sent),
  board('E-A06a.dc.html', 'A06a · Enlace de contraseña · comprobando el enlace', checking, ['EP-A-12']),
  board('E-A06.dc.html', 'A06 · Crear contraseña · activar cuenta', D.clave('activar')),
  board('E-A06b.dc.html', 'A06b · Restablecer contraseña · crea una contraseña nueva', D.clave('restablecer'), ['EP-A-14']),
  board('E-A06c.dc.html', 'A06c · Crear contraseña · campos por revisar', D.clave('activar', { pass: 1, errors: ['Mínimo 8 caracteres.', 'Repite la contraseña.'] }), ['EP-A-15']),
  board('E-A06d.dc.html', 'A06d · Restablecer contraseña · las contraseñas no coinciden', D.clave('restablecer', { pass: 1, again: 1, errors: [null, 'Las contraseñas no coinciden.'] }), ['EP-A-15']),
  board('E-A06e.dc.html', 'A06e · Crear contraseña · no pudimos guardarla', D.clave('activar', { pass: 1, again: 1, alert: 'No pudimos guardar la contraseña. Inténtalo de nuevo.' }), ['EP-A-16']),
  board('E-A07.dc.html', 'A07 · Crear contraseña · cuenta activa', D.salida({ icon: 'check', title: 'Tu cuenta está activa', lines: ['Tu correo quedó verificado. Inicia sesión con tu correo y la contraseña que acabas de crear.'], actions: [toLogin()] })),
  board('E-A08.dc.html', 'A08 · Crear contraseña · invitación vencida', D.salida({ icon: 'clock', title: 'Este enlace ya no es válido', lines: [expiredInvite], actions: [toLogin()] })),
  board('E-A08a.dc.html', 'A08a · Crear contraseña · invitación eliminada tras 30 días', D.salida({ icon: 'clock', title: 'Esta invitación ya no está activa', lines: [removedInvite], actions: [toLogin()] }), ['EP-A-13']),
  board('E-A09.dc.html', 'A09 · Restablecer contraseña · enlace vencido', D.salida({ icon: 'clock', title: 'Este enlace ya no es válido', lines: [expiredReset], actions: [P.btn('Pedir un enlace nuevo', { href: A.recuperar }), backToLogin()] })),
];
