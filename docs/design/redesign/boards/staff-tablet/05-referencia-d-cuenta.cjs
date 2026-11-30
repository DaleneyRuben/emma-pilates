// Reference boards of the staff app on a tablet, second batch · what is the person's own, drawn for the trainer Daniela Ortiz.
// Words and sample as the phone boards E-M01, E-F01 and E-F06 (staff-phone/05-referencia-d-cuenta.cjs).
// M01T · profile/staff-pay-screen.tsx:107 and :133 — the summary, «Historial» and «Mi QR de cobro» in a centred column of 560;
//   the title stays on the screen's edge.
// F01T · profile/staff-profile-screen.tsx:58 and :264 (`screen: { paddingHorizontal: spacing.lg }`, no tablet style) — the code
//   only stretches the phone layout. The tablet's height shows the whole page: «Ayuda», «Cerrar sesión» and the footer too
//   (:206-247), which the phone board leaves under the fold.
// F06T · profile/staff-notifications-screen.tsx:48 and :204 — stretched as well: one list between the page's margins, «Marcar
//   todo leído» at the end of the back control's row. It opens over Agenda and keeps the tab bar, as on the phone board.
const Y = require('./05-referencia-0-piezas.cjs');
const { bioRow, cerrarSesion } = require('../client-phone/50-perfil-0-piezas.cjs');
const { X, F, TABS, P, C, h, tx, icon, raiz, columna } = Y;
const board = Y.board('Referencia · lo propio de cada persona en tablet');
const tabs = TABS.trainer;

// --- Mis pagos · periodo en curso ---------------------------------------------------------------------------------------------------
const curso = X.main([tx('etiqueta', 'En curso · Noviembre 2026'), tx('cifra-grande', 'Bs 1.950', 'margin-top:4px'),
  tx('compacto', '30 clases dictadas hasta hoy · puede cambiar hasta que administración lo apruebe.', 'margin-top:4px')], { pad: '22px 24px 22px', tall: true });
const mes = (ic, month, state, amount) => ({ icon: ic, title: month, sub: state, amount, href: '#' });
const pagos = raiz({ tabs, on: 1, body: [P.title('Mis pagos'), columna(560, [curso,
  P.sec('Historial'), P.rows([mes('clock', 'Noviembre 2026', 'En curso · puede cambiar', 'Bs 1.950'), mes('check', 'Octubre 2026', 'Pagado el lun 2 nov', 'Bs 2.340'), mes('check', 'Septiembre 2026', 'Pagado el jue 1 oct', 'Bs 2.210')]),
  P.menu([{ icon: 'qr', label: 'Mi QR de cobro' }])])] });

// --- Perfil · instructora (estirado) --------------------------------------------------------------------------------------------------
const identidad = h('div', 'display:flex;align-items:center;gap:16px;margin-top:2px;padding-left:4px', X.cara('DO', 68),
  h('div', 'display:flex;flex-direction:column;gap:2px;min-width:0', tx('titulo-bloque', 'Daniela Ortiz'), tx('compacto-600', 'Instructora · Achumani'), tx('secundario', 'daniela@ejemplo.com'), tx('secundario', '🇧🇴 +591 70000002')));
const item = (ic, label, o = {}) => ({ pad: 6, icon: ic, title: label, right: o.right, pill: o.pill, href: o.href || '#', chev: true });
// ProfileFooter: the studio and its version, then the team's one link.
const pie = h('div', { style: 'display:flex;flex-direction:column;align-items:center;margin-top:4px', 'data-c': 'pie' }, tx('secundario', 'Emma Pilates Studio · versión 1.3.0', 'text-align:center'),
  h('a', { style: `display:inline-flex;align-items:center;min-height:44px;color:${C.r600}`, href: '#' }, tx('enlace-secundario', 'Política de privacidad')));
const perfil = raiz({ tabs, on: 2, deco: 'plank', gap: 10, body: [P.title('Perfil'), identidad,
  h('div', 'display:flex;align-items:center;gap:12px', P.smallBtn('Cambiar foto', 'camera'), tx('secundario', 'Tu nombre y tu correo los actualiza administración.', 'flex:1;min-width:0')),
  P.sec('Tus pagos'), P.rows([item('money', 'Historial de pagos', { href: F.pagos }), item('qr', 'Tu QR de cobro'), item('gift', 'Tu código de referido', { right: 'DANIELA' })]),
  P.sec('Ajustes'), P.rows([item('bell', 'Notificaciones', { pill: ['2', 'solid'], href: F.avisos }), item('lock', 'Cambiar contraseña'), bioRow('ios', true)]),
  P.sec('Ayuda'), P.rows([item('chat', 'Envíanos tu opinión'), item('mail', 'Preguntas frecuentes')]),
  cerrarSesion().replace(/href="[^"]*"/, 'href="#"'), pie] });

// --- Notificaciones · con avisos sin leer (estirado) ----------------------------------------------------------------------------------
const cabeza = h('div', { style: 'display:flex;flex-direction:column;gap:8px', 'data-c': 'encabezado' },
  h('div', 'display:flex;align-items:center;justify-content:space-between;gap:8px', X.volver('Agenda', F.agenda), P.smallBtn('Marcar todo leído', 'check')), X.h1('Notificaciones'));
const disco = (ic, unread) => h('span', `width:40px;height:40px;border-radius:20px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;${unread ? `background:${C.r600};color:${C.blanco}` : `background:${C.r100};color:${C.r600}`}`, icon(ic, 20));
const aviso = (n) => h('a', { style: `display:flex;align-items:flex-start;gap:12px;padding:14px 16px;min-height:44px;text-decoration:none;color:${C.r600}`, href: '#', 'data-c': 'fila', 'aria-label': n.unread ? `${n.text}, sin leer` : n.text }, disco(n.icon, n.unread),
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:3px', tx(n.group ? 'titulo-fila' : 'compacto-600', n.text), tx('secundario', n.when)),
  h('span', 'display:inline-flex;align-items:center;gap:8px;flex-shrink:0;min-height:40px', n.unread && h('span', { style: `width:8px;height:8px;border-radius:4px;background:${C.r600}`, role: 'img', 'aria-label': 'Sin leer' }), n.group && icon('down', 16)));
const AVISOS = [
  { icon: 'cal', unread: true, group: true, text: '3 clases asignadas', when: '1 sin leer · Ayer, 19:40' },
  // The minimum is checked 3 h before the class (backend booking/sessions/session-start-checks.ts:3-12): yesterday's 18:00 at 15:00.
  { icon: 'cal', unread: true, text: 'Tu clase de Mat Pilates del jueves 26 de noviembre, 18:00 se canceló: no llegó al mínimo de 3 reservas.', when: 'Ayer, 15:00' },
  { icon: 'money', text: 'Te pagamos Bs 2.340 por octubre. Mira el detalle en Mis pagos.', when: 'Hace 25 días' },
];
const avisos = raiz({ tabs, on: 0, deco: 'none', body: [cabeza, P.card(AVISOS.map((n, i) => [i > 0 && X.raya(16), aviso(n)]), 'overflow:hidden', { 'data-c': 'lista' })] });

module.exports = [
  board(F.pagos, 'M01T · Mis pagos · periodo en curso (instructora)', pagos),
  board(F.perfil, 'F01T · Perfil · instructora (estirado)', perfil, ['ET-A-54']),
  board(F.avisos, 'F06T · Notificaciones · con avisos sin leer (estirado)', avisos, ['ET-A-59']),
];
