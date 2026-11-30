// Shared pieces of the second batch of staff reference boards on a phone (05-referencia-*.cjs): the home of the nutritionist, the
// assistant and the coordinator, and the main screen of each big flow. It exports no boards. Conventions are those of
// 00-referencia.cjs (role capsule, title, bell) and of the client reference boards; copy follows apps/staff-mobile/src.
// Sample: Friday 27 November 2026, 09:41, branch Achumani. That day Achumani holds Daniela Ortiz's four classes (I01): 08:00 Mat
// Pilates 4 de 8, 09:00 Reformer Pilates 8 de 8, 11:00 Cadillac 3 de 8 (the next one) and 18:00 Mat Pilates 5 de 8.
const { C, SOMBRA, RADIO, T, h, tx, icon } = require('../../kit/base.cjs');
const { screen } = require('../../kit/shell.cjs');
const P = require('../../kit/parts.cjs');
const S = require('../../kit/states.cjs');
const K = require('../client-phone/30-planes-0-piezas.cjs');
const { interruptor } = require('../client-phone/31-pago-0-piezas.cjs');

const F = { nutri: 'E-N01.dc.html', hoy: 'E-S01.dc.html', coord: 'E-C04.dc.html', buscar: 'E-C02.dc.html', ficha: 'E-C08.dc.html', reservar: 'E-R01.dc.html', pago: 'E-P02.dc.html', congelar: 'E-D09.dc.html',
  caja: 'E-S05.dc.html', contactar: 'E-K01.dc.html', horario: 'E-H01.dc.html', pagos: 'E-M01.dc.html', perfil: 'E-F01.dc.html', avisos: 'E-F06.dc.html', agenda: 'E-I01.dc.html' };
const board = (section) => (file, title, html, covers) => ({ file, title, w: 390, h: 844, html, section, ...(covers ? { covers } : {}) });

