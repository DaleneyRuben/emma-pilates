// «Ver la app como…» from the administrator's Perfil (impersonation/view-as-screen.tsx) and the app while she sees it as someone
// (impersonation-banner.tsx, profile/staff-profile-screen.tsx). The list is a task (no tab bar): the soft note on what it means,
// the team in role order, the footnote; tapping a person opens the confirmation sheet with the one solid action. While she sees
// the app as someone, the rosa profundo strip rides over the status bar on every screen with «Salir» outlined in white.
const Z = require('./65-admin-0-piezas.cjs');

const { X, N, P, S, h, tx, icon, verComo, equipo, franja, FRANJA, perfilVisto, item, I, A } = Z;
const board = X.board('Administradora · ver la app como');

// --- la lista ---------------------------------------------------------------------------------------------------------------------------
const lista = verComo(equipo());
// No one active to see: EmptyState «plain» (the illustration, the title, the sentence); no footnote.
const nadie = verComo([A.vacio({ fig: 'side.png', size: 148, pad: '24px 8px', title: 'Nadie a quien ver todavía', text: 'Cuando actives a una instructora, asistente o nutricionista, aparecerá aquí.' })]);
// Starting failed: the sheet closes and NoticeRow sits under the note, over the team.
const error = verComo([I.aviso('No pudimos empezar a ver la app como esa persona. Inténtalo de nuevo.'), ...equipo()]);
// ConfirmationSheet «primary»: the two facts as rows, the note, «Ver como Daniela» and «Cancelar».
const hecho = (ic, text) => h('div', 'display:flex;align-items:center;gap:12px;min-height:44px', P.icoDisc(ic, 36), tx('cuerpo', text, 'flex:1;min-width:0'));
const confirmar = verComo(equipo(), S.sheet({ title: '¿Ver la app como Daniela Ortiz?', body: [hecho('clock', 'Durante 30 minutos verás sus clases'), hecho('user', 'Lo que hagas queda registrado a tu nombre'), tx('cuerpo', 'Sales cuando quieras desde la franja de arriba.')],
  actions: [P.btn('Ver como Daniela', { href: N.agenda }), P.link('Cancelar', { href: N.verComo })] }));

// --- viendo como ------------------------------------------------------------------------------------------------------------------------
// Daniela's «Mi agenda» at 09:41 (E-I01, recomposed for the sheets of 15-instructora-*), pushed down by the strip and drawn
// scrolled: her header has passed under the strip, so the day's last class clears the tab bar.
const agenda = I.hoy({ top: FRANJA - 84, gap: 8, over: franja('Daniela Ortiz', 'Instructora') });
// Her Perfil (drawn scrolled to its footer): her pay (her tab holds the history, so no last payment beside it), her QR, her code; «Dejar de ver como Daniela».
const daniela = perfilVisto({ tabs: X.TABS.trainer, on: 2, scroll: 54, name: 'Daniela Ortiz', role: 'Instructora', first: 'Daniela', unread: '2',
  who: ['DO', 'Daniela Ortiz', 'Instructora · Achumani', 'daniela@ejemplo.com', '🇧🇴 +591 70000002'],
  pay: [item('money', 'Historial de pagos', { href: 'E-M01.dc.html' }), item('qr', 'Tu QR de cobro'), item('gift', 'Tu código de referido', { right: 'DANIELA' })] });
// Another role (the assistant, Lorena Choque): her five tabs, Perfil open; her pay is reached from here, with the last payment.
const lorena = perfilVisto({ tabs: X.TABS.assistant, on: 4, name: 'Lorena Choque', role: 'Asistente', first: 'Lorena', unread: '3',
  who: ['LC', 'Lorena Choque', 'Asistente · Achumani', 'lorena@ejemplo.com', '🇧🇴 +591 70000005'],
  pay: [item('money', 'Historial de pagos', { right: 'Último: Bs 2.800' }), item('qr', 'Tu QR de cobro')] });

module.exports = [
  board(N.verComo, 'D23 · Ver la app como… · el equipo', lista),
  board('E-D23a.dc.html', 'D23a · Ver la app como… · nadie a quien ver (dato de este tablero: nadie del equipo está activo)', nadie, ['EP-C-59']),
  board('E-D23b.dc.html', 'D23b · Ver la app como… · no se pudo empezar', error, ['EP-C-60']),
  board(N.confirmar, 'D24 · Ver la app como… · confirmar', confirmar),
  board(N.agenda, 'D25 · Viendo como Daniela · franja sobre su agenda', agenda),
  board('E-D26.dc.html', 'D26 · Viendo como Daniela · su perfil', daniela),
  board('E-D26a.dc.html', 'D26a · Viendo como Lorena (asistente) · franja y perfil de otro rol', lorena, ['EP-C-162']),
];
