// Client tablet, part 1 · Notificaciones (19T), the password pages without a session (20T, 21T) and the account forms (22T–24T).
// 19T · notifications-screen.tsx:186-218: «Marcar leídas» at the end of the title's row (ScreenHeader `action`, wide), the groups in a
//   centred `TabletColumn` of 640. It opens over Inicio and keeps the tab bar.
// 20T, 21T · AuthenticationScreen → auth-tablet-sheet.tsx (`TabletAuthScreen`): the 300 pt logo on the ground (the back disc top
//   left on 20T, `topBar`) and a 560 pt white sheet anchored to the bottom holding the title, the text, the fields and the button.
// 22T · edit-profile-screen.tsx:134-192: a centred `TabletColumn` of 560 (photo card, fields card, «Guardar cambios» ending it).
// 23T · change-password-screen.tsx:84-147: a centred `TabletColumn` of 480 (the three fields, «Guardar contraseña» ending it).
// 24T · close-account-screen.tsx:177-237: `TabletColumns`, equal halves — the lead and what closing does | the confirmation card, and
//   on a tablet the actions close that card (`wide ? actions : null`) instead of the phone's pinned footer panel.
// Copy and sample as on the phone boards 16-notificaciones-a, 10-acceso-d, 55-cuenta-*.
const M = require('./10-muestra-0-piezas.cjs');
const B = require('../client-phone/10-acceso-0-base.cjs');
const A = require('../client-phone/55-cuenta-0-piezas.cjs');
const { screen } = require('../../kit/shell.cjs');
const { SOMBRA, T, icon } = require('../../kit/base.cjs');
const { P, S, C, h, tx, tarea, columna, mitades, tabs } = M;

const L = { inicio: '02T-inicio.dc.html', perfil: '18T-perfil.dc.html', login: '01T-iniciar-sesion.dc.html' };
const atras = (text, href) => h('a', { style: `display:inline-flex;align-items:center;gap:8px;min-height:44px;align-self:flex-start;color:${C.r600};text-decoration:none`, href },
  h('span', `width:36px;height:36px;border-radius:18px;background:${C.blanco};display:inline-flex;align-items:center;justify-content:center;box-shadow:${SOMBRA.disco}`, icon('back', 18)), tx('compacto-600', text));

// --- 19T · Notificaciones -----------------------------------------------------------------------------------------------------
const cabecera = h('div', { style: 'display:flex;flex-direction:column;gap:8px', 'data-c': 'encabezado' }, atras('Inicio', L.inicio),
  h('div', 'display:flex;align-items:flex-end;justify-content:space-between;gap:16px', tx('titulo-pagina', 'Notificaciones', '', { tag: 'h1', attrs: { style: `${T['titulo-pagina']}margin:0` } }), P.smallBtn('Marcar leídas', 'check')));
const disc = (ic, unread) => h('span', `width:40px;height:40px;border-radius:20px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;${unread ? `background:${C.r600};color:${C.blanco}` : `background:${C.r100};color:${C.r600}`}`, icon(ic, 20));
const aviso = (n, unread) => h('div', 'display:flex;flex-direction:column;padding:12px 16px',
  h('a', { style: `display:flex;gap:12px;min-height:44px;text-decoration:none;color:${C.r600}`, href: '#' }, disc(n.icon, unread),
    h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:3px',
      h('span', 'display:flex;justify-content:space-between;align-items:baseline;gap:8px', tx('titulo-fila', n.title, 'flex:1;min-width:0'),
        h('span', 'display:inline-flex;align-items:center;gap:6px;flex-shrink:0', tx('secundario', n.when), unread && h('span', { style: `width:8px;height:8px;border-radius:4px;background:${C.r600}`, role: 'img', 'aria-label': 'Nueva' }))),
      tx('secundario', n.text))),
  n.action && h('a', { style: `display:inline-flex;align-items:center;min-height:44px;margin:-4px 0 -10px 52px;align-self:flex-start;color:${C.r600}`, href: '#' }, tx('enlace-secundario', n.action)));
