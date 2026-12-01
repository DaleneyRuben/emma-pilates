// «Notificaciones» of the team (profile/staff-notifications-screen.tsx; notifications/notification-entries.tsx,
// notification-groups.ts, review-notices.ts, review-sections.tsx; mobile-core SwipeToRemove, useNotificationRemoval).
// The approved E-F06 (Daniela, from the bell on «Mi agenda») is the model. The inbox keeps the bar of the tab it opens from:
// the trainer's and nutritionist's Agenda, the administrator's Pagos (the bell on «Hoy»), Perfil for the others.
// The administrator's receipts and freezes are not grouped: «Por revisar» on top, «Ya revisados» under it (E-F07).
const Y = require('./70-perfil-0-piezas.cjs');
const { G, P, S, C, h, tx, icon, avisos, aviso, lista, denegado, seccion, pendiente, decidido, REV, HECHO, COMENTARIOS, F } = Y;
const board = Y.X.board('Notificaciones');

// --- Daniela (E-F06) ------------------------------------------------------------------------------------------------------------
const ASIGNADAS = { icon: 'cal', unread: true, group: true, text: '3 clases asignadas', when: '1 sin leer · Ayer, 19:40' };
const CANCELADA = { icon: 'cal', unread: true, text: 'Tu clase de Mat Pilates del jueves 26 de noviembre, 18:00 se canceló: no llegó al mínimo de 3 reservas.', when: 'Ayer, 15:00' };
const PAGO = { icon: 'money', text: 'Te pagamos Bs 2.340 por octubre. Mira el detalle en Mis pagos.', when: 'Hace 25 días' };
const HIJAS = [
  { indent: true, unread: true, text: 'Se te asignó una clase: Reformer Pilates, sáb 28 nov · 08:00.', when: 'Ayer, 19:40' },
  { indent: true, text: 'Se te asignó una clase: Mat Pilates, lun 30 nov · 18:00.', when: 'Ayer, 12:10' },
  { indent: true, text: 'Se te asignó una clase: Cadillac, mar 1 dic · 11:00.', when: 'Hace 3 días' },
];
const leido = (n) => ({ ...n, unread: false, when: n.when.replace('1 sin leer · ', '') });
const daniela = (body, o = {}) => avisos(G.daniela, { on: 0, back: 'Agenda', href: F.agenda, markAll: o.markAll !== false, body, over: o.over });

// Swiped to the left: «Borrar» shows at the right, in Destructivo (it ends the notice), as the client's C19c.
const deslizada = (n) => h('div', 'display:flex;align-items:stretch', h('div', 'flex:1;min-width:0', aviso(n)),
  h('a', { style: `width:96px;flex-shrink:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:44px;background:${C.r50};border-left:1px solid ${C.r200};color:${C.destructivo};text-decoration:none`, href: 'E-F15a.dc.html' }, icon('trash', 20), tx('boton-chico', 'Borrar')));
const deslizar = daniela([P.card([aviso(ASIGNADAS), Y.X.raya(14), h('div', 'overflow:hidden', deslizada(CANCELADA)), Y.X.raya(14), aviso(PAGO)], 'overflow:hidden', { 'data-c': 'lista' })]);
const borrada = daniela([lista([ASIGNADAS, PAGO])], { over: S.toast('Notificación borrada', { icon: 'trash', action: 'Deshacer', bottom: 104 }) });
const permiso = daniela([denegado(), lista([ASIGNADAS, CANCELADA, PAGO])]);
const abierto = daniela([lista([{ ...ASIGNADAS, open: true }, ...HIJAS, CANCELADA, PAGO])]);
const todoLeido = daniela([lista([leido(ASIGNADAS), leido(CANCELADA), PAGO])], { markAll: false });

// --- empty ------------------------------------------------------------------------------------------------------------------------
const vacio = (back, onPress) => S.empty({ fig: 'side.png', title: 'No tienes notificaciones.', text: 'Te avisaremos aquí cuando haya algo que necesite tu atención.', action: P.btn(back, { kind: 'outline', href: onPress }) });
const vaciaNutri = avisos(G.gabriela, { on: 0, back: 'Agenda', href: F.nutri, body: [vacio('Volver a mi agenda', F.nutri)] });
const vaciaCoord = avisos(G.ana, { back: 'Perfil', href: 'E-F31.dc.html', body: [vacio('Volver', 'E-F31.dc.html')] });

