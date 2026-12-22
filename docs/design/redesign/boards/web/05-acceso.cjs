// Batch 11 · Acceso (apps/admin-web/src/auth/): sign in, recover, create the password, confirm the e-mail, no connection.
// The layout of the staff app's access (staff-phone/00-referencia.cjs, E-A14): the logo on the ground and the form on white. On the
// phone the form is a sheet rising from the foot; on the laptop it is a white card under the logo, in the middle of the page.
const W = require('./00-piezas.cjs');
const { P, S, C, SOMBRA, RADIO, h, tx, icon, page } = W;

const SECTION = 'Acceso';
const LOGIN = 'RW-acceso-login';
const logo = (wide) => h('img', { src: W.MARCA ? 'emma-logo-marca.png' : 'emma-logo.png', alt: 'Emma Pilates Studio', style: `width:${wide ? 260 : 220}px` });
// access(kids) → the page; o.center for a message without a form (icon, title, text, one action).
const access = (kids, o = {}) => (ctx) => (ctx.wide
  ? h('div', 'flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:28px;padding:72px 24px;min-height:900px;box-sizing:border-box',
    logo(true), h('div', { style: `width:460px;background:${C.blanco};border-radius:${RADIO.hoja}px;box-shadow:${SOMBRA.flotante};border:1px solid ${C.r100};padding:32px;box-sizing:border-box;display:flex;flex-direction:column;gap:14px;${o.center ? 'align-items:center;text-align:center' : ''}`, 'data-c': 'hoja-de-acceso' }, /data-c="enlace"[^>]*>(?:(?!<\/a>).)*<\/a>$/.test(W.R(kids, ctx)) ? W.pie(W.R(kids, ctx)) : W.R(kids, ctx)))
  : h('div', 'flex:1;display:flex;flex-direction:column;min-height:844px;margin:-22px -16px -34px',
    h('div', 'flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:40px 0 28px', logo(false)),
    h('div', { style: `padding:26px 20px 40px;background:${C.blanco};border-radius:28px 28px 0 0;box-shadow:${SOMBRA.flotante};display:flex;flex-direction:column;gap:14px;${o.center ? 'align-items:center;text-align:center' : ''}`, 'data-c': 'hoja-de-acceso' }, W.R(kids, ctx))));
const ttl = (t, sub) => [tx('titulo-seccion', t, '', { tag: 'h1', attrs: { style: `${W.T['titulo-seccion']}margin:0` } }), sub && tx('cuerpo', sub)];
const banner = (text, o = {}) => P.note(o.icon || (o.danger ? 'alert' : 'check'), text, { danger: o.danger });
const err = (text) => h('div', { style: `display:flex;align-items:flex-start;gap:8px;color:${C.destructivo}`, role: 'alert' }, icon('alert', 18, 'currentColor', 'margin-top:1px'), tx('compacto', text));
const forgot = P.link('¿Olvidaste tu contraseña?', { href: 'RW-acceso-recuperar.dc.html' });
const backLogin = (label = 'Volver a iniciar sesión') => P.link(label, { href: `${LOGIN}.dc.html` });
const solid = (text, o = {}) => (ctx) => P.btn(text, { ...o, small: W.MARCA && ctx.wide }); // P2: lower on the laptop
const status = (ic, title, text, action, o = {}) => [h('span', `width:64px;height:64px;border-radius:32px;background:${o.danger ? C.blanco : C.r100};${o.danger ? `border:1.5px solid ${C.destructivo};color:${C.destructivo};` : ''}display:inline-flex;align-items:center;justify-content:center`, icon(ic, 30)), title && tx('titulo-seccion', title), text && tx('cuerpo', text), action];
const spinner = h('span', { style: `width:36px;height:36px;border-radius:18px;border:3px solid ${C.r200};border-top-color:${C.r600};box-sizing:border-box`, role: 'status', 'aria-label': 'Cargando' });

// Sign in: e-mail, password, the solid button and the recovery link.
const login = (o = {}) => [ttl('Inicia sesión', 'Para Administración y Coordinación.'), o.banner,
  S.field({ label: 'Correo electrónico', value: o.mail, placeholder: 'Ej.: tu@correo.com', icon: 'mail', error: o.mailErr }),
  S.field({ label: 'Contraseña', value: o.pass, placeholder: '', icon: 'lock', right: 'eye', error: o.passErr }),
  o.error && err(o.error), o.wait && tx('compacto-600', o.wait),
  solid('Iniciar sesión', { kind: o.off ? 'off' : 'solid', busy: o.busy }), forgot];
