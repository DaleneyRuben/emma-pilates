// Shared pieces of the second batch of staff reference boards on a tablet (05-referencia-*.cjs): the same screens, words and
// sample as the phone boards staff-phone/05-referencia-*.cjs, in the layout apps/staff-mobile/src renders at 834 pt. It exports
// no boards. How the code lays a staff screen out on a tablet (`useIsTablet`, width ≥ 768):
//   · the header band always reaches the screen's edges (mobile-core ui/screen-header.tsx:160-170, `useBandBleed`), even when
//     the screen sits in a column: the title starts at the page's left edge and the bell ends at its right edge;
//   · `CenteredCard` (assistant/assistant-layout.tsx:9-23) and the screens' own `tablet` style keep the body in a centred column
//     of 520, 560 or 640; `TabletGrid` (assistant-layout.tsx:27-42) lays loose cards two to a row (48 % each);
//   · Clientas is list and detail (assistant/client-search-screen.tsx:84-93): a 360 pt search panel, a hairline, the client's
//     panel in the rest (client-panel.tsx); every other screen stretches the phone layout between the page's margins.
// Shell and header conventions are those of 00-referencia.cjs (role capsule, title, bell; the kit's floating tab bar, 460 wide);
// the column, grid and full-width main card helpers are the client tablet's (client-tablet/10-muestra-0-piezas.cjs).
const X = require('../staff-phone/05-referencia-0-piezas.cjs');
const M = require('../client-tablet/10-muestra-0-piezas.cjs');
const { elige } = require('../client-tablet/30-0-piezas.cjs');
const { P, S, C, SOMBRA, RADIO, T, h, tx, icon, screen } = X;

const W = 834; const H = 1194;
const F = { nutri: 'E-N01T-mi-agenda.dc.html', hoy: 'E-S01T-hoy.dc.html', coord: 'E-C04T-buscar-clienta.dc.html', buscar: 'E-C02T-buscar-clienta-con-ficha.dc.html', reservar: 'E-R01T-reservar-una-clase.dc.html',
  pago: 'E-P02T-registrar-pago.dc.html', congelar: 'E-D09T-revisar-congelamiento.dc.html', caja: 'E-S05T-cerrar-caja.dc.html', contactar: 'E-K01T-para-contactar.dc.html', horario: 'E-H01T-horario.dc.html',
  pagos: 'E-M01T-mis-pagos.dc.html', perfil: 'E-F01T-perfil.dc.html', avisos: 'E-F06T-notificaciones.dc.html', agenda: 'E-I01T-mi-agenda-con-lista.dc.html' };
const board = (section) => (file, title, html, covers) => ({ file, title, w: W, h: H, html, section, ...(covers ? { covers } : {}) });

