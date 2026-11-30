// Staff sign-in states on a phone, in the approved layout of E-A14 (logo and «Acceso del equipo» on the ground, the form in a
// white sheet): typed, field errors, refused, throttled; the biometric launch and greeting; and what opens over «Mi agenda»
// right after the first sign-in (the biometric offer, its toast and the notifications sheet).
// Copy: packages/mobile-core/src/auth/login-screen.tsx, auth-parts.tsx, biometric-copy.ts, identity-provider.tsx,
// ui/biometric-login-button.tsx, ui/biometric-offer-sheet.tsx, auth/biometric-offer.tsx, notifications/push-permission-sheet.tsx and
// apps/staff-mobile/src/notifications/staff-push-notifications.tsx. The staff Login has no «Regístrate» and no email example.
const D = require('./10-acceso-0-base.cjs');
const K = require('./15-instructora-0-piezas.cjs');

const { B, A, MAIL, P, S, C, h, icon } = D;
const board = D.X.board('Acceso · iniciar sesión');

// login({ top, email, pass, errors, off }) — `top` is what the code stacks over the fields (the refusal, the wait).
const login = (o = {}) => D.auth([o.top, B.fld({ label: 'Correo electrónico', value: o.email, error: o.errors && o.errors[0] }), B.fld({ label: 'Contraseña', value: o.pass, secret: true, error: o.errors && o.errors[1] }),
  h('div', 'height:2px'), P.btn('Iniciar sesión', o.off ? { kind: 'off' } : { href: A.agenda }), P.link('¿Olvidaste tu contraseña?', { href: A.recuperar })]);

// «Hola de nuevo» while a biometric key waits on this phone (BiometricWelcome): Face ID on iOS, the fingerprint on Android, where
// a note says what «Usar otra cuenta» does. A scan that worked but could not reach the server shows the form alert.
const hola = (o = {}) => D.auth([B.h1('Hola de nuevo'), o.error && B.alerta(o.error, { hoja: true }), h('div', 'height:2px'),
  P.btn(o.android ? 'Entrar con tu huella' : 'Entrar con Face ID', { icon: o.android ? 'huella' : 'face', href: A.agenda }), P.btn('Usar otra cuenta', { kind: 'outline', href: A.login }),
  o.android && D.centro('«Usar otra cuenta» quita la huella de este celular.', 'secundario')]);

// The launch with a key: only the logo band until the system's own prompt answers (no sheet). The system's window is drawn as a
// neutral block: it is not the app's, only its place matters.
const prompt = h('div', { style: `position:absolute;left:50%;top:560px;width:150px;height:150px;margin:0 0 0 -75px;border-radius:28px;background:${C.blanco};box-shadow:0 8px 22px -8px rgba(147,97,93,.55);display:flex;align-items:center;justify-content:center;color:${C.r600}`, 'aria-hidden': 'true', 'data-c': 'aviso-del-sistema' }, icon('face', 64));
const apertura = D.auth(null, { over: prompt });

// --- over «Mi agenda», after the first sign-in -------------------------------------------------------------------------------------
// BiometricOfferSheet: the glyph on its disc, one question, the solid answer and «Ahora no».
const oferta = (android) => K.hoy({ over: S.sheet({ icon: android ? 'huella' : 'face', title: android ? '¿Entrar con tu huella?' : '¿Entrar con Face ID?', center: true,
  actions: [P.btn(android ? 'Usar mi huella' : 'Usar Face ID', { href: A.agenda }), P.link('Ahora no', { href: A.agenda })] }) });
// The brand toast over the tab bar once it is on.
const activada = K.hoy({ over: K.toast('Listo: la próxima vez entras con Face ID.') });
// PushPermissionSheet with the staff app's own title and reason (walkthrough n.º 16).
const avisos = K.hoy({ over: S.sheet({ icon: 'bell', title: 'Entérate al momento', center: true, text: 'Te avisamos apenas cambie una clase, llegue una reserva o haya un pago por revisar.',
  actions: [P.btn('Activar notificaciones', { href: A.agenda }), P.link('Ahora no', { href: A.agenda })] }) });

module.exports = [
  board(A.escrito, 'A01 · Iniciar sesión · datos escritos', login({ email: MAIL, pass: 1 })),
  board('E-A01a.dc.html', 'A01a · Iniciar sesión · campos por revisar', login({ errors: ['Escribe un correo electrónico válido.', 'Escribe tu contraseña.'] }), ['EP-A-1']),
  board('E-A02.dc.html', 'A02 · Iniciar sesión · credenciales incorrectas', login({ email: MAIL, pass: 1, top: B.alerta('El correo o la contraseña no son correctos.', { hoja: true }) })),
  board('E-A03.dc.html', 'A03 · Iniciar sesión · demasiados intentos', login({ email: MAIL, pass: 1, off: true, top: B.espera('Demasiados intentos. Intenta de nuevo en un momento.', 'Podrás intentarlo en', { hoja: true, time: '0:45' }) })),
  board('E-A15a.dc.html', 'A15a · Apertura con Face ID · solo el logo y el aviso del sistema', apertura, ['EP-A-2']),
  board('E-A15b.dc.html', 'A15b · Bienvenida con huella (Android)', hola({ android: true }), ['EP-A-4']),
  board('E-A15c.dc.html', 'A15c · Bienvenida · no pudimos entrar', hola({ error: 'No pudimos entrar. Revisa tu conexión e intenta de nuevo.' }), ['EP-A-5']),
  board('E-A11a.dc.html', 'A11a · Mi agenda · hoja «¿Entrar con Face ID?» tras iniciar sesión', oferta(false), ['EP-A-6']),
  board('E-A11b.dc.html', 'A11b · Mi agenda · hoja «¿Entrar con tu huella?» (Android)', oferta(true), ['EP-A-7']),
  board('E-A11c.dc.html', 'A11c · Mi agenda · aviso «entras con Face ID» (en Android «con tu huella»)', activada, ['EP-A-8']),
  board('E-A11.dc.html', 'A11 · Permiso de notificaciones · primer inicio', avisos),
];