const recover = (o = {}) => [ttl('Recupera tu contraseña', 'Te enviaremos un enlace para restablecer tu contraseña.'), o.banner,
  S.field({ label: 'Correo electrónico', value: o.mail, placeholder: 'Ej.: tu@correo.com', icon: 'mail', error: o.mailErr }), o.error && err(o.error), o.wait && tx('compacto-600', o.wait),
  solid('Enviar enlace', { kind: o.off ? 'off' : 'solid' }), backLogin()];
const create = (o = {}) => [ttl(o.reset ? 'Crea una contraseña nueva' : 'Crea tu contraseña', o.reset ? 'Elige una contraseña nueva para tu cuenta.' : 'Elegir tu contraseña activa tu cuenta y confirma tu correo.'),
  S.field({ label: 'Contraseña nueva', value: o.errors ? '••••' : o.filled ? '••••••••••' : '', icon: 'lock', right: 'eye', error: o.errors && 'Mínimo 8 caracteres.', hint: o.errors ? null : 'Mínimo 8 caracteres.' }),
  S.field({ label: 'Confirmar contraseña', value: o.errors ? '•••••' : o.filled ? '••••••••••' : '', icon: 'lock', right: 'eye', error: o.errors && 'Las contraseñas no coinciden.' }),
  o.error && err(o.error), solid('Guardar contraseña')];

const A = (id, title, kids, extra = {}) => page({ id, title: `Acceso · ${title}`, section: SECTION, lot: 11, bare: true, main: [access(kids, extra)], ...extra });
const cv = (...n) => n.map((x) => `W-A-${x}`);