// The phone module's tab lists (navigation/role-tabs.tsx), pointing at the tablet boards.
const TABS = {
  trainer: [['cal', 'Agenda', F.agenda], ['money', 'Mis pagos', F.pagos], ['user', 'Perfil', F.perfil]],
  assistant: [['cal', 'Hoy', F.hoy], ['users', 'Clientas', F.buscar], ['clock', 'Horario', F.horario], ['lock', 'Caja', F.caja], ['user', 'Perfil']],
  nutritionist: [['cal', 'Agenda', F.nutri], ['clock', 'Disponibilidad'], ['money', 'Mis pagos'], ['user', 'Perfil']],
  coordinator: [['users', 'Clientas', F.coord], ['chat', 'Para contactar', F.contactar], ['clock', 'Horario'], ['money', 'Mis pagos'], ['user', 'Perfil']],
};
Object.keys(TABS).forEach((k) => TABS[k].forEach((t, i) => { if (t[1] !== X.TABS[k][i][1]) throw new Error(`tabs of ${k} differ from the phone module`); }));
// The coordinator's five tabs in the 460 bar: the columns follow their labels so «Para contactar» keeps one line (as on the phone).
const COORD = [84, 116, 84, 92, 84];
const barraCoord = (html) => html.replace('grid-template-columns:repeat(5,minmax(0,1fr));align-items:center', `grid-template-columns:${COORD.map((w) => `${w}px`).join(' ')};align-items:center`).replace(/">Para contactar<\/span>/, 'white-space:nowrap">Para contactar</span>');
// contacts-tab-icon.tsx: how many clients wait, beside that tab's icon; white on the open tab.
const tabCount = (n, open) => h('span', { style: `position:absolute;left:${(W - 460) / 2 + 1 + COORD[0] + COORD[1] / 2 + 11}px;bottom:${open ? 72 : 68}px;min-width:20px;height:20px;padding:0 5px;box-sizing:border-box;border-radius:10px;display:flex;align-items:center;justify-content:center;${open ? `background:${C.blanco};color:${C.r600};box-shadow:0 0 0 1.5px ${C.r600}` : `background:${C.r600};color:${C.blanco};box-shadow:0 0 0 2px ${C.blanco}`}`, role: 'img', 'aria-label': `${n} clientas para contactar` }, tx('pastilla', String(n)));

// --- screens ----------------------------------------------------------------------------------------------------------------------
// A tab root, or a screen that keeps the tab bar.
// Staff screens keep 16 pt side margins on a tablet too: each sets `paddingHorizontal: spacing.lg`, and the 40 pt tablet margin of
// mobile-core ui/screen.tsx:93-96 applies only inside the client app's `WideScreens`.
const SIDE = 16;
const raiz = (o) => screen({ w: W, h: H, gap: 14, side: SIDE, ...o });
// A task (role-tabs.tsx `taskRoutes`): back control with the previous screen's name, no tab bar, only the top-right blob.
const tarea = (o) => screen({ w: W, h: H, side: SIDE, deco: 'none', bg: M.BG, gap: o.gap ?? 14, over: o.over, body: [P.title(o.title, { back: o.back, href: o.href }), o.body] });
// RootHeader: the role capsule, the title and, on the roots that carry it, the bell at the end of the title's row.
const head = (roleText, title, bell) => h('div', { style: 'display:flex;flex-direction:column;gap:6px', 'data-c': 'encabezado-inicio' }, roleText && X.role(roleText),
  h('div', 'display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:44px', X.h1(title), bell !== undefined && P.disc('bell', { badge: bell || null, href: F.avisos, label: 'Notificaciones' })));

// client-search-screen.tsx:84-93, :99-102 — after the screen's 16 pt padding the search panel is 360 pt (its last 16 are padding,
// so its content is 344), then the hairline at 376 and the detail panel with its own 16 pt sides; both run the screen's whole height, under the floating tab bar.
const dividida = (lista, detalle) => h('div', { style: 'flex:1;display:grid;grid-template-columns:377px minmax(0,1fr);margin:-44px -16px -132px', 'data-c': 'lista-y-detalle' },
  h('div', `padding:44px 16px 132px;border-right:1px solid ${C.r200};display:flex;flex-direction:column;gap:12px;min-width:0`, lista),
  h('div', 'padding:44px 16px 132px;display:flex;flex-direction:column;gap:12px;min-width:0', detalle));
// The chosen row (rule 32): rosa profundo fill; her initials turn to a white disc so they keep their contrast.
const elegida = (html) => html.split(`background:${C.r600};color:${C.blanco};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0`).join(`background:${C.blanco};color:${C.r600};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0`);
// A class as a loose card (SessionRow `standalone`), for TabletGrid.
const suelta = (o) => P.card(X.cls(o), 'overflow:hidden;height:100%;box-sizing:border-box');
const hueco = (px = 2) => h('div', `height:${px}px;flex-shrink:0`);

module.exports = [];
Object.assign(module.exports, { X, M, W, H, F, TABS, board, barraCoord, tabCount, raiz, tarea, head, dividida, elegida, elige, suelta, hueco,
  columna: M.columna, grilla: M.grilla, ancha: M.ancha, K: X.K, P, S, C, SOMBRA, RADIO, T, h, tx, icon, screen });
