// Sign-in states of the client app on a phone, all in the real layout (logo on the ground, form in a white sheet anchored to
// the bottom; follow-up 288), plus the two sheets that open over Inicio right after the first sign-in.
// Copy: packages/mobile-core/src/auth/login-screen.tsx, unconfirmed-email-card.tsx, identity-provider.tsx, biometric-copy.ts,
// notifications/push-permission-sheet.tsx and apps/client-mobile/src/notifications/client-push-notifications.tsx.
const { C, SOMBRA, RADIO, h, tx, icon } = require('../../kit/base.cjs');
const P = require('../../kit/parts.cjs');
const S = require('../../kit/states.cjs');
const B = require('./10-acceso-0-base.cjs');

const { A } = B;
const SEC = 'Acceso · iniciar sesión';
const MAIL = 'gilian@ejemplo.com';

// login({ top, email, pass, errors, off }) — the form of the sheet; `top` is what the code stacks above the fields.
const fields = (o = {}) => [B.fld({ label: 'Correo electrónico', value: o.email, error: o.errors && o.errors[0] }), B.fld({ label: 'Contraseña', value: o.pass, secret: true, error: o.errors && o.errors[1] })];
const login = (o = {}) => B.auth([o.top, ...fields(o), h('div', 'height:2px'), P.btn('Iniciar sesión', o.off ? { kind: 'off' } : { href: A.inicio }), P.link('¿Olvidaste tu contraseña?', { href: A.recuperar }),
  h('div', `border-top:1px solid ${C.r100};padding-top:4px`, B.prompt('¿No tienes una cuenta?', 'Regístrate', A.registro))], { over: o.over, logoW: o.logoW });

// The address this phone registered and has not confirmed: says so, with a way to send the link again.
const unconfirmed = h('div', { style: `display:flex;flex-direction:column;gap:8px;padding:14px;border-radius:${RADIO.celda}px;background:${C.r50};border:1px solid ${C.r200}`, 'data-c': 'aviso', role: 'alert' },
  tx('titulo-fila', 'Todavía no confirmaste tu correo'), tx('cuerpo', `Te enviamos un enlace a ${MAIL}. Ábrelo para activar tu cuenta y después inicia sesión.`), P.btn('Reenviar correo', { kind: 'outline', small: true, href: A.revisa }));

// «Hola de nuevo»: the sheet greets instead of the form while a biometric key waits on this phone.
const welcome = (error) => B.auth([B.h1('Hola de nuevo'), error && B.alerta(error, { hoja: true }), h('div', 'height:2px'), P.btn('Entrar con Face ID', { icon: 'face', href: A.inicio }), P.btn('Usar otra cuenta', { kind: 'outline', href: A.login })]);

// The system's own windows are drawn as neutral blocks: they are not the app's, only their place matters.
const faceIdPrompt = h('div', { style: `position:absolute;left:50%;top:560px;width:150px;height:150px;margin:0 0 0 -75px;border-radius:28px;background:${C.blanco};box-shadow:${SOMBRA.flotante};display:flex;align-items:center;justify-content:center;color:${C.r600}`, 'aria-hidden': 'true', 'data-c': 'aviso-del-sistema' }, icon('face', 64));
const sysBtn = (text) => h('span', `display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 18px;border-radius:999px;border:1px solid ${C.r400};background:${C.blanco}`, tx('boton-chico', text));
const savePassword = [h('div', { style: 'position:absolute;inset:0;background:rgba(147,97,93,.5)', 'data-c': 'velo' }),
  h('div', { style: `position:absolute;left:12px;right:12px;bottom:20px;border-radius:${RADIO.hoja}px;background:${C.blanco};padding:16px 18px 18px;box-sizing:border-box;display:flex;flex-direction:column;gap:10px;color:${C.r600};box-shadow:${SOMBRA.flotante}`, 'data-c': 'ventana-del-sistema', role: 'img', 'aria-label': 'Ventana de Android para guardar la contraseña' },
    h('span', 'align-self:flex-start', P.pill('Ventana de Android')), h('div', 'display:flex;align-items:flex-start;gap:10px', icon('lock', 22, 'currentColor', 'margin-top:2px'), tx('titulo-fila', '¿Guardar en el Administrador de contraseñas de Google?', 'flex:1;min-width:0')),
    tx('compacto', `${MAIL} · ••••••••••`), h('div', 'display:flex;justify-content:flex-end;gap:8px;margin-top:4px', sysBtn('Ahora no'), sysBtn('Guardar')))];

