// Staff tablet, batch 10 · access and the states every screen shares (ET-A-1 … ET-A-7). Words and sample as the phone boards
// E-A04, E-A06, E-A10, E-A11, E-A12, E-A13 and E-A15 (staff-phone/00-referencia.cjs, 10-acceso-*.cjs), read with `fone()`.
// A04T · auth/recovery-request-screen.tsx through auth-layout.tsx:79 and :192-197 (`staff`/`teamAccess` skip the client's tablet
//   sheet): the bar with «Iniciar sesión» on the page's edge, the form in the centred phone-width column of 480.
// A06T, A10T · password-link-screen.tsx:50 and email-change-link-screen.tsx:63 in the same 480 column; the phone boards draw these
//   pages in the approved sign-in layout (logo, white sheet), so the tablet sheet is that column: 480 wide, anchored to the bottom.
// A11T · notifications/push-permission-sheet.tsx: the bottom sheet at the screen's whole width, over «Mi agenda» (ET-A-8's board).
// A12T · the phone board draws the first load as the shape of «Mi agenda» (rule 26), so it keeps the 560 column of the loaded
//   screen. The code (ui/loading-state.tsx:61) shows only the logo on its halo, 300 pt wide on a tablet, and trainer-agenda-screen.tsx:115-123
//   leaves the week stretched while it loads — the same open decision the phone board E-A12 already carries.
// A13T · ui/query-failure.tsx under the header, stretched between the margins (trainer-agenda-screen.tsx:124-133 has no column).
// A15T · login-screen.tsx:307-322: BiometricWelcome in A14T's own 560 sheet, «Hola de nuevo» without the form.
const Z = require('./10-0-piezas.cjs');

const { Y, M, P, C, h, screen, W, H, fone, dentro, acceso, hojaDe, agenda } = Z;
const board = Y.board('Equipo en tablet · acceso y estados comunes');

// --- Recuperar contraseña -------------------------------------------------------------------------------------------------------------
const [cabeza, ...forma] = dentro(fone('E-A04').kids[0]);
const recuperar = screen({ w: W, h: H, side: 16, deco: 'none', bg: M.BG, gap: 14, body: [cabeza, Y.columna(480, forma)] });

// --- Mi agenda, under the sheet; its first load; its failure -------------------------------------------------------------------------
const dia = fone('E-I01').kids.slice(1);
const permiso = agenda(dia, fone('E-A11').over);
const [hola, ...forma12] = fone('E-A12').kids;
const cargando = agenda(forma12, undefined, hola);
const error = Y.raiz({ tabs: Y.TABS.trainer, on: 0, gap: 12, body: fone('E-A13').kids });

module.exports = [
  board('E-A04T-recuperar-contrasena.dc.html', 'A04T · Recuperar contraseña', recuperar, ['ET-A-1']),
  board('E-A06T-crear-contrasena.dc.html', 'A06T · Crear contraseña · activar cuenta', acceso(hojaDe('E-A06'), { capsule: false }), ['ET-A-2']),
  board('E-A10T-cambio-de-correo.dc.html', 'A10T · Cambio de correo · confirmado', acceso(hojaDe('E-A10'), { capsule: false }), ['ET-A-3']),
  board('E-A11T-permiso-de-notificaciones.dc.html', 'A11T · Permiso de notificaciones · primer inicio, sobre Mi agenda', permiso, ['ET-A-4']),
  board('E-A12T-cargando.dc.html', 'A12T · Cargando · igual en toda la app (Mi agenda)', cargando, ['ET-A-5']),
  board('E-A13T-error-de-carga.dc.html', 'A13T · Error de carga · igual en toda la app (Mi agenda)', error, ['ET-A-6']),
  board('E-A15T-hola-de-nuevo.dc.html', 'A15T · Iniciar sesión · bienvenida con Face ID («Hola de nuevo»)', acceso(hojaDe('E-A15'), { w: 560, logoW: 340 }), ['ET-A-7']),
];