const grupo = (title, list, unread) => [P.sec(title), P.card(list.map((n, i) => [i > 0 && h('div', `height:1px;background:${C.r100};margin:0 16px`), aviso(n, unread)]), 'overflow:hidden', { 'data-c': 'lista' })];
const N = [
  { icon: 'money', title: 'Pago confirmado', when: 'Hace 5 minutos', text: 'Tu pago fue confirmado. ¡Ya puedes reservar clases!', action: 'Reservar una clase' },
  // The hour reminder of mié 25's 09:00 Mat Pilates (class-reminders.ts: sent from 2 h before, «Hoy tienes …»), still unread.
  { icon: 'clock', title: 'Recordatorio', when: 'Hace 2 días', text: 'Hoy tienes Mat Pilates a las 09:00.', action: 'Ver mis reservas' },
  { icon: 'snow', title: 'Congelamiento aprobado', when: 'Ayer, 18:30', text: 'Aprobamos tu congelamiento del 7 al 13 de diciembre. Tu plan ahora vence el 3 de marzo.', action: 'Ver mi plan' },
  { icon: 'leaf', title: 'Recordatorio', when: 'Hace 4 días', text: 'Recordatorio: tu evaluación nutricional es mañana a las 10:00.', action: 'Ver mi evaluación' },
];
const notificaciones = screen({ w: M.W, h: M.H, tabs, on: 0, deco: 'none', gap: 14, body: [cabecera, columna(640, [...grupo('Nuevas · 2', N.slice(0, 2), true), ...grupo('Anteriores', N.slice(2), false)])] });

// --- 20T, 21T · the logo on the ground and the 560 sheet (as the reference 01T) -----------------------------------------------
const hoja = (kids, back) => screen({ w: M.W, h: M.H, gap: 0, deco: 'none', over: back, body: [
  h('div', 'flex:1;display:flex;align-items:center;justify-content:center', h('img', { src: 'emma-logo.png', alt: 'Emma Pilates Studio', style: 'width:300px' })),
  h('div', { style: `align-self:center;width:560px;box-sizing:border-box;margin-bottom:-34px;padding:34px 40px 52px;background:${C.blanco};border-radius:28px 28px 0 0;box-shadow:${SOMBRA.flotante};display:flex;flex-direction:column;gap:14px`, 'data-c': 'hoja-de-acceso' }, kids)] });
const recuperar = hoja([P.title('Recuperar contraseña'), S.para('Te enviaremos un enlace para restablecer tu contraseña.'), B.fld({ label: 'Correo electrónico', hint: 'Ej.: tu@correo.com' }), h('div', 'height:2px'), P.btn('Enviar enlace', { href: '#' })],
  h('div', 'position:absolute;left:32px;top:44px', atras('Iniciar sesión', L.login)));
const crear = hoja([tx('etiqueta', 'Activar cuenta'), P.title('Crea tu contraseña').replace('margin:7px 0 0', 'margin:0'), S.para('Elegir tu contraseña activa tu cuenta y confirma tu correo. Luego inicias sesión con ella.'),
  B.fld({ label: 'Contraseña nueva', placeholder: 'Mínimo 8 caracteres', secret: true }), B.fld({ label: 'Confirmar contraseña', placeholder: 'Repite la contraseña', secret: true }), h('div', 'height:2px'), P.btn('Activar cuenta', { href: L.login })]);

// --- 22T, 23T · the forms in their centred column ------------------------------------------------------------------------------
const editar = tarea({ title: 'Editar perfil', back: 'Perfil', href: L.perfil, body: columna(560, [A.foto(), A.campos(), P.btn('Guardar cambios', { href: L.perfil })], 12) });
const contrasena = tarea({ title: 'Cambiar contraseña', back: 'Perfil', href: L.perfil, body: columna(480, [A.tarjeta([A.fld({ label: 'Contraseña actual', secret: true }), A.fld({ label: 'Contraseña nueva', secret: true }), A.fld({ label: 'Confirmar contraseña', secret: true })]), h('div', 'height:2px'), P.btn('Guardar contraseña', { href: L.perfil })], 12) });

