// Notificaciones of the client app (packages/mobile-core/src/notifications/notifications-screen.tsx, notification-row.tsx;
// actions in apps/client-mobile/src/notifications/notification-actions.ts). It opens over Inicio and keeps the tab bar.
// Titles and messages are the ones the backend writes (apps/backend/src: «Pago confirmado», «Recordatorio», «Congelamiento aprobado»).
const { C, SOMBRA, T, h, tx, icon } = require('../../kit/base.cjs');
const { screen } = require('../../kit/shell.cjs');
const P = require('../../kit/parts.cjs');
const S = require('../../kit/states.cjs');

const tabs = P.TABS.client;
const INICIO = 'C02-inicio-con-plan.dc.html';
const board = (file, title, html, covers) => ({ file, title, w: 390, h: 844, html, section: 'Notificaciones', ...(covers ? { covers } : {}) });

// The system header with its back control, plus the screen's one header action («Marcar leídas») at the end of the back row.
const head = (o = {}) => h('div', { style: 'display:flex;flex-direction:column;gap:8px', 'data-c': 'encabezado' },
  h('div', 'display:flex;align-items:center;justify-content:space-between;gap:8px',
    h('a', { style: `display:inline-flex;align-items:center;gap:8px;min-height:44px;color:${C.r600};text-decoration:none`, href: INICIO },
      h('span', `width:36px;height:36px;border-radius:18px;background:${C.blanco};display:inline-flex;align-items:center;justify-content:center;box-shadow:${SOMBRA.disco}`, icon('back', 18)), tx('compacto-600', 'Inicio')),
    o.markRead && P.smallBtn('Marcar leídas', 'check')),
  tx('titulo-pagina', 'Notificaciones', '', { tag: 'h1', attrs: { style: `${T['titulo-pagina']}margin:0` } }));

// One notice: topic icon (filled while unread, plus the dot), title and time, message, and its direct action when it has one.
const disc = (ic, unread) => h('span', `width:40px;height:40px;border-radius:20px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;${unread ? `background:${C.r600};color:${C.blanco}` : `background:${C.r100};color:${C.r600}`}`, icon(ic, 20));
const notice = (n, unread) => h('div', 'flex:1;min-width:0;display:flex;flex-direction:column;padding:12px 14px',
  h('a', { style: `display:flex;gap:12px;min-height:44px;text-decoration:none;color:${C.r600}`, href: '#' }, disc(n.icon, unread),
    h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:3px',
      h('span', 'display:flex;justify-content:space-between;align-items:baseline;gap:8px', tx('titulo-fila', n.title, 'flex:1;min-width:0'),
        h('span', 'display:inline-flex;align-items:center;gap:6px;flex-shrink:0', tx('secundario', n.when), unread && h('span', { style: `width:8px;height:8px;border-radius:4px;background:${C.r600}`, role: 'img', 'aria-label': 'Nueva' }))),
      tx('secundario', n.text))),
  n.action && h('a', { style: `display:inline-flex;align-items:center;min-height:44px;margin:-4px 0 -10px 52px;align-self:flex-start;color:${C.r600}`, href: '#' }, tx('enlace-secundario', n.action)));
// Swiped to the left (swipe-to-remove.tsx): «Borrar» shows at the right. It ends something, so it takes the Destructivo role.
const swiped = (n) => h('div', 'display:flex;align-items:stretch', notice(n, true),
  h('a', { style: `width:96px;flex-shrink:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:44px;background:${C.r50};border-left:1px solid ${C.r200};color:${C.destructivo};text-decoration:none`, href: 'C19d-notificaciones-deshacer.dc.html' }, icon('trash', 20), tx('boton-chico', 'Borrar')));
const group = (title, list, unread, o = {}) => [P.sec(title), P.card(list.map((n, i) => [i > 0 && h('div', `height:1px;background:${C.r100};margin:0 14px`), o.swipe === i ? swiped(n) : h('div', 'display:flex', notice(n, unread))]), 'overflow:hidden', { 'data-c': 'lista' })];

