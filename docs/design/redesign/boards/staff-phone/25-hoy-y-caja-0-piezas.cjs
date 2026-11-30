// Shared pieces of the assistant's «Hoy» and the cash box on a phone (25-hoy-y-caja-*.cjs). It exports no boards. Conventions are
// those of the approved «Hoy» (E-S01, 05-referencia-a-inicios.cjs) and «Caja · conteo con diferencia» (E-S05,
// 05-referencia-c-gestion.cjs): the role header with the bell, the client search, «Crear clienta nueva», the next class as the main
// card, «Pendientes» and «Más tarde»; the count first in one large amount, then what the payments expect and the difference.
// Copy follows apps/staff-mobile/src/assistant (today-screen.tsx, today-agenda.tsx, today-pending.tsx, client-search-parts.tsx),
// ui/branch-field.tsx, ui/branch-chips.tsx and cash-close/* (cash-close-screen.tsx, cash-close-form.tsx, cash-close-no-cash.tsx,
// cash-close-summary.tsx, cash-close-format.ts).
// Sample: Friday 27 November 2026, 09:41 at Achumani (the reference's four classes and 4 invoices to upload). The cash box: 3 cash
// sales expect Bs 850 at Achumani; Norte has no cash sale today, so the no-cash boards are Norte's. The assistant of E-S01 and E-S05 works at Achumani only; the one with two branches holds Achumani and Norte,
// and the administrator, who has no assignment, sees every branch (Achumani and Norte).
const X = require('./05-referencia-0-piezas.cjs');
const K = require('./15-instructora-0-piezas.cjs');

const { F, TABS, P, S, C, RADIO, T, h, tx, icon, screen } = X;
const tabs = TABS.assistant;

// --- Hoy ------------------------------------------------------------------------------------------------------------------------------
const hoyHead = (title = 'Hoy en Achumani') => X.head('Asistente · Viernes 27 de noviembre', title, '3');
// TodayHero as E-S01 draws it: the places on the eyebrow, the hour and class, the trainer and length, who is coming.
const proxima = () => X.main([X.entre(tx('etiqueta', 'Próxima'), P.pill('3 de 8', 'white')), tx('titulo-seccion', '11:00 · Cadillac'), P.heroLine('user', 'Daniela Ortiz · 50 min'),
  h('div', { style: 'display:flex;gap:6px;margin-top:8px', role: 'img', 'aria-label': 'Vienen Mariana Peña, Paola Méndez y Sofía Guzmán' }, ['MP', 'PM', 'SG'].map((t) => X.ini(t, 32)))],
{ fig: 'plank_w.png', figO: { top: 46, w: 112, right: 4 }, pad: '14px 20px 18px' });
// TodayPending: the invoices to upload and the Branch's cash close (once closed: «Caja de hoy · Ya está cerrada»).
const pendientes = (o = {}) => [P.sec('Pendientes'), P.rows([{ pad: 6, icon: 'doc', title: 'Facturas por subir', sub: o.facturas === 0 ? 'Nada pendiente' : '4 facturas pendientes', right: o.facturas === 0 ? undefined : '4', href: '#' },
  o.cerrada ? { pad: 6, icon: 'lock', title: 'Caja de hoy', sub: 'Ya está cerrada', href: F.caja } : { pad: 6, icon: 'lock', title: 'Cerrar caja', sub: 'Al final del día', href: F.caja }])];
const masTarde = () => [P.sec('Más tarde'), P.rows([X.cls({ hour: '18:00', type: 'Mat Pilates', sub: 'Daniela Ortiz · 50 min', places: '5 de 8' })])];
// BranchField on its white card (two branches or more): «Sucursal Achumani» with the chevron; open, the branch chips under it.
const ramaLinea = (open, name) => h('a', { style: `display:flex;align-items:center;gap:8px;min-height:44px;text-decoration:none;color:${C.r600}`, href: '#', 'aria-expanded': open ? 'true' : 'false' },
  icon('pin', 16), tx('cuerpo', `Sucursal <span style="${T['titulo-fila']}">${name}</span>`, 'flex:1;min-width:0', { raw: true }), icon('chev', 14));
const rama = (open, name = 'Achumani') => P.card([ramaLinea(open, name), open && h('div', 'padding:2px 0 6px', P.chips(['Achumani', 'Norte'], name === 'Norte' ? 1 : 0, true))], 'padding:4px 14px', { 'data-c': 'sucursal' });
// A tab board drawn scrolled by `scroll` px (as K.desplazada, on any tab): the fixed top keeps an opaque plain ground down to its
// last 12 px, so nothing scrolled under it shows through.
const desplazada = (o) => screen({ tabs, on: o.on, gap: 0, deco: 'none', bg: `background-color:${C.r50};`, over: [h('div', `position:absolute;left:0;right:0;top:0;padding:62px 16px 22px;background:linear-gradient(${C.r50} calc(100% - 12px),rgba(254,246,242,0))`, h('div', 'display:flex;flex-direction:column;gap:8px', o.head)), o.over],
  body: [h('div', `height:${o.headH}px;flex-shrink:0`), h('div', `display:flex;flex-direction:column;gap:8px;margin-top:${18 - o.scroll}px`, o.body)] });
// hoy({ title, branch, query, day, over, scroll, headH }) — the tab root: header, branch card, search, then the day (or the search's results).
// In the code the header, the branch card and the search stay fixed while the day scrolls; `scroll` draws it so.
const hoy = (o = {}) => (o.scroll !== undefined ? desplazada({ on: 0, head: [hoyHead(o.title), o.branch, X.buscador(o.query)], headH: o.headH, scroll: o.scroll, over: o.over, body: o.day })
  : screen({ tabs, on: 0, gap: 8, over: o.over, body: [hoyHead(o.title), o.branch, X.buscador(o.query), ...(o.day || [])] }));