// --- sheets over Inicio after the first sign-in ---------------------------------------------------------------------------
const faceOffer = S.sheet({ icon: 'face', title: '¿Entrar con Face ID?', center: true, actions: [P.btn('Usar Face ID', { href: A.inicio }), P.link('Ahora no', { href: A.inicio })] });
const pushOffer = S.sheet({ icon: 'bell', title: 'No te pierdas ninguna clase', center: true, text: 'Te avisamos antes de cada clase y cuando haya novedades sobre tus reservas, tu plan o tus pagos.', actions: [P.btn('Activar notificaciones', { href: A.inicio }), P.link('Ahora no', { href: A.inicio })] });

module.exports = [
  B.board('C01-iniciar-sesion.dc.html', 'C01 · Iniciar sesión · datos escritos', login({ email: MAIL, pass: 1 }), SEC),
  B.board('C01a-iniciar-sesion-campos-por-revisar.dc.html', 'C01a · Iniciar sesión · campos por revisar', login({ email: 'gilian@ejemplo', errors: ['Escribe un correo electrónico válido.', 'Escribe tu contraseña.'] }), SEC, ['CP-A-5']),
  B.board('C01e-iniciar-sesion-error.dc.html', 'C01e · Iniciar sesión · correo o contraseña incorrectos', login({ email: MAIL, pass: 1, top: B.alerta('El correo o la contraseña no son correctos.', { hoja: true }) }), SEC),
  B.board('C01e2-iniciar-sesion-correo-sin-confirmar.dc.html', 'C01e2 · Iniciar sesión · correo sin confirmar', login({ email: MAIL, pass: 1, top: unconfirmed, logoW: 200 }), SEC),
  B.board('C01t-iniciar-sesion-demasiados-intentos.dc.html', 'C01t · Iniciar sesión · demasiados intentos', login({ email: MAIL, pass: 1, off: true, top: B.espera('Demasiados intentos. Intenta de nuevo en un momento.', 'Podrás intentarlo en', { hoja: true }) }), SEC),
  B.board('C01n-iniciar-sesion-cuenta-cerrada.dc.html', 'C01n · Iniciar sesión · aviso de cuenta cerrada', login({ top: B.aviso('check', 'Cerramos tu cuenta. Gracias por entrenar con nosotras.', { hoja: true }) }), SEC),
  B.board('C01c2-correo-ya-confirmado.dc.html', 'C01c2 · Iniciar sesión · el correo ya estaba confirmado', login({ email: MAIL, top: B.aviso('check', 'Tu correo ya está confirmado. Inicia sesión para entrar.', { hoja: true }) }), SEC),
  B.board('C01f-iniciar-sesion-face-id.dc.html', 'C01f · Iniciar sesión · apertura con Face ID (solo el logo y el aviso del sistema)', B.auth(null, { over: faceIdPrompt }), SEC, ['CP-A-1']),
  B.board('C01w3-bienvenida-biometrica-error.dc.html', 'C01w3 · Bienvenida con Face ID · no pudimos entrar', welcome('No pudimos entrar. Revisa tu conexión e intenta de nuevo.'), SEC, ['CP-A-4']),
  B.board('C01r-guardar-contrasena-sin-biometria.dc.html', 'C01r · Excepción · Android sin huella: guardar contraseña', login({ email: MAIL, pass: 1, over: savePassword }), SEC),
  B.board('C01q-face-id-primer-inicio.dc.html', 'C01q · Primer inicio · solo la oferta de Face ID', B.inicio(faceOffer), SEC),
  B.board('CP-permiso-notificaciones.dc.html', 'CP · Hoja «No te pierdas ninguna clase»', B.inicio(pushOffer), SEC),
];