// --- 24T · Cerrar mi cuenta (C24's pieces, composed again: 55-cuenta-c exports only its boards) ---------------------------------
const ICON = [['Cancelamos', 'cal'], ['Sales', 'cal'], ['Tu plan', 'card'], ['Cerramos', 'out'], ['Tu correo', 'mail']];
const CARD = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0"><rect x="3" y="6" width="18" height="12.500" rx="2.500"/><path d="M3 10.500h18M7 15h3.500"/></svg>';
const glifo = (line) => { const ic = (ICON.find(([k]) => line.startsWith(k)) || [0, 'alert'])[1]; return ic === 'card' ? CARD : A.any(ic, 16); };
const linea = (text, i) => h('div', `display:flex;align-items:flex-start;gap:12px;padding:10px 14px;${i ? `border-top:1px solid ${C.r100};` : ''}`,
  h('span', `width:32px;height:32px;border-radius:16px;background:${C.r100};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0`, glifo(text)), tx('cuerpo', text, 'flex:1;min-width:0;padding-top:5px'));
const TODO = ['Cancelamos tus 3 reservas futuras y tu evaluación nutricional pendiente. No se descuenta nada.', 'Sales de 1 lista de espera.', 'Tu plan Trimestral 36 clases termina hoy. No se devuelve dinero y pierdes las 35 clases que te quedan.',
  'Cerramos tu sesión en todos tus dispositivos.', 'Tu correo queda libre por si quieres registrarte de nuevo.'];
const consentimiento = h('a', { style: `display:flex;align-items:flex-start;gap:12px;min-height:44px;padding:4px 0;color:${C.r600};text-decoration:none`, href: '#', role: 'checkbox', 'aria-checked': 'false' },
  h('span', `width:22px;height:22px;margin-top:1px;border-radius:6px;box-sizing:border-box;flex-shrink:0;background:${C.blanco};border:1.5px solid ${C.r400}`),
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:4px', tx('cuerpo', 'Quiero seguir recibiendo promociones de Emma Pilates Studio'), tx('secundario', 'Guardamos solo tu nombre, correo y teléfono para enviarte promociones. Puedes pedir que paremos cuando quieras.')));
const confirmar = A.tarjeta([tx('secundario', 'Borramos tu nombre, correo, teléfono y foto. El estudio conserva tus pagos y tus clases sin tus datos, para su contabilidad.'), consentimiento,
  A.fld({ label: 'Tu contraseña, para confirmar', placeholder: 'Tu contraseña', secret: true }),
  h('div', { style: 'display:flex;flex-direction:column;gap:8px;margin-top:4px', 'data-c': 'pie-de-accion' }, P.btn('Cerrar mi cuenta', { kind: 'off' }), tx('secundario', 'Escribe tu contraseña para confirmar', 'text-align:center'), P.link('Cancelar', { href: L.perfil }))]);
const cerrar = tarea({ title: 'Cerrar mi cuenta', back: 'Perfil', href: L.perfil, body: mitades([A.tarjeta(tx('titulo-fila', 'Esto pasa al cerrar tu cuenta en Emma Pilates Studio:')), P.card(TODO.map(linea), 'overflow:hidden', { 'data-c': 'lista' })], confirmar) });

const board = M.board('Clientas en tablet · avisos y cuenta');
module.exports = [
  board('19T-notificaciones.dc.html', '19T · Notificaciones', notificaciones, { repoName: '19T Notificaciones (Tablet).dc.html' }),
  board('20T-recuperar-contrasena.dc.html', '20T · Recuperar contraseña', recuperar, { repoName: '20T Recuperar Contraseña (Tablet).dc.html' }),
  board('21T-crear-contrasena.dc.html', '21T · Crea tu contraseña (activar cuenta)', crear, { repoName: '21T Crear Contraseña (Tablet).dc.html' }),
  board('22T-editar-perfil.dc.html', '22T · Editar perfil', editar, { repoName: '22T Editar Perfil (Tablet).dc.html' }),
  board('23T-cambiar-contrasena.dc.html', '23T · Cambiar contraseña', contrasena, { repoName: '23T Cambiar Contraseña (Tablet).dc.html' }),
  board('24T-cerrar-mi-cuenta.dc.html', '24T · Cerrar mi cuenta', cerrar, { repoName: '24T Cerrar Mi Cuenta (Tablet).dc.html' }),
];