// The day as E-S01 orders it: «Crear clienta nueva», `lead` in the main card's place, «Pendientes», «Más tarde».
const dia = (lead, o = {}) => [X.crear({ small: true }), lead, ...pendientes(o), ...(o.later === false ? [] : masTarde())];
// A quiet sentence on its white card (the search's «Buscando…», the day without classes).
const frase = (text) => P.card(tx('cuerpo', text, 'text-align:center;display:block'), 'padding:22px 20px');

// --- Caja -----------------------------------------------------------------------------------------------------------------------------
const DONDE = 'Viernes 27 de noviembre · Achumani';
// The assistant's Caja tab (RootHeader: the day and branch on the capsule) or the administrator's task from Pagos (BackBar: the way
// back, the title, the day and branch under it, no tab bar).
const cajaHead = (title, admin, where = DONDE) => (admin ? P.title(title, { back: 'Pagos', href: 'E-D01.dc.html', sub: where }) : where ? X.head(where, title) : P.title(title));
// caja({ title, admin, where, body, over }) — the body ends with its actions (rule 27; the code keeps them in a footer panel).
const caja = (o) => (o.scroll ? desplazada({ ...o, on: 3, head: [cajaHead(o.title || 'Cerrar caja', false, o.where)], headH: 76 }) : screen({ tabs: o.admin ? undefined : tabs, on: 3, gap: 8, deco: o.admin ? 'none' : undefined, bg: o.admin ? X.K.BG : undefined, over: o.over, body: [cajaHead(o.title || 'Cerrar caja', o.admin, o.where), ...o.body] }));
// BranchCard: «Sucursal» and the chips, only when there is a choice to make.
const sucursales = (on = 0) => P.card([tx('etiqueta', 'Sucursal'), P.chips(['Achumani', 'Norte'], on, true)], 'padding:14px 16px;display:flex;flex-direction:column;gap:10px');
// The count (E-S05): the question, the amount field (empty: the «0» placeholder in the quiet 1.5 outline, unfocused), the reminder.
const conteo = (value) => P.card([tx('titulo-fila', '¿Cuánto efectivo hay en la caja?'),
  h('label', { style: `display:flex;align-items:center;gap:12px;height:64px;padding:0 20px;box-sizing:border-box;border-radius:${RADIO.boton}px;background:${C.blanco};border:${value ? `2px solid ${C.r600}` : `1.5px solid ${C.r400}`}`, 'data-c': 'campo', 'aria-label': '¿Cuánto efectivo hay en la caja?' }, tx('titulo-fila', 'Bs'), tx('cifra-grande', value || '0')),
  tx('cuerpo', 'Cuenta los billetes antes de mirar el total esperado.')], 'padding:14px;display:flex;flex-direction:column;gap:10px');
// The sales line and, with a difference, «Nota (opcional)».
const ventas = (text = '3 ventas en efectivo hoy en Achumani', nota) => P.card([tx('compacto', text), nota !== undefined && S.field({ label: 'Nota (opcional)', value: nota || undefined, hint: 'Ej.: faltó cambio para un billete de 200' })], 'padding:14px;display:flex;flex-direction:column;gap:10px');
const cerrar = (off) => [P.btn('Cerrar caja', off ? { kind: 'off' } : { href: '#' }), X.K.centro('Te pediremos confirmar: un cierre no se puede deshacer.')];
// The day without cash payments (E-S04): the news centred on its white card, «Cerrar caja sin efectivo» and «Sí hay efectivo en la caja».
const sinEfectivo = () => [P.card([tx('titulo-fila', 'Hoy no hubo pagos en efectivo', 'text-align:center'), tx('cuerpo', 'Puedes cerrar la caja en cero.', 'text-align:center')], 'padding:24px 20px;display:flex;flex-direction:column;align-items:center;gap:10px'),
  P.btn('Cerrar caja sin efectivo', { href: '#' }), P.link('Sí hay efectivo en la caja', { href: '#' })];
// «Caja cerrada» (E-S07): who closed it and when, the difference as the main card, the two amounts and the note, the way on.
const cerrada = (o = {}) => [P.card([h('span', `width:56px;height:56px;border-radius:28px;background:${C.r100};display:inline-flex;align-items:center;justify-content:center`, icon('check', 28)), tx('titulo-bloque', 'Caja cerrada'), tx('cuerpo', 'La cerró Camila Rojas a las 09:32.')],
  'display:flex;flex-direction:column;align-items:center;gap:8px;padding:20px 18px;text-align:center', { 'data-c': 'resultado' }),
X.main([tx('cifra-grande', '−Bs 10'), tx('destacado', 'Diferencia')], { pad: '18px 20px', gap: 4 }),
S.facts([['Efectivo esperado', 'Bs 850'], ['Efectivo contado', 'Bs 840'], ['Nota', 'Faltó cambio']]), P.btn(o.done || 'Ir a Clientas', { href: o.admin ? 'E-D01.dc.html' : F.buscar })];

module.exports = [];
Object.assign(module.exports, { X, K, F, tabs, hoyHead, proxima, pendientes, masTarde, rama, hoy, dia, frase, DONDE, caja, sucursales, conteo, ventas, cerrar, sinEfectivo, cerrada, P, S, C, h, tx, icon, screen });