// One tab bar per role, as apps/staff-mobile/src/navigation/role-tabs.tsx builds them (the kit carries only two of the five).
const TABS = {
  trainer: [['cal', 'Agenda', F.agenda], ['money', 'Mis pagos', F.pagos], ['user', 'Perfil', F.perfil]],
  assistant: [['cal', 'Hoy', F.hoy], ['users', 'Clientas', F.buscar], ['clock', 'Horario', F.horario], ['lock', 'Caja', F.caja], ['user', 'Perfil']],
  nutritionist: [['cal', 'Agenda', F.nutri], ['clock', 'Disponibilidad'], ['money', 'Mis pagos'], ['user', 'Perfil']],
  coordinator: [['users', 'Clientas', F.coord], ['chat', 'Para contactar', F.contactar], ['clock', 'Horario'], ['money', 'Mis pagos'], ['user', 'Perfil']],
};
// The coordinator's bar holds five tabs and «Para contactar» is the longest label of the app: the columns follow their labels
// (equal columns would break it in two lines or run it into its neighbours) and it keeps one line, as TabLabel does.
const COORD = [62, 100, 62, 72, 60];
const barraCoord = (html) => html.replace('grid-template-columns:repeat(5,minmax(0,1fr));align-items:center', `grid-template-columns:${COORD.map((w) => `${w}px`).join(' ')};align-items:center`).replace(/">Para contactar<\/span>/, 'white-space:nowrap">Para contactar</span>');
// That tab carries how many clients wait (contacts-tab-icon.tsx): a count beside the icon, white on the open tab.
const tabCount = (n, open) => h('span', { style: `position:absolute;left:${17 + COORD[0] + COORD[1] / 2 + 11}px;bottom:${open ? 72 : 68}px;min-width:20px;height:20px;padding:0 5px;box-sizing:border-box;border-radius:10px;display:flex;align-items:center;justify-content:center;${open ? `background:${C.blanco};color:${C.r600};box-shadow:0 0 0 1.5px ${C.r600}` : `background:${C.r600};color:${C.blanco};box-shadow:0 0 0 2px ${C.blanco}`}`, role: 'img', 'aria-label': `${n} clientas para contactar` }, tx('pastilla', String(n)));

// --- headers ------------------------------------------------------------------------------------------------------------------
const role = (text) => h('div', { style: 'display:flex;min-height:26px', 'data-c': 'rol' }, h('span', `display:inline-flex;align-items:center;height:26px;padding:0 11px;border-radius:999px;background:${C.blanco};box-shadow:${SOMBRA.disco}`, tx('etiqueta', text)));
const h1 = (text) => h('h1', `${T['titulo-pagina']}margin:0`, text);
// A tab root's header (RootHeader): the role capsule, the title, and the bell on the roots that carry it.
const head = (roleText, title, bell) => h('div', { style: 'display:flex;flex-direction:column;gap:6px', 'data-c': 'encabezado-inicio' }, role(roleText),
  h('div', 'display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:44px', h1(title), bell !== undefined && P.disc('bell', { badge: bell || null, href: F.avisos, label: 'Notificaciones' })));
const volver = (label, href) => h('a', { style: `display:inline-flex;align-items:center;gap:8px;min-height:44px;align-self:flex-start;color:${C.r600};text-decoration:none`, href: href || '#' },
  h('span', `width:36px;height:36px;border-radius:18px;background:${C.blanco};display:inline-flex;align-items:center;justify-content:center;box-shadow:${SOMBRA.disco}`, icon('back', 18)), tx('compacto-600', label));

// --- the main card and what rides on it -----------------------------------------------------------------------------------------
// `tall` starts the gradient before the corner, so the label of a tall card keeps its contrast (the lighter stop grows with the card).
// main(kids, { fig, figO, pad, gap, href, tall }) — the screen's one rosa profundo card, composed freely; text stays clear of the figure.
const main = (kids, o = {}) => h(o.href ? 'a' : 'div', { style: `${P.HERO}padding:${o.pad || '20px 20px 18px'};display:flex;flex-direction:column;${o.href ? 'text-decoration:none;' : ''}${o.tall ? `background-image:linear-gradient(150deg,#9C6864 -18%,${C.r600} 52%);` : ''}`, 'data-c': 'tarjeta-principal', href: o.href },
  o.fig && P.fig(o.fig, o.figO), h('div', `position:relative;display:flex;flex-direction:column;gap:${o.gap ?? 6}px`, kids));
// Initials in a white circle on the main card (the client's face where staff see it).
const ini = (text, size = 40) => h('span', `width:${size}px;height:${size}px;border-radius:50%;background:${C.blanco};color:${C.r600};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0`, tx('pastilla', text));
const entre = (...kids) => h('div', 'display:flex;align-items:center;justify-content:space-between;gap:8px', kids);
// Initials on rosa profundo, 56 px, ringed in white: the person a detail screen is about (as the client's Perfil).
const cara = (text, size = 56) => h('span', `width:${size}px;height:${size}px;border-radius:50%;background:${C.r600};color:${C.blanco};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;box-shadow:0 0 0 3px ${C.blanco}`, tx(size >= 56 ? 'titulo-lista' : 'pastilla', text));

// --- rows -------------------------------------------------------------------------------------------------------------------------
const raya = (m = 12) => h('div', `height:1px;background:${C.r100};margin:0 ${m}px`);
// A class on a staff list (SessionRow): the hour first, the class, its quiet line, the «Quedan N lugares» note, and the places
// «N de M» at the end; only an exception («Completa», «Ya reservada») takes a label in their place.
const cls = (o) => h(o.href ? 'a' : 'div', { style: `display:flex;align-items:center;gap:10px;padding:10px 12px;min-height:48px;text-decoration:none;color:${C.r600}`, href: o.href, 'data-c': 'fila' }, P.thumb(o.type),
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:1px', tx('titulo-lista', o.hour), tx('compacto-600', o.type), tx('secundario', o.sub), o.note && tx('compacto-600', o.note)),
  o.pill ? P.pill(o.pill) : tx('compacto-600', o.places, 'white-space:nowrap'), o.href && icon('chev', 16));
// The search of Clientas and Hoy (ClientSearchField): a white field with the lens; typing rings it and shows the clear control.
const buscador = (value) => S.field({ icon: 'search', placeholder: 'Nombre, teléfono o correo', value, focus: !!value, right: value ? 'x' : undefined });
const crear = (o = {}) => P.btn('Crear clienta nueva', { kind: 'outline', icon: 'plus', href: '#', small: o.small });

module.exports = [];
Object.assign(module.exports, { F, TABS, tabCount, barraCoord, board, role, h1, head, volver, main, ini, entre, cara, raya, cls, buscador, crear, interruptor, K, P, S, C, SOMBRA, RADIO, T, h, tx, icon, screen });
