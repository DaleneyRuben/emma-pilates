// Reference boards of the staff app on a phone, second batch · what is the person's own: «Mis pagos» (profile/staff-pay-screen.tsx,
// pay-ledger.ts), «Perfil» (profile/staff-profile-screen.tsx) and «Notificaciones» (profile/staff-notifications-screen.tsx,
// notifications/notification-entries.tsx). The three are drawn for the trainer, Daniela Ortiz: hers is the richest Perfil (her
// pay, her QR and her referral code), and her bell on «Mi agenda» (I01) counts the two notices unread here.
const X = require('./05-referencia-0-piezas.cjs');
const { bioRow, cerrarSesion } = require('../client-phone/50-perfil-0-piezas.cjs');
const { F, TABS, P, S, C, SOMBRA, T, h, tx, icon, screen } = X;
const board = X.board('Referencia · lo propio de cada persona');
const tabs = TABS.trainer;

// --- Mis pagos · periodo en curso ---------------------------------------------------------------------------------------------------
// paySummary: with a period running, the main card is «En curso» with what it adds up to so far. «Historial» lists one row per
// statement, newest first, each with its state in words; «Mi QR de cobro» closes the tab (no value while the QR is in order).
const curso = X.main([tx('etiqueta', 'En curso · Noviembre 2026'), tx('cifra-grande', 'Bs 1.950', 'margin-top:4px'),
  tx('compacto', '30 clases dictadas hasta hoy · puede cambiar hasta que administración lo apruebe.', 'margin-top:4px')]);
const mes = (ic, month, state, amount) => ({ icon: ic, title: month, sub: state, amount, href: '#' });
const pagos = screen({ tabs, on: 1, gap: 10, body: [P.title('Mis pagos'), curso,
  P.sec('Historial'), P.rows([mes('clock', 'Noviembre 2026', 'En curso · puede cambiar', 'Bs 1.950'), mes('check', 'Octubre 2026', 'Pagado el lun 2 nov', 'Bs 2.340'), mes('check', 'Septiembre 2026', 'Pagado el jue 1 oct', 'Bs 2.210')]),
  P.menu([{ icon: 'qr', label: 'Mi QR de cobro' }])] });

// --- Perfil · instructora -----------------------------------------------------------------------------------------------------------
// As the client's Perfil (C18): the identity on the ground with its one action, then the groups. Her role and branches sit
// under her name; the note says who updates her data. «Ayuda», «Cerrar sesión» and the footer follow further down the page.
const identidad = h('div', 'display:flex;align-items:center;gap:14px;margin-top:2px;padding-left:4px', X.cara('DO', 68),
  h('div', 'display:flex;flex-direction:column;gap:2px;min-width:0', tx('titulo-bloque', 'Daniela Ortiz'), tx('compacto-600', 'Instructora · Achumani'), tx('secundario', 'daniela@ejemplo.com'), tx('secundario', '🇧🇴 +591 70000002')));
const item = (ic, label, o = {}) => ({ pad: 5, icon: ic, title: label, right: o.right, pill: o.pill, href: o.href || '#', chev: true });
const perfil = screen({ tabs, on: 2, deco: 'plank', gap: 8, body: [P.title('Perfil'), identidad,
  h('div', 'display:flex;align-items:center;gap:10px', P.smallBtn('Cambiar foto', 'camera'), tx('secundario', 'Tu nombre y tu correo los actualiza administración.', 'flex:1;min-width:0')),
  P.sec('Tus pagos'), P.rows([item('money', 'Historial de pagos', { href: F.pagos }), item('qr', 'Tu QR de cobro'), item('gift', 'Tu código de referido', { right: 'DANIELA' })]),
  P.sec('Ajustes'), P.rows([item('bell', 'Notificaciones', { pill: ['2', 'solid'], href: F.avisos }), item('lock', 'Cambiar contraseña'), bioRow('ios', true)])] });

// --- Notificaciones · con avisos sin leer -------------------------------------------------------------------------------------------
// One list: a lone notice is a row with what it says and when; notices of one kind fold into one row («3 clases asignadas») that
// opens in place. Unread is the filled disc plus the dot. «Marcar todo leído» is the header's action while any is unread.
const cabeza = h('div', { style: 'display:flex;flex-direction:column;gap:8px', 'data-c': 'encabezado' },
  h('div', 'display:flex;align-items:center;justify-content:space-between;gap:8px', X.volver('Agenda', F.agenda), P.smallBtn('Marcar todo leído', 'check')), X.h1('Notificaciones'));
const disco = (ic, unread) => h('span', `width:40px;height:40px;border-radius:20px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;${unread ? `background:${C.r600};color:${C.blanco}` : `background:${C.r100};color:${C.r600}`}`, icon(ic, 20));
const aviso = (n) => h('a', { style: `display:flex;align-items:flex-start;gap:12px;padding:12px 14px;min-height:44px;text-decoration:none;color:${C.r600}`, href: '#', 'data-c': 'fila', 'aria-label': n.unread ? `${n.text}, sin leer` : n.text }, disco(n.icon, n.unread),
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:3px', tx(n.group ? 'titulo-fila' : 'compacto-600', n.text), tx('secundario', n.when)),
  h('span', 'display:inline-flex;align-items:center;gap:8px;flex-shrink:0;min-height:40px', n.unread && h('span', { style: `width:8px;height:8px;border-radius:4px;background:${C.r600}`, role: 'img', 'aria-label': 'Sin leer' }), n.group && icon('down', 16)));
const AVISOS = [
  { icon: 'cal', unread: true, group: true, text: '3 clases asignadas', when: '1 sin leer · Ayer, 19:40' },
  // The minimum is checked 3 h before the class (backend booking/sessions/session-start-checks.ts:3-12): yesterday's 18:00 at 15:00.
  { icon: 'cal', unread: true, text: 'Tu clase de Mat Pilates del jueves 26 de noviembre, 18:00 se canceló: no llegó al mínimo de 3 reservas.', when: 'Ayer, 15:00' },
  { icon: 'money', text: 'Te pagamos Bs 2.340 por octubre. Mira el detalle en Mis pagos.', when: 'Hace 25 días' },
];
const avisos = screen({ tabs, on: 0, gap: 12, deco: 'none', body: [cabeza, P.card(AVISOS.map((n, i) => [i > 0 && X.raya(14), aviso(n)]), 'overflow:hidden', { 'data-c': 'lista' })] });

module.exports = [
  board(F.pagos, 'M01 · Mis pagos · periodo en curso (instructora)', pagos),
  board(F.perfil, 'F01 · Perfil · instructora', perfil),
  board(F.avisos, 'F06 · Notificaciones · con avisos sin leer', avisos),
];
