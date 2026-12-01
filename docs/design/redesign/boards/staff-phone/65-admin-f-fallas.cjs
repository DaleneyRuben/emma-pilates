// The equipment faults as the administrator opens them from Hoy's tile (equipment-faults/equipment-faults-screen.tsx,
// equipment-fault-screen.tsx, fault-copy.ts). Batch 8 drew them for the coordinator from Horario (50-horario-b-fallas.cjs); here the
// tab bar stays on Pagos and the way back is «Hoy». The rows, the facts and the sheet are batch 8's pieces.
const Z = require('./65-admin-0-piezas.cjs');

const { X, N, P, S, h, tx, I, fallas, sucursalAbierta, fallaBalones, BALONES } = Z;
const H = Z.Z;
const board = X.board('Administradora · fallas de equipos');

// «Resueltas» with none: only the tabs, no empty state (the code draws nothing). Norte, where no fault was ever reported.
const resueltasVacia = fallas({ branch: H.rama('Norte'), count: 0, tab: 1 });
// The branch line opened: each branch with its open faults counted on its choice; Achumani's two faults under it.
const selector = fallas({ branch: sucursalAbierta(), count: 2, body: [H.fallas([H.R3, H.R4])] });
// A studio with one branch: no branch line, the tabs right under the title.
const unaSucursal = fallas({ count: 2, body: [H.fallas([H.R3, H.R4])] });

// A fault by quantity that leaves nothing out of service: no «Fuera de servicio» card. Its sheet and the failure to resolve it.
const hoja = S.sheet({ title: '¿Marcar resuelta la falla de Balones?', body: [tx('cuerpo', 'Vuelven a contar como que se pueden usar.'), tx('cuerpo', 'La falla queda en Resueltas, con tu nombre.')],
  actions: [P.btn('Sí, marcar resuelta', { href: N.fallas }), P.link('No, volver', { href: N.falla })] });
const DATO = '(dato de este tablero: una falla de Balones abierta en Achumani)';

module.exports = [
  board(N.fallas, 'D37 · Fallas de equipos · resueltas, ninguna todavía (Norte)', resueltasVacia, ['EP-C-82']),
  board('E-D37a.dc.html', 'D37a · Fallas de equipos · sucursal abierta con sus fallas', selector, ['EP-C-83']),
  board('E-D37b.dc.html', 'D37b · Fallas de equipos · una sola sucursal (dato de este tablero: el estudio tiene una sucursal)', unaSucursal, ['EP-C-84']),
  board(N.falla, `D38 · Falla · por cantidad, sin quedar fuera de servicio ${DATO}`, fallaBalones(), ['EP-C-85']),
  board('E-D38a.dc.html', `D38a · Falla · ¿marcar resuelta? (por cantidad) ${DATO}`, fallaBalones({ over: hoja }), ['EP-C-86']),
  board('E-D38b.dc.html', `D38b · Falla · no se pudo marcar resuelta ${DATO}`, fallaBalones({ failure: 'No pudimos marcar resuelta la falla. Inténtalo de nuevo.' }), ['EP-C-87']),
];