const N = {
  pago: { icon: 'money', title: 'Pago confirmado', when: 'Hace 5 minutos', text: 'Tu pago fue confirmado. ¡Ya puedes reservar clases!', action: 'Reservar una clase' },
  clase: { icon: 'clock', title: 'Recordatorio', when: 'Hace 3 horas', text: 'Mañana tienes Reformer Pilates a las 10:00.', action: 'Ver mis reservas' },
  congelar: { icon: 'snow', title: 'Congelamiento aprobado', when: 'Ayer, 18:30', text: 'Aprobamos tu congelamiento del 7 al 13 de diciembre. Tu plan ahora vence el 3 de marzo.', action: 'Ver mi plan' },
  evaluacion: { icon: 'leaf', title: 'Recordatorio', when: 'Hace 4 días', text: 'Recordatorio: tu evaluación nutricional es mañana a las 10:00.', action: 'Ver mi evaluación' },
  // A notice the client app has no screen for carries no action link (notification-actions.ts).
  semana: { icon: 'chat', title: 'Tu primera semana', when: 'Hace 6 días', text: '¿Cómo te sentiste en tus primeras clases? Si tienes alguna duda sobre los ejercicios o el nivel, cuéntale a tu instructora: estamos para acompañarte.' },
};
const denied = P.note('bell', 'Las notificaciones están desactivadas en este dispositivo. Actívalas para enterarte a tiempo de cambios y recordatorios.', { action: 'Abrir Ajustes' });
const page = (body, over) => screen({ tabs, on: 0, gap: 10, body, over });
const earlier = group('Anteriores', [N.congelar, N.evaluacion], false);

const lista = page([head({ markRead: true }), ...group('Nuevas · 2', [N.pago, N.clase], true), ...earlier]);
const deslizar = page([head({ markRead: true }), ...group('Nuevas · 2', [N.pago, N.clase], true, { swipe: 0 }), ...earlier]);
const deshacer = page([head({ markRead: true }), ...group('Nuevas · 1', [N.clase], true), ...earlier], S.toast('Notificación borrada', { icon: 'trash', action: 'Deshacer', bottom: 104 }));
const desactivadas = page([head({ markRead: true }), denied, ...group('Nuevas · 2', [N.pago, N.clase], true), ...group('Anteriores', [N.congelar], false)]);
const soloLeidas = page([head(), ...group('Anteriores', [N.congelar, N.evaluacion, N.semana], false)]);
const vacio = (o = {}) => page([head(), o.denied && denied, S.empty({ fig: 'side.png', title: 'No tienes notificaciones.', text: 'Aquí te avisaremos sobre tus clases, pagos y evaluaciones.', action: P.btn('Volver al inicio', { href: INICIO }) })]);
// Loading draws the list: two groups of notices in bone.
const boneNotice = () => h('div', 'display:flex;gap:12px;padding:14px', S.bone(40, 40, 20), h('span', 'flex:1;display:flex;flex-direction:column;gap:8px', S.bone('52%', 14), S.bone('88%', 12, 6), S.bone('34%', 12, 6)));
const boneGroup = (n) => [S.bone(110, 18), P.card(Array.from({ length: n }, (_, i) => [i > 0 && h('div', `height:1px;background:${C.r100};margin:0 14px`), boneNotice()]), 'overflow:hidden')];
const cargando = page([head(), h('div', { style: 'display:flex;flex-direction:column;gap:10px;margin-top:6px', role: 'status', 'aria-label': 'Cargando notificaciones', 'data-c': 'cargando' }, boneGroup(2), h('span', 'height:4px'), boneGroup(3))]);
const error = page([head(), S.error({ icon: 'alert', text: 'No pudimos cargar tus notificaciones.', retry: 'Reintentar', retryKind: 'solid' })]);

module.exports = [
  board('C19-notificaciones.dc.html', 'C19 · Notificaciones', lista),
  board('C19c-notificaciones-deslizar.dc.html', 'C19c · Notificaciones · deslizar para borrar', deslizar),
  board('C19d-notificaciones-deshacer.dc.html', 'C19d · Notificaciones · borrada, con Deshacer', deshacer),
  board('C19h-notificaciones-lista-permiso-apagado.dc.html', 'C19h · Notificaciones · lista con el permiso desactivado', desactivadas, ['CP-A-43']),
  board('C19i-notificaciones-solo-leidas.dc.html', 'C19i · Notificaciones · solo leídas, una sin acción', soloLeidas, ['CP-A-44']),
  board('C19b-notificaciones-vacio.dc.html', 'C19b · Notificaciones vacío (permiso apagado)', vacio({ denied: true })),
  board('C19g-notificaciones-vacio-con-permiso.dc.html', 'C19g · Notificaciones vacío (permiso activado)', vacio(), ['CP-A-42']),
  board('C19e-notificaciones-cargando.dc.html', 'C19e · Notificaciones · cargando', cargando, ['CP-A-40']),
  board('C19f-notificaciones-error.dc.html', 'C19f · Notificaciones · error al cargar', error, ['CP-A-41']),
];