// --- Gabriela: the evaluation groups ------------------------------------------------------------------------------------------------
const nutri = avisos(G.gabriela, { on: 0, back: 'Agenda', href: F.nutri, markAll: true, body: [lista([
  { icon: 'leaf', unread: true, group: true, text: '3 evaluaciones agendadas', when: '1 sin leer · Hace 2 horas' },
  { icon: 'leaf', group: true, text: '2 evaluaciones reprogramadas', when: 'Ayer, 17:30' },
  { icon: 'leaf', group: true, text: '2 evaluaciones canceladas', when: 'Hace 2 días' }])] });

// --- Patricia, from the bell on «Hoy» ---------------------------------------------------------------------------------------------
const FALLAS = { icon: 'tool', group: true, text: '2 fallas de equipos', when: 'Hace 48 minutos' };
const GRUPO_COM = { icon: 'chat', unread: true, group: true, text: '3 comentarios', when: '1 sin leer · Hace 21 minutos' };
const patricia = (body, o = {}) => avisos(G.patricia, { on: 0, back: 'Hoy', href: 'E-D01.dc.html', markAll: true, body, scroll: o.scroll, hide: o.hide, over: o.over });
const revisar = () => seccion('Por revisar', [REV.mariana, REV.sofia, REV.fabiola, REV.valeria], pendiente);
const revisados = () => seccion('Ya revisados', [HECHO.pago, HECHO.lucia, HECHO.carolina], decidido, true);
const resto = (open) => lista([open ? { ...GRUPO_COM, open: true } : GRUPO_COM, ...(open ? COMENTARIOS.map((n) => ({ ...n, indent: true })) : []),
  open && h('div', 'padding:0 14px 4px 66px', P.link('Ver todos los comentarios', { center: false, href: F.comentarios })), FALLAS].filter(Boolean));
const admin = patricia([revisar(), revisados(), resto(false)]);
const adminAbajo = patricia([revisar(), revisados(), resto(false)], { scroll: 474, hide: 1 });
const comentarios = patricia([revisar(), revisados(), resto(true)], { scroll: 781, hide: 2 });
// A server that sends no review details keeps the old grouped rows: the data of this board only.
const grupos = patricia([lista([FALLAS, { icon: 'snow', group: true, text: '2 pedidos de congelamiento', when: 'Ayer, 18:10' },
  { icon: 'money', unread: true, group: true, text: '3 comprobantes recibidos', when: '1 sin leer · Hace 34 minutos' }, { icon: 'check', group: true, text: '2 pagos confirmados', when: 'Hace 1 hora' }, GRUPO_COM])]);

module.exports = [
  board('E-F07.dc.html', 'F07 · Notificaciones (administradora) · por revisar (tres comprobantes y un congelamiento)', admin, ['EP-C-107']),
  board('E-F07a.dc.html', 'F07a · Notificaciones (administradora) · desplazado: ya revisados, decididos hoy y retirado por la clienta', adminAbajo, ['EP-C-108', 'EP-C-109']),
  board('E-F20.dc.html', 'F20 · Notificaciones (administradora) · comentarios con su texto', comentarios),
  board('E-F07b.dc.html', 'F07b · Notificaciones (administradora) · otras etiquetas de grupo (dato de este tablero: avisos sin detalle de revisión)', grupos, ['EP-C-110']),
  board('E-F06d.dc.html', 'F06d · Notificaciones (nutricionista) · grupos de evaluaciones', nutri, ['EP-C-110']),
  board('E-F15.dc.html', 'F15 · Notificaciones · deslizar para borrar', deslizar),
  board('E-F15a.dc.html', 'F15a · Notificaciones · borrada, con «Deshacer»', borrada),
  board('E-F06a.dc.html', 'F06a · Notificaciones · permiso desactivado: tarjeta sobre la lista', permiso, ['EP-C-103']),
  board('E-F06b.dc.html', 'F06b · Notificaciones · grupo «3 clases asignadas» abierto', abierto, ['EP-C-105']),
  board('E-F06c.dc.html', 'F06c · Notificaciones · todo leído, tras «Marcar todo leído»', todoLeido, ['EP-C-106']),
  board('E-F08.dc.html', 'F08 · Notificaciones · vacías (nutricionista; dato de este tablero: sin avisos)', vaciaNutri),
  board('E-F08a.dc.html', 'F08a · Notificaciones · vacías, rol sin agenda (coordinadora; dato de este tablero: sin avisos)', vaciaCoord, ['EP-C-104']),
];
