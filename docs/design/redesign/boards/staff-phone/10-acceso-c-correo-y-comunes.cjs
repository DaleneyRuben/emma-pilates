// The email-change link for a staff member (the studio asked for the change), and the states every screen of the staff app
// shares, drawn on the trainer's «Mi agenda»: its first load, its load failure, the recovery screen and the offline notice.
// Copy: packages/mobile-core/src/account/email-change-link-screen.tsx (staffCopy), ui/recovery-screen.tsx, ui/offline-banner.tsx,
// ui/query-failure.tsx and apps/staff-mobile/src/trainer/trainer-agenda-screen.tsx.
const D = require('./10-acceso-0-base.cjs');
const K = require('./15-instructora-0-piezas.cjs');

const { A, P, S, h } = D;
const board = D.X.board('Acceso · correo y estados comunes');

// --- Cambio de correo -------------------------------------------------------------------------------------------------------------------
// While the link is confirmed there is no button; every outcome ends on «Continuar». The glyph follows the code's outcome disc.
const correo = (icon, title, line) => D.salida({ icon, title, lines: [line], actions: line && icon !== 'mail' ? [P.btn('Continuar', { href: A.agenda })] : undefined });

// --- Estados comunes ----------------------------------------------------------------------------------------------------------------------
// First load: the header and the week card stay (the week's counts still blank, «Hola» until her profile arrives); the day loads
// in the shape of the screen, its next-class card in its place over the week as E-I01 orders it.
const cargando = K.agenda({ hola: 'Hola', blank: true, hero: S.boneHero(150), body: [S.bone(130, 18, 8, 'margin-top:6px'), S.boneList(3)] });
// The agenda failed: only the header and QueryFailure, the week card gone.
const error = D.screen({ tabs: K.tabs, on: 0, gap: 10, body: [K.head(), K.falla('No pudimos cargar tu agenda.')] });
// RecoveryScreen: a screen that failed to render draws no header; the state is the only heading, centred in the space.
const recuperacion = D.screen({ tabs: K.tabs, on: 0, body: [h('div', 'flex:1;display:flex;flex-direction:column;justify-content:center', S.error({ icon: 'alert', title: 'Algo salió mal', text: 'No pudimos mostrar esta pantalla. Inténtalo de nuevo; si vuelve a pasar, cierra la app y ábrela otra vez.', retry: 'Reintentar', retryKind: 'solid' }))] })
  .replace('data-c="pantalla"', 'data-c="pantalla" data-sin-encabezado="1"');
// OfflineBanner: the last saved answer stays on screen under the one «Sin conexión» notice (as the client's C02i3).
const sinConexion = K.hoy({ note: P.note('wifi', 'Sin conexión. Mostrando la última información guardada.') });

module.exports = [
  board('E-A10.dc.html', 'A10 · Cambio de correo · confirmado', correo('check', 'Correo confirmado', 'Desde ahora entras con tu correo nuevo. Tu contraseña no cambió.')),
  board('E-A10a.dc.html', 'A10a · Cambio de correo · confirmando el enlace', correo('mail', 'Confirmando tu correo', 'Estamos confirmando tu enlace.'), ['EP-A-17']),
  board('E-A10b.dc.html', 'A10b · Cambio de correo · el enlace ya no sirve', correo('clock', 'El enlace ya no sirve', 'Este enlace venció o ya no sirve. Pide en el estudio que te envíen otro; mientras tanto sigues entrando con tu correo anterior.'), ['EP-A-18']),
  board('E-A10c.dc.html', 'A10c · Cambio de correo · enlace no válido', correo('blocked', 'Enlace no válido', 'Este enlace no es válido.'), ['EP-A-19']),
  board('E-A10d.dc.html', 'A10d · Cambio de correo · el correo ya lo usa otra cuenta', correo('at', 'No pudimos cambiar el correo', 'Ese correo ya lo usa otra cuenta, así que no lo cambiamos. Habla con el estudio.'), ['EP-A-20']),
  board('E-A12.dc.html', 'A12 · Cargando · igual en toda la app (Mi agenda)', cargando),
  board('E-A13.dc.html', 'A13 · Error de carga · igual en toda la app (Mi agenda)', error),
  board('E-A13a.dc.html', 'A13a · Cualquier pantalla · «Algo salió mal»', recuperacion, ['EP-A-21']),
  board('E-A13b.dc.html', 'A13b · Cualquier pantalla · sin conexión, con lo último guardado', sinConexion, ['EP-A-22']),
];
