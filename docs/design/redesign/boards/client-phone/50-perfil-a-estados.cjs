// «Perfil» · its states: loading and failure (profile-screen.tsx), the page's end with «Cerrar sesión» and the footer, the
// logout sheet, the «Contraseña actualizada» notice, and the inventory states of «Plan actual» and of the notification count
// (rows 36–38). The biometric switch and its system alerts are in 50-perfil-b-biometria.cjs.
const K = require('./50-perfil-0-piezas.cjs');
const { P, S, h, L, perfil, POR_VENCER, VENCIDO, toast, screen, tabs } = K;

const board = K.board('Perfil');

// Loading: the shape of the page (identity, «Editar», the plan card, a group) under the real header (LoadingState, «Cargando perfil»).
const cargando = screen({ tabs, on: 3, deco: 'plank', gap: 10, body: [P.title('Perfil'),
  h('div', { style: 'display:flex;flex-direction:column;gap:10px', role: 'status', 'aria-label': 'Cargando perfil', 'data-c': 'cargando' },
    h('div', 'display:flex;align-items:center;gap:14px;margin-top:4px', S.bone(68, 68, 34), h('span', 'flex:1;display:flex;flex-direction:column;gap:8px', S.bone('58%', 18), S.bone('70%', 12), S.bone('48%', 12))),
    S.bone(96, 44, 22),
    P.card(h('div', 'display:flex;align-items:center;gap:14px', S.bone(72, 72, 36), h('span', 'flex:1;display:flex;flex-direction:column;gap:8px', S.bone('34%', 12), S.bone('62%', 16), S.bone('44%', 12))), 'padding:14px'),
    S.bone(80, 18, 8, 'margin-top:6px'), S.boneList(3))] });
const fallo = screen({ tabs, on: 3, deco: 'plank', gap: 10, body: [P.title('Perfil'), S.error({ icon: 'alert', text: 'No pudimos cargar tu perfil.', retry: 'Reintentar', retryKind: 'solid' })] });

// The end of the page: «Ayuda», «Cerrar sesión» and the footer (follow-ups 292 and 293).
const ABAJO = 410;
const abajo = (o = {}) => perfil({ scroll: ABAJO, hide: 4, bio: ['ios', false], ...o });
const salir = abajo({ over: S.sheet({ title: '¿Cerrar sesión?', text: 'Vuelves al inicio de sesión y tendrás que entrar de nuevo con tu correo y contraseña.',
  actions: [P.btn('Cerrar sesión', { kind: 'danger', href: 'C01h-iniciar-sesion-hoja-con-logo.dc.html' }), P.link('Cancelar', { href: L.abajo })] }) });

module.exports = [
  board('C18a-perfil-cargando-error.dc.html', 'C18a · Perfil · cargando', cargando),
  board('C18a2-perfil-error.dc.html', 'C18a2 · Perfil · no pudimos cargar tu perfil', fallo),
  board(L.abajo, 'C18s · Perfil · desplazado hasta abajo', abajo()),
  board(L.salir, 'C18l · Hoja «¿Cerrar sesión?»', salir),
  board('C18t-perfil-contrasena-actualizada.dc.html', 'C18t · Perfil · contraseña actualizada', perfil({ over: toast('Contraseña actualizada') })),
  board('C18p1-perfil-plan-por-vencer.dc.html', 'C18p1 · Perfil · «Plan actual» por vencer', perfil({ plan: POR_VENCER }), ['CP-D-36']),
  board('C18p2-perfil-plan-vencido.dc.html', 'C18p2 · Perfil · «Plan actual» vencido', perfil({ plan: VENCIDO }), ['CP-D-37']),
  board('C18p3-perfil-sin-plan-sin-telefono.dc.html', 'C18p3 · Perfil · sin plan, nada sin leer, sin teléfono y sin biometría', perfil({ plan: { none: true }, unread: null, phone: false }), ['CP-D-38']),
];
module.exports.ABAJO = ABAJO;
