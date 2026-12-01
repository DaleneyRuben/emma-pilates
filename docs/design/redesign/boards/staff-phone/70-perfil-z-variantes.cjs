// Two states batch 9b left partly drawn, finished here with its own pieces (65-admin-0-piezas.cjs `perfilVisto`, `fallas`; the
// branch line of 60-admin-0-piezas.cjs). It exports boards only.
// 1. «Viendo como…» for the other roles (impersonation/impersonation-banner.tsx, profile/staff-profile-screen.tsx): the strip over
//    the status bar with «Salir», then her Perfil with no photo action, the note, her pay, «Ajustes» ending on «Dejar de ver como …»
//    and the footer; each role's own bar (navigation/role-tabs.tsx). Gabriela's tab holds her pay; Ana's QR has a problem (E-D31).
// 2. «Fallas de equipos» with the branch line open over three branches (equipment-faults-screen.tsx BranchField): each branch
//    with its open faults counted; Centro has none. The studio's third branch and Norte's fault are this board's data only.
const Z = require('./65-admin-0-piezas.cjs');
const { X, A, P, h, item } = Z;
const board = X.board('Administradora · variantes de ver como y fallas');
const H = Z.Z;

const gabriela = Z.perfilVisto({ tabs: X.TABS.nutritionist, on: 3, name: 'Gabriela Rojas', role: 'Nutricionista', first: 'Gabriela', unread: '1',
  who: ['GR', 'Gabriela Rojas', 'Nutricionista · Achumani, Norte', 'gabriela@ejemplo.com', '🇧🇴 +591 70000003'],
  pay: [item('money', 'Historial de pagos'), item('qr', 'Tu QR de cobro')] });
const ana = X.barraCoord(Z.perfilVisto({ tabs: X.TABS.coordinator, on: 4, name: 'Ana Méndez', role: 'Coordinadora', first: 'Ana', unread: '2', over: X.tabCount(4),
  who: ['AM', 'Ana Méndez', 'Coordinadora · Todas las sucursales', 'ana@ejemplo.com', '🇧🇴 +591 70000004'],
  pay: [item('money', 'Historial de pagos'), item('qr', 'Tu QR de cobro', { right: 'Tiene un problema' })] }));

const tres = P.card([A.sucursal('Achumani', false)[0], h('div', 'padding:2px 0 6px', P.chips(['Achumani · 2', 'Norte · 1', 'Centro'], 0, true))], 'padding:4px 14px', { 'data-c': 'sucursal' });
const selector = Z.fallas({ branch: tres, count: 2, body: [H.fallas([H.R3, H.R4])] });

module.exports = [
  board('E-D26b.dc.html', 'D26b · Viendo como Gabriela (nutricionista) · franja y su perfil', gabriela, ['EP-C-162']),
  board('E-D26c.dc.html', 'D26c · Viendo como Ana (coordinadora) · franja y su perfil', ana, ['EP-C-162']),
  board('E-D37c.dc.html', 'D37c · Fallas de equipos · sucursal abierta con tres sucursales (dato de este tablero: Centro, y una falla en Norte)', selector, ['EP-C-83']),
];