module.exports = [
  ...A(LOGIN, 'iniciar sesión', login(), { phoneReplaces: ['RW-acceso-login-420.dc.html'] }),
  ...A('RW-acceso-login-errores', 'iniciar sesión · campos vacíos', login({ mailErr: 'Escribe un correo electrónico válido.', passErr: 'Escribe tu contraseña.' })),
  ...A('RW-acceso-login-incorrecta', 'iniciar sesión · correo o contraseña incorrectos', login({ mail: 'ana@example.com', pass: '••••••••••', error: 'El correo o la contraseña no son correctos.' })),
  ...A('RW-acceso-login-sesion-terminada', 'iniciar sesión · sesión terminada', login({ banner: banner('Tu sesión terminó. Vuelve a iniciar sesión.', { icon: 'info' }) }), { covers: cv(1) }),
  ...A('RW-acceso-login-cuenta-activa', 'iniciar sesión · cuenta activada', login({ banner: banner('Tu cuenta está activa. Inicia sesión con tu nueva contraseña.') }), { covers: cv(2) }),
  ...A('RW-acceso-login-contrasena-actualizada', 'iniciar sesión · contraseña actualizada', login({ banner: banner('Tu contraseña se actualizó. Inicia sesión con la nueva contraseña.') }), { covers: cv(3) }),
  ...A('RW-acceso-login-espera', 'iniciar sesión · demasiados intentos', login({ mail: 'ana@example.com', pass: '••••••••••', error: 'Demasiados intentos. Intenta de nuevo en un momento.', wait: 'Podrás intentarlo en 0:45.', off: true }), { covers: cv(4) }),
  ...A('RW-acceso-login-direccion', 'iniciar sesión · dirección no confiable', login({ mail: 'ana@example.com', pass: '••••••••••', error: 'No podemos iniciar sesión desde esta dirección. Abre el panel desde su enlace habitual.' }), { covers: cv(5) }),
  ...A('RW-acceso-login-fallo', 'iniciar sesión · no se pudo', login({ mail: 'ana@example.com', pass: '••••••••••', error: 'No pudimos iniciar sesión. Inténtalo de nuevo en unos minutos.' }), { covers: cv(6) }),
  ...A('RW-acceso-recuperar', 'recuperar contraseña', recover(), { phoneReplaces: ['RW-acceso-recuperar-420.dc.html'] }),
  ...A('RW-acceso-recuperar-correo', 'recuperar contraseña · correo no válido', recover({ mail: 'ana@example', mailErr: 'Escribe un correo electrónico válido.' }), { covers: cv(7) }),
  ...A('RW-acceso-recuperar-espera', 'recuperar contraseña · demasiadas solicitudes', recover({ mail: 'ana@example.com', error: 'Demasiadas solicitudes. Intenta de nuevo en un momento; si ya recibiste un enlace, sigue sirviendo.', wait: 'Podrás pedirlo en 1:30.', off: true }), { covers: cv(8) }),
  ...A('RW-acceso-recuperar-fallo', 'recuperar contraseña · no se pudo enviar', recover({ mail: 'ana@example.com', error: 'No pudimos enviar el enlace. Inténtalo de nuevo en unos minutos.' }), { covers: cv(9) }),
  ...A('RW-acceso-recuperar-enviado', 'recuperar contraseña · revisa tu correo', status('mail', 'Revisa tu correo', 'Si el correo corresponde a una cuenta, te enviamos un enlace para restablecer tu contraseña. El enlace vence en 30 minutos.', backLogin()), { center: true }),
  ...A('RW-acceso-crear', 'crear contraseña (invitación)', create(), { phoneReplaces: ['RW-acceso-crear-420.dc.html'] }),
  ...A('RW-acceso-crear-errores', 'crear contraseña · errores', create({ errors: true })),
  ...A('RW-acceso-crear-nueva', 'crear contraseña · recuperación', create({ reset: true }), { covers: cv(10) }),
  ...A('RW-acceso-crear-revisando', 'crear contraseña · revisando el enlace', [spinner, tx('cuerpo', 'Revisando el enlace…')], { center: true, covers: cv(11) }),
  ...A('RW-acceso-crear-revision-fallo', 'crear contraseña · no se pudo revisar el enlace', status('wifi', null, 'No pudimos revisar el enlace. Inténtalo de nuevo en unos minutos.', backLogin()), { center: true, covers: cv(12) }),
  ...A('RW-acceso-crear-invalido', 'crear contraseña · enlace no válido', status('alert', 'Este enlace no es válido', 'Abre el enlace completo del correo más reciente que recibiste.', backLogin()), { center: true }),
  ...A('RW-acceso-crear-invitacion-vencida', 'crear contraseña · invitación vencida', status('clock', 'Este enlace ya no es válido', 'Las invitaciones vencen a los 7 días y sirven una sola vez. Pide a la administración del estudio que te envíe una nueva.', backLogin()), { center: true, covers: cv(13) }),
  ...A('RW-acceso-crear-recuperacion-vencida', 'crear contraseña · enlace de recuperación vencido', status('clock', 'Este enlace ya no es válido', 'Los enlaces para restablecer la contraseña vencen a los 30 minutos y sirven una sola vez.', [solid('Pedir un enlace nuevo', { href: 'RW-acceso-recuperar.dc.html' }), backLogin()]), { center: true, covers: cv(14) }),
  ...A('RW-acceso-crear-invitacion-eliminada', 'crear contraseña · invitación eliminada', status('x', 'Esta invitación ya no está activa', 'Pasaron 30 días sin activarla, así que se eliminó. Para tener una cuenta, una administradora tiene que crear una invitación nueva en Personal.', backLogin()), { center: true, covers: cv(15) }),
  ...A('RW-acceso-crear-fallo', 'crear contraseña · no se pudo guardar', create({ filled: true, error: 'No pudimos guardar la contraseña. Inténtalo de nuevo en unos minutos.' }), { covers: cv(16) }),
  ...A('RW-acceso-confirmar', 'confirmar correo · confirmado', status('check', 'Correo confirmado', 'Desde ahora entras con tu correo nuevo. Tu contraseña no cambió.', solid('Ir a iniciar sesión', { href: `${LOGIN}.dc.html` })), { center: true, phoneCovers: cv(21) }),
  ...A('RW-acceso-confirmar-confirmando', 'confirmar correo · confirmando', [spinner, tx('cuerpo', 'Confirmando tu correo…')], { center: true, covers: cv(17) }),
  ...A('RW-acceso-confirmar-fallo', 'confirmar correo · no se pudo confirmar', status('wifi', null, 'No pudimos confirmar el correo. Inténtalo de nuevo en unos minutos.', P.link('Ir a iniciar sesión', { href: `${LOGIN}.dc.html` })), { center: true, covers: cv(18) }),
  ...A('RW-acceso-confirmar-invalido', 'confirmar correo · enlace no válido', status('alert', 'Enlace no válido', 'Este enlace no es válido.', solid('Ir a iniciar sesión', { href: `${LOGIN}.dc.html` })), { center: true }),
  ...A('RW-acceso-confirmar-vencido', 'confirmar correo · enlace vencido', status('clock', 'El enlace ya no sirve', 'Este enlace venció o ya no sirve. Pide en el estudio que te envíen otro; mientras tanto sigues entrando con tu correo anterior.', solid('Ir a iniciar sesión', { href: `${LOGIN}.dc.html` })), { center: true, covers: cv(19) }),
  ...A('RW-acceso-confirmar-correo-usado', 'confirmar correo · correo ya usado', status('mail', 'No pudimos cambiar el correo', 'Ese correo ya lo usa otra cuenta, así que no lo cambiamos. Habla con el estudio.', solid('Ir a iniciar sesión', { href: `${LOGIN}.dc.html` })), { center: true, covers: cv(20) }),
  ...A('RW-acceso-sin-conexion', 'sin conexión al abrir', status('wifi', null, 'No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.', P.btn('Reintentar', { kind: 'outline', icon: 'refresh' })), { center: true }),
];
