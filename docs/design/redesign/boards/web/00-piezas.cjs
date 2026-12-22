// Shared pieces of the admin web in «opción 3» (approved by the owner on 2026-12-02). It exports no boards.
// Every screen is described once with page(spec) and comes out twice: a laptop board (1440 wide, the floating side menu, list and
// detail side by side) and a phone board (390 wide, the app's floating tab bar: Inicio, Horario, Clientas, Pagos, Más; decision 2).
// The blocks of a spec are markup, or functions of ctx = { wide } when they lay out differently on each size.
// Owner's decisions of 2026-12-02 for the web: lists of rows on day-to-day pages; sortable tables only on laptop and only on pages
// with many records (payment history, salaries, reports), always rows on the phone (decision 3); empty hours of the schedule fold
// into a strip that opens when tapped (decision 4); «Pagos por revisar» is a tile of «Por resolver» on Inicio (decision 5).
const fs = require('fs');
const path = require('path');
const KIT = path.join(__dirname, '..', '..', 'kit');
const B = require(path.join(KIT, 'base.cjs'));
const P = require(path.join(KIT, 'parts.cjs'));
const S = require(path.join(KIT, 'states.cjs'));
const { ground } = require(path.join(KIT, 'shell.cjs'));
const { MARCA, C, SOMBRA, RADIO, T, h, tx, icon, PATHS, esc, flat } = B;

PATHS.gear = '<circle cx="12" cy="12" r="3"/><path d="M12 3.500v2.200M12 18.300v2.200M3.500 12h2.200M18.300 12h2.200M6 6l1.600 1.600M16.400 16.400L18 18M6 18l1.600-1.600M16.400 7.600L18 6"/>';
PATHS.more = '<circle cx="5.500" cy="12" r="1.300"/><circle cx="12" cy="12" r="1.300"/><circle cx="18.500" cy="12" r="1.300"/>';
PATHS.sort = '<path d="M8 5v14M8 19l-3-3M8 19l3-3M16 19V5M16 5l-3 3M16 5l3 3"/>';
PATHS.box = '<path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/>';
PATHS.filter = '<path d="M4 6h16M7 12h10M10 18h4"/>';
PATHS.download = '<path d="M12 4v11M8 11l4 4 4-4M5 19h14"/>';
PATHS.refresh = '<path d="M19 12a7 7 0 1 1-2.100-5M19 4.500v4h-4"/>';

const ctxOf = (wide) => ({ wide });
const R = (blocks, ctx) => flat((Array.isArray(blocks) ? blocks : [blocks]).map((b) => (typeof b === 'function' ? R(b(ctx), ctx) : Array.isArray(b) ? R(b, ctx) : b)));

// --- the menu -----------------------------------------------------------------------------------------------------------------------
// apps/admin-web/src/app/navigation.ts: nine destinations, each with its pages. The Coordinator sees only the pages marked for her.
const NAV = [
  ['home', 'Inicio', [['Inicio', 'inicio', 1]]],
  ['clock', 'Horario', [['Clases', 'horario', 1], ['Nutrición', 'nutricion', 1]]],
  ['users', 'Clientas', [['Todas', 'clientas', 1], ['Para contactar', 'contactar', 1], ['Congelamientos', 'congelamientos', 1]]],
  ['gift', 'Promociones', [['Carrusel', 'promos', 1], ['Clases de campaña', 'campana', 0], ['Referidos', 'referidos', 1]]],
  ['chat', 'Comentarios', [['Comentarios', 'comentarios', 1]]],
  ['money', 'Dinero', [['Pagos', 'pagos', 0], ['Caja', 'caja', 0], ['Sueldos', 'sueldos', 0], ['Gastos', 'gastos', 0]]],
  ['tool', 'Estudio', [['Personal', 'personal', 1], ['Insumos', 'insumos', 1], ['Equipos', 'equipos', 1]]],
  ['chart', 'Informes', [['El mes', 'informes', 1], ['Dinero', 'informes-dinero', 0], ['Simulador', 'simulador', 0]]],
  ['gear', 'Ajustes', [['Tipos de clase', 'tipos', 0], ['Planes', 'planes', 0], ['Sucursales', 'sucursales', 0], ['Reglas del estudio', 'reglas', 1], ['QR del estudio', 'qr', 0]]],
];
// Where each page's main board lives, so the menus link the boards into a prototype.
const LINK = {
  inicio: 'RW-inicio.dc.html', horario: 'RW-horario.dc.html', nutricion: 'RW-horario-nutricion.dc.html', clientas: 'RW-clientas.dc.html', contactar: 'RW-clientas-contactar.dc.html',
  congelamientos: 'RW-clientas-congelamientos.dc.html', promos: 'RW-promos.dc.html', campana: 'RW-campana.dc.html', referidos: 'RW-referidos.dc.html', comentarios: 'RW-comentarios.dc.html',
  pagos: 'RW-pagos.dc.html', caja: 'RW-caja.dc.html', sueldos: 'RW-sueldos-personal.dc.html', gastos: 'RW-gastos.dc.html', personal: 'RW-personal.dc.html', insumos: 'RW-insumos.dc.html',
  equipos: 'RW-equipos.dc.html', informes: 'RW-informes.dc.html', 'informes-dinero': 'RW-informes-dinero.dc.html', simulador: 'RW-informes-simulador.dc.html', tipos: 'RW-ajustes-tipos.dc.html',
  planes: 'RW-ajustes-planes.dc.html', sucursales: 'RW-ajustes-sucursales.dc.html', reglas: 'RW-ajustes-reglas.dc.html', qr: 'RW-ajustes-qr.dc.html',
};
const cel = (file) => file.replace('.dc.html', '-cel.dc.html');
// Counts beside a page in the menu (navigation.ts `badge`): pending payments, low stock, clients to contact.
const CUENTAS = { pagos: '3', insumos: '2', contactar: '5' };
const ROLE = { admin: ['AM', 'Ana Méndez', 'Administradora'], coord: ['PR', 'Paula Rivas', 'Coordinadora'] };

const ITEM = `display:flex;align-items:center;gap:12px;min-height:44px;padding:0 12px;border-radius:${RADIO.celda}px;text-decoration:none;box-sizing:border-box;`;
const count = (n, on) => h('span', `min-width:22px;height:22px;padding:0 6px;box-sizing:border-box;border-radius:11px;display:inline-flex;align-items:center;justify-content:center;${on ? `background:${C.blanco};color:${C.r600}` : `background:${C.r600};color:${C.blanco}`}`, tx('pastilla', n));
const navLink = (o) => h('a', { style: `${ITEM}${o.sub ? 'min-height:40px;padding-left:44px;' : ''}${o.on ? `background:${C.r600};color:${C.blanco};` : `color:${C.r600};`}`, href: o.href || '#', 'aria-current': o.on ? 'page' : undefined, 'data-sel': o.on ? '1' : undefined },
  o.icon && icon(o.icon, 20), tx(o.on || o.bold ? 'compacto-600' : 'compacto', o.label, 'flex:1'), o.badge && count(o.badge, o.on), o.chev && icon('down', 16));
// The menu: a floating white card. The open page is the one filled item (rule 10); only the open destination shows its pages.
// Brand Book (P1, option A): a closed light card with a rose line; the open page stays filled in Rosa profundo.
const sidebar = (group, page, role = 'admin', badges = {}) => {
  const BADGES = { ...CUENTAS, ...badges };
  const coord = role === 'coord';
  const items = NAV.map(([ic, label, pages]) => {
    const list = pages.filter((p) => !coord || p[2]);
    if (!list.length) return '';
    const sum = list.reduce((a, p) => a + Number(BADGES[p[1]] || 0), 0) || null;
    const href = LINK[list[0][1]];
    if (label !== group) return navLink({ icon: ic, label, href, badge: sum && String(sum) });
    if (list.length === 1) return navLink({ icon: ic, label, href, on: true, badge: sum && String(sum) });
    return [navLink({ icon: ic, label, href, bold: true, chev: true }), list.map((p) => navLink({ sub: true, label: p[0], href: LINK[p[1]], on: p[0] === page, badge: BADGES[p[1]] }))];
  });
  const [ini, name, roleName] = ROLE[role];
  return h('nav', { style: `width:248px;flex-shrink:0;align-self:stretch;background:${C.blanco};border:1px solid ${C.r100};border-radius:${MARCA ? 20 : 26}px;box-shadow:${SOMBRA.tarjeta};padding:22px 12px 14px;box-sizing:border-box;display:flex;flex-direction:column;gap:4px;position:relative;z-index:1`, 'aria-label': 'Menú', 'data-c': 'menu-lateral' },
    h('div', 'padding:0 12px 18px', tx('titulo-lista', 'Emma Pilates Studio', MARCA ? '' : 'font-size:20px')), items, h('span', 'flex:1;min-height:24px'),
    MARCA ? h('div', `border-top:1px solid ${C.r100};padding-top:4px;margin-bottom:-8px`, h('a', { style: `display:flex;align-items:center;gap:10px;margin:0 -8px;padding:8px;border-radius:12px;text-decoration:none;color:${C.r600}`, href: 'RW-marco-cuenta.dc.html' }, P.avatar(ini), h('span', 'flex:1;display:flex;flex-direction:column', tx('compacto-600', name), tx('secundario', roleName)), h('span', 'display:inline-flex;margin-right:-3px', icon('down', 16))))
      : h('a', { style: `display:flex;align-items:center;gap:10px;padding:12px 8px 0;border-top:1px solid ${C.r100};text-decoration:none;color:${C.r600}`, href: 'RW-marco-cuenta.dc.html' }, P.avatar(ini), h('span', 'flex:1;display:flex;flex-direction:column', tx('compacto-600', name), tx('secundario', roleName)), icon('down', 16)));
};
const searchBox = (w = 360) => h('a', { style: `display:flex;align-items:center;gap:10px;width:${w}px;min-height:44px;padding:0 8px 0 16px;box-sizing:border-box;border-radius:999px;background:${C.blanco};${MARCA ? `border:1px solid ${C.r400}` : `box-shadow:${SOMBRA.disco}`};color:${C.r600};text-decoration:none`, href: 'RW-marco-buscar.dc.html', 'data-c': 'buscar' },
  icon('search', 18), tx('compacto', 'Buscar una clienta', 'flex:1'), h('span', `padding:3px 8px;border-radius:8px;border:1px solid ${C.r300}`, tx('pastilla', 'Ctrl K')));
// The top bar: search and the branch. A studio-wide page says «Todo el estudio»; a page with its own branch filter says so (AW16).
const branchSel = (branch) => (branch === 'Todo el estudio' ? h('span', `display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 14px;color:${C.r600}`, icon('pin', 16), tx('compacto-600', 'Todo el estudio'))
  : branch && branch.startsWith('nota:') ? h('span', 'display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 6px', icon('info', 16), tx('secundario', branch.slice(5)))
    : P.select(branch || 'Sucursal Achumani'));
const topbar = (branch) => h('div', 'display:flex;align-items:center;gap:12px', searchBox(), h('span', 'flex:1'), branchSel(branch));

// --- page header and actions --------------------------------------------------------------------------------------------------------
const back = (label, href) => h('a', { style: `display:inline-flex;align-items:center;gap:8px;min-height:44px;align-self:flex-start;color:${C.r600};text-decoration:none`, href: href || '#' },
  h('span', `width:36px;height:36px;border-radius:18px;background:${C.blanco};display:inline-flex;align-items:center;justify-content:center;box-shadow:${SOMBRA.disco}`, icon('back', 18)), tx('compacto-600', label));
// A button that hugs its words on the laptop and fills the width on the phone (the kit's btn is 100 % wide).
// Page states sit on the ground with no box, their one button as wide as its text on the laptop (345, «Vacío y error de página»).
if (MARCA) {
  const caja = P.card; const cerrar = P.cerrar; const riel = P.seg;
  const plano = (k) => (Array.isArray(k) ? k.map(plano).join('') : k || k === 0 ? String(k) : '');
  P.card = (kids, style, attrs) => {
    const s = plano(kids);
    if (!/^<div [^>]*data-c="(vacio|error)"/.test(s)) return caja(kids, style, attrs);
    return h('div', { style: 'padding:8px 0', 'data-c': 'sin-caja' }, s.split(T['titulo-bloque']).join(T['titulo-seccion']).replace(/align-self:stretch;margin-top:8px/g, 'align-self:var(--pie,stretch);margin-top:8px').replace(/min-height:52px/g, 'min-height:var(--alto,52px)'));
  };
  P.cerrar = (html) => cerrar(html).replace(/var\(--pie,stretch\)/g, 'center').replace(/var\(--alto,52px\)/g, '44px');
  // The action below a notice ends as far from the edge as its icon.
  const nota = P.note; P.note = (ic, html, o = {}) => (o.action ? nota(ic, html, o).replace('color:inherit;min-height:44px;', 'color:inherit;margin-bottom:-13px;min-height:44px;') : nota(ic, html, o));
  // A list that loads has the same box as the list it becomes: flat on the phone. Long values keep air inside their field.
  // A list does not cut the touch area or the focus ring of its actions.
  const filas = P.rows; P.rows = (list, style = '') => filas(list, `overflow:visible;${style}`);
  const huesos = S.boneList; const campo = S.field; const opcion = S.option;
  S.boneList = (n) => huesos(n).replace(P.CARD, P.CAJA).replace(/margin:0 16px/g, 'margin:0 var(--lado)').replace(/padding:12px 16px/g, 'padding:12px var(--lado)');
  S.field = (o) => campo(o).replace('padding:0 14px;', 'padding:8px 14px;');
  S.option = (...a) => opcion(...a).replace('padding:0 14px;', 'padding:10px 14px;');
  // A long name takes more room than its neighbours, so it stays on one line.
  P.seg = (list, on, hrefs) => { const s = riel(list, on, hrefs); return list.length > 2 && list.some((x) => x.length > 13) ? s.replace(/display:grid;grid-template-columns:[^;]*;/, 'display:flex;').replace(/min-height:44px;/g, 'min-height:44px;flex:1 1 auto;padding:0 10px;white-space:nowrap;') : s; };
}
const act = (text, o = {}) => Object.assign((ctx) => (ctx.wide && !o.full ? P.btn(text, { small: true, ...o, style: `width:auto;padding:0 20px;${o.style || ''}` }) : P.btn(text, o)), { label: text });
const acts = (...list) => (ctx) => h('div', { style: ctx.wide ? 'display:flex;gap:10px;align-items:center;flex-wrap:wrap' : 'display:flex;flex-direction:column;gap:8px', 'data-c': 'acciones' }, R(unaAccion(list), ctx));
const linkBtn = (text, o = {}) => P.link(text, { center: false, ...o });
// The action at the end of a row: its text or icon ends where the line ends, and the touch area (and the focus ring) goes past it.
const alFinal = (kid, px = 8) => (MARCA && kid ? h('span', `display:inline-flex;align-self:center;flex-shrink:0;margin-right:-${px}px`, String(kid).replace('justify-content:center;min-height:44px', 'justify-content:flex-end;min-width:44px;box-sizing:border-box;min-height:44px')) : kid);
// A card that ends in a text link keeps the same space below it as on its other sides: the touch area goes over the padding.
const pie = (kid, px = 14) => (MARCA && kid ? String(kid).replace(/(<a (?:(?!<a )[\s\S])*)$/, (a) => a.replace('style="', `style="margin-bottom:-${px}px;`)) : kid);
// P4, option A: a header sentence that only describes the page goes away; what it warns or counts stays.
const FRASES = MARCA ? { 'El catálogo que las clientas ven al comprar un plan en la app.': '', 'El QR de transferencia que ven las clientas.': '', 'Las reglas que siguen las apps y el sistema. Un cambio llega a las apps en un minuto, sin actualizarlas.': 'Un cambio llega a las apps en un minuto, sin actualizarlas.',
  'Cada sucursal tiene una sola sala y alimenta el selector de la barra superior.': '', 'Cada clase del horario se programa desde un tipo de clase.': '', 'Clases extra para el inicio de año o las vacaciones. No cambia ningún precio.': 'No cambia ningún precio.',
  'Solicitudes pendientes de una clienta.': '', 'Solicitudes aprobadas, rechazadas o retiradas.': '', 'Desde las dos apps': '', 'Asistencia, ocupación y clientas del mes': '', 'Prueba un mes con otros números. Nada se guarda: es un cálculo de este momento.': 'Nada se guarda: es un cálculo de este momento.',
  'Todo el estudio · instructoras y coordinadora, con las tarifas vigentes.': 'Todo el estudio', 'Todo el personal del mes en un solo lugar: lo que se le debe a cada una y lo que ya pagaste.': 'Todo el estudio', 'Todo el estudio · solo registra que el pago se hizo, no cómo se calculó.': 'Todo el estudio' } : {};
const frase = (s) => (s in FRASES ? FRASES[s] : s);
// The outline of a round arrow button, the grey of a × and the circle of somebody's initials (345, table).
const FLECHA = MARCA ? `border:1px solid ${C.r400};box-sizing:border-box;` : '';
const GRIS_X = MARCA ? 'rgba(74,74,74,.7)' : C.r600;
const INICIALES = MARCA ? `background:${C.r100};color:${C.plomo};` : `background:${C.r600};color:${C.blanco};`;
// An inline form closes with the × beside its title (P5); without the Brand Book its «Cancelar» stays below.
const h2x = (text) => (MARCA ? h('div', 'display:flex;align-items:center;gap:8px', h('div', 'flex:1;min-width:0', P.sec(text)), h('a', { style: `width:44px;height:44px;margin:-6px -10px -6px 0;display:inline-flex;align-items:center;justify-content:center;color:${GRIS_X}`, href: '#', 'aria-label': 'Cerrar' }, icon('x', 22))) : P.sec(text));
const head = (o) => (ctx) => h('div', { style: `display:flex;${ctx.wide ? 'align-items:flex-end' : 'flex-direction:column;align-items:stretch'};gap:${ctx.wide ? 16 : 8}px`, 'data-c': 'encabezado' },
  h('div', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:6px', o.back && back(o.back, o.backHref), tx('titulo-pagina', o.title, '', { tag: 'h1', attrs: { style: `${T['titulo-pagina']}margin:0` } }), frase(o.sub) && tx('compacto', frase(o.sub))),
  o.actions && h('div', `display:flex;gap:10px;align-items:center;${ctx.wide ? '' : 'flex-wrap:wrap'}`, R(o.actions, ctx)));
const h2 = (text, right) => P.sec(text, right);
// A page's views (navigation.ts `views`, «Stock / Movimientos») or a panel's tabs: the kit's selector; four or more scroll as filters on the phone.
// P7, option A: on the laptop a row of tabs that only repeats pages of the menu is not drawn. The phone keeps it.
const PAGINAS = new Set(NAV.flatMap(([, , pages]) => pages.map((p) => p[0])));
const repite = (list, ctx) => MARCA && ctx.wide && list.every((l) => PAGINAS.has(l));
const views = (list, on = 0) => (ctx) => (repite(list, ctx) ? '' : ctx.wide || list.length < 4 ? h('div', `${ctx.wide ? `max-width:${Math.max(240, list.length * 150)}px` : ''}`, P.seg(list, on)) : P.chips(list, on));

// --- panels, lists and tables -------------------------------------------------------------------------------------------------------
// The selector has no outline on the ground (as in the apps); on a white panel it takes the box line, or its track could not be seen.
const enPanel = (html) => (MARCA ? html.replace(/--riel:1;/g, '--riel:2;') : html);
const panel = (kids, style = '') => (ctx) => h('section', { style: `background:${C.blanco};border:1px solid ${C.r100};border-radius:${MARCA ? 20 : 26}px;box-shadow:0 10px 26px -18px rgba(147,97,93,.6);padding:${ctx.wide ? 20 : 16}px;display:flex;flex-direction:column;gap:14px;box-sizing:border-box;${style}`, 'data-c': 'panel' }, enPanel(R(kids, ctx)));
// Facts inside a card that already has its own line: no second box.
const sinCaja = (html) => (MARCA ? String(html).split(P.CAJA).join('').replace(/var\(--lado\)/g, '0px') : html);
const search = (placeholder, o = {}) => (ctx) => h('div', ctx.wide ? 'display:flex' : 'display:flex;flex-direction:column', h('label', { style: `display:flex;align-items:center;gap:10px;${ctx.wide ? `flex:1;min-width:280px;max-width:${o.w || 420}px;` : ''}min-height:48px;padding:0 16px;box-sizing:border-box;border-radius:${RADIO.celda}px;background:${C.blanco};border:1px solid ${MARCA ? C.plomo : C.r400}`, 'data-c': 'campo' }, icon('search', 18), tx(MARCA ? (o.value ? 'cuerpo' : 'ejemplo') : 'compacto', o.value || placeholder, 'flex:1'), o.value && icon('x', 18)));
const filters = (list, on = 0) => (ctx) => P.chips(list, on, ctx.wide);
const pager = (text, o = {}) => (ctx) => { const una = text.match(/Mostrando (\d+) de (\d+)/) || []; const [, n, of] = text.match(/página (\d+) de (\d+)/) || (una[1] && una[1] === una[2] ? ['', '1', '1'] : []); const off = (b, x) => (MARCA && x ? b.replace('style="', 'aria-disabled="true" style="opacity:.4;') : b);
  return h('div', 'display:flex;align-items:center;gap:10px;flex-wrap:wrap', MARCA && !ctx.wide ? h('span', 'flex:1;display:flex;flex-direction:column', text.split(' · ').map((t) => tx('secundario', t))) : tx('secundario', text, 'flex:1'), (ctx.wide || o.prev) && off(P.smallBtn('Anterior'), n === '1'), off(P.smallBtn('Siguiente'), n && n === of)); };
// table({ cols:[{ label, w, align, sorted:'asc'|'desc' }], rows:[[cell markup…]], phone:(i)=>row spec, sel }) — laptop only; rows on the phone.
// A text link in a row of a table is centred with the row.
const enFila = (cells) => (MARCA ? cells.map((c) => (/^<a [^>]*data-c="enlace"/.test(String(c)) ? String(c).replace('align-self:flex-start', 'align-self:center') : c)) : cells);
const table = (o) => (ctx) => {
  // On the phone, and on the laptop when a detail is open beside it (o.asRows), a table becomes rows (rules 31–32).
  if (!ctx.wide || o.asRows) return P.rows(o.rows.map((r, i) => (o.phone ? { ...o.phone(i), sel: ctx.wide && o.sel === i } : r)));
  const tpl = o.cols.map((c) => c.w || 'minmax(0,1fr)').join(' ');
  return P.card([
    h('div', { style: `display:grid;grid-template-columns:${tpl};gap:${MARCA && o.gap ? o.gap : 12}px;padding:0 16px;min-height:44px;align-items:center;border-bottom:1px solid ${C.r200}`, role: 'row' }, o.cols.map((c) => h(!MARCA && (c.sorted || c.sortable !== false) ? 'a' : 'span', { style: `display:inline-flex;align-items:center;gap:4px;min-height:44px;color:${C.r600};text-decoration:none;justify-content:${c.align === 'right' ? 'flex-end' : 'flex-start'}`, href: '#', role: 'columnheader', 'aria-sort': MARCA ? undefined : c.sorted === 'asc' ? 'ascending' : c.sorted === 'desc' ? 'descending' : undefined },
      tx(MARCA ? 'columna' : 'etiqueta', c.label, MARCA ? '' : 'font-size:11px'), MARCA ? null : c.sorted ? icon(c.sorted === 'asc' ? 'down' : 'down', 14, 'currentColor', c.sorted === 'asc' ? 'transform:rotate(180deg)' : '') : c.sortable !== false && icon('sort', 14, MARCA ? 'currentColor' : C.r400)))),
    o.rows.map((r, i) => h('div', { style: `display:grid;grid-template-columns:${tpl};gap:${MARCA && o.gap ? o.gap : 12}px;padding:10px 16px;min-height:52px;align-items:center;${i ? `border-top:1px solid ${C.r100};` : ''}${o.sel === i ? `background:${C.r600};color:${C.blanco};${MARCA ? 'border-radius:16px;margin:4px;padding:10px 12px;border-top:0;' : ''}` : ''}`, role: 'row', 'data-sel': o.sel === i ? '1' : undefined }, enFila(o.tableRow ? o.tableRow(i, o.sel === i) : r))),
  ], 'overflow:hidden', { 'data-c': 'tabla', role: 'table' });
};
const cell = (text, style = 'compacto', extra = '') => tx(style, text, extra);
const cell2 = (a, b) => h('span', 'display:flex;flex-direction:column;gap:1px;min-width:0', tx('compacto-600', a), b && tx('secundario', b));
const person = (ini, a, b) => h('span', 'display:flex;align-items:center;gap:10px;min-width:0', P.avatar(ini), cell2(a, b));

// --- states -------------------------------------------------------------------------------------------------------------------------
// Loading: the shape of the page in rosa tones (rule 26). skelList(n) for a list, skelPanel() for a detail, skelTiles(n) for figures.
const skelList = (n = 6) => S.boneList(n);
const skelTiles = (n = 4) => (ctx) => h('div', `display:grid;grid-template-columns:repeat(${ctx.wide ? n : 2},minmax(0,1fr));gap:${ctx.wide ? 16 : 10}px`, Array.from({ length: n }, () => P.card([S.bone(40, 40, 20), S.bone('50%', 28, 8, 'margin-top:12px'), S.bone('70%', 12)], 'display:flex;flex-direction:column;gap:8px;padding:16px', { 'data-c': 'cargando', 'aria-hidden': 'true' })));
const skelPanel = () => panel([S.bone(160, 12), S.bone('60%', 22), S.bone('80%', 14), S.bone('100%', 44, 22), S.boneList(3)]);
const skelHead = () => h('div', { style: 'display:flex;flex-direction:column;gap:8px', role: 'status', 'aria-label': 'Cargando' }, S.bone(200, 30, 8), S.bone(320, 14));
const empty = (o) => S.empty(o);
const error = (o) => S.error({ icon: 'wifi', retry: 'Reintentar', ...o });

// --- overlays -----------------------------------------------------------------------------------------------------------------------
const VELO = 'position:absolute;inset:0;background:rgba(147,97,93,.5)';
// P5, option A: a confirmation closes with ×, so its «Volver» / «Cancelar» is not drawn in the Brand Book look.
const CIERRA = /^(Volver|Cancelar)$|>(?:Volver|Cancelar)<\/span><\/a>$/;
const unaAccion = (list) => (MARCA ? [list].flat(9).filter((a) => a && !CIERRA.test(a.label || (typeof a === 'string' ? a : ''))) : list);
// A confirmation: a centred dialog on the laptop, a bottom sheet on the phone. Actions are given as act()/linkBtn() blocks.
const dialog = (o0) => (ctx) => { const o = { ...o0, actions: unaAccion(o0.actions) }; return (ctx.wide
  ? [h('div', { style: VELO, 'data-c': 'velo' }), h('div', 'position:absolute;left:0;right:0;top:140px;display:flex;justify-content:center;padding:0 24px',
    h('div', { style: `width:${o.w || 480}px;background:${C.blanco};border-radius:${RADIO.principal}px;padding:24px;box-sizing:border-box;display:flex;flex-direction:column;gap:12px;color:${C.r600};box-shadow:${SOMBRA.flotante}${MARCA ? ';position:relative' : ''}`, 'data-c': 'dialogo', role: 'alertdialog', 'aria-label': o.title },
      MARCA && S.equis(o.closeHref, 'top:12px;right:12px;'),
      o.icon && h('span', `width:52px;height:52px;border-radius:26px;background:${C.r100};display:inline-flex;align-items:center;justify-content:center`, icon(o.icon, 26)),
      tx('titulo-bloque', o.title, MARCA ? 'padding-right:40px' : ''), o.text && tx('cuerpo', o.text), P.cerrar(R(o.body || [], ctx)), h('div', 'display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:8px', R(o.actions, ctx))))]
  : S.sheet({ title: o.title, text: o.text, icon: o.icon, body: R(o.body || [], ctx), actions: R(o.actions, { wide: false }), closeHref: o.closeHref })); };
// A side panel that opens over the page on the laptop (forms: new class, edit plan…); a full screen on the phone.
const drawer = (o) => (ctx) => (ctx.wide
  ? [h('div', { style: VELO, 'data-c': 'velo' }), h('aside', { style: `position:absolute;top:16px;right:16px;bottom:16px;width:${o.w || 520}px;background:${C.blanco};border-radius:${MARCA ? 20 : 26}px;box-shadow:${SOMBRA.flotante};padding:24px;box-sizing:border-box;display:flex;flex-direction:column;gap:14px;overflow:hidden;color:${C.r600}`, 'data-c': 'panel-lateral', role: 'dialog', 'aria-label': o.title },
    h('div', 'display:flex;align-items:center;gap:10px', h('div', 'flex:1;display:flex;flex-direction:column;gap:4px', o.ey && tx('etiqueta', o.ey), tx('titulo-bloque', o.title), o.sub && tx('secundario', o.sub)), h('a', { style: `width:44px;height:44px;border-radius:22px;display:inline-flex;align-items:center;justify-content:center;color:${MARCA ? 'rgba(74,74,74,.7)' : C.r600}`, href: '#', 'aria-label': 'Cerrar' }, icon('x', MARCA ? 22 : 20))),
    P.cerrar(enPanel(R(o.body, ctx))))]
  : null);
const toast = (text, o = {}) => (ctx) => (ctx.wide
  ? h('div', { style: `position:absolute;right:40px;bottom:32px;width:420px;display:flex;align-items:center;gap:10px;padding:14px 16px;border-radius:${RADIO.boton}px;background:${C.r600};color:${C.blanco};box-shadow:0 10px 22px -12px rgba(147,97,93,.8)`, 'data-c': 'aviso-breve', role: 'status' }, icon(o.icon || 'check', 18), tx('compacto-600', text, 'flex:1;min-width:0'), o.action && tx('enlace', o.action))
  : S.toast(text, { bottom: o.tabs === false ? 34 : 104, ...o }));

// --- the two frames -----------------------------------------------------------------------------------------------------------------
const HEIGHTS = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, MARCA ? 'heights-marca.json' : 'heights.json'), 'utf8')); } catch { return {}; } })();
const WTABS = [['home', 'Inicio', 'inicio'], ['clock', 'Horario', 'horario'], ['users', 'Clientas', 'clientas'], ['money', 'Pagos', 'pagos'], ['more', 'Más', 'mas']];
// The Coordinator never opens money pages (ADR-0102): her fourth tab is Comentarios.
const WTABS_COORD = [WTABS[0], WTABS[1], WTABS[2], ['chat', 'Comentarios', 'comentarios'], WTABS[4]];
const TAB_OF = { Inicio: 0, Horario: 1, Clientas: 2, Dinero: 3 };
// P3, option A: the branch drawing only on Inicio and the access pages.
const RAMA = MARCA ? ';filter:url(#rama-propuesta)' : '';
const conRama = (o) => !MARCA || o.bare || (o.group === 'Inicio' && !o.detalle);
const laptopFrame = (o, hh) => h('div', { style: `width:1440px;height:${hh}px;position:relative;overflow:hidden;${ground(1440, Math.min(hh, 1100))}font-family:'Work Sans',sans-serif;color:${C.r600}`, 'data-c': 'pantalla', 'data-superficie': 'web' },
  conRama(o) && h('img', { src: 'ill/rama.png', alt: '', style: `position:absolute;right:-24px;top:58px;width:150px;opacity:.9;pointer-events:none${RAMA}` }),
  o.bare ? h('div', 'position:relative;min-height:100%;box-sizing:border-box;display:flex;flex-direction:column', o.body)
    : h('div', 'position:relative;display:flex;gap:28px;padding:16px 40px 32px 16px;box-sizing:border-box;min-height:100%', MARCA && hh === (o.vista || 0) ? sidebar(o.group, o.page, o.role, o.badges).replace('align-self:stretch;', `align-self:flex-start;height:${hh - 32}px;`) : sidebar(o.group, o.page, o.role, o.badges),
      h('main', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:20px;padding-top:6px', topbar(o.branch), P.cerrar(R(o.body, ctxOf(true))))),
  o.over && h('div', 'position:absolute;inset:0;z-index:5', o.over));
const phoneBar = (o = {}) => h('div', 'display:flex;align-items:center;gap:10px;min-height:44px', tx('titulo-lista', 'Emma Pilates Studio', 'flex:1'),
  o.branch !== false && h('a', { style: `height:44px;padding:0 12px;border-radius:22px;background:${C.blanco};${MARCA ? `border:1px solid ${C.r400};box-sizing:border-box` : `box-shadow:${SOMBRA.disco}`};display:inline-flex;align-items:center;gap:6px;color:${C.r600};text-decoration:none`, href: '#', 'aria-label': 'Sucursal' }, icon('pin', 16), tx('pastilla', o.short || 'Achumani')),
  h('a', { style: `width:44px;height:44px;border-radius:22px;background:${C.blanco};${MARCA ? `border:1px solid ${C.r400};box-sizing:border-box` : `box-shadow:${SOMBRA.disco}`};display:inline-flex;align-items:center;justify-content:center;color:${C.r600}`, href: 'RW-marco-buscar-cel.dc.html', 'aria-label': 'Buscar una clienta' }, icon('search', 20)));
const phoneFrame = (o, hh) => h('div', { style: `width:390px;height:${hh}px;position:relative;overflow:hidden;${ground(390, Math.min(hh, 1000))}font-family:'Work Sans',sans-serif;color:${C.r600}`, 'data-c': 'pantalla', 'data-superficie': 'celular' },
  conRama(o) && h('img', { src: 'ill/rama.png', alt: '', style: `position:absolute;right:-20px;top:30px;width:112px;opacity:.9;pointer-events:none${RAMA}` }),
  h('div', `position:relative;box-sizing:border-box;min-height:100%;padding:22px 16px ${o.tab === false ? 34 : 132}px;display:flex;flex-direction:column;gap:12px`, P.abrir(R(o.body, ctxOf(false)))),
  o.tab !== false && flat(P.tabBar((o.role === 'coord' ? WTABS_COORD : WTABS).map(([ic, l, k]) => [ic, l, k === 'mas' ? 'RW-marco-menu-cel.dc.html' : cel(LINK[k])]), o.tab)).replace('repeat(5,minmax(0,1fr))', MARCA && o.role === 'coord' ? '1fr 1fr 1.1fr 1.4fr .9fr' : 'repeat(5,minmax(0,1fr))'),
  o.over && h('div', 'position:absolute;inset:0;z-index:5', o.over));

// page(spec) → [laptop board, phone board].
// spec: { id, title, section, lot, covers, replaces, group, page, role, branch, head:{title,sub,back,backHref,actions},
//   main:[blocks], side:[blocks], layout:'split'|'wide'|'center'|'half', sideW, phoneMain:[blocks] (the phone body when it differs),
//   phoneHead (header on the phone when it differs), tab (phone tab; false for a detail), over:(ctx)=>overlay, fixed:true (an overlay
//   board keeps one viewport: 1440 × 900 and 390 × 844), only:'laptop'|'phone', bare:true (no shell: access pages) }
const page = (o) => {
  const out = [];
  if (o.only !== 'phone') {
    const ctx = ctxOf(true);
    const main = R(o.main || [], ctx); const side = o.side && R(o.side, ctx);
    const layout = o.layout || (o.side ? 'split' : 'wide');
    const body = [o.head && R(head(o.head), ctx), o.top && R(o.top, ctx),
      layout === 'split' ? h('div', `display:grid;grid-template-columns:minmax(0,1fr) ${o.sideW || 440}px;gap:20px;align-items:start`, h('div', 'display:flex;flex-direction:column;gap:12px;min-width:0', main), h('div', 'display:flex;flex-direction:column;gap:12px;min-width:0', side))
        : layout === 'half' ? h('div', 'display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:20px;align-items:start', h('div', 'display:flex;flex-direction:column;gap:12px;min-width:0', main), h('div', 'display:flex;flex-direction:column;gap:12px;min-width:0', side))
          : layout === 'center' ? h('div', 'display:flex;flex-direction:column;gap:14px;max-width:760px;width:100%', main)
            : h('div', 'display:flex;flex-direction:column;gap:14px', main, side)];
    const file = `${o.id}.dc.html`;
    const hh = o.laptopH || (o.fixed ? 900 : HEIGHTS[file] || 1000);
    out.push({ file, title: `${o.title} · laptop`, w: 1440, h: hh, section: o.section, lot: o.lot, covers: o.covers, replaces: o.replaces,
      html: laptopFrame({ vista: o.fixed && hh, group: o.group, page: o.page, role: o.role, branch: o.branch, bare: o.bare, badges: o.badges, body: o.bare ? R(o.main, ctx) : body, over: o.over && R(o.over, ctx) }, hh) });
  }
  if (o.only !== 'laptop') {
    const ctx = ctxOf(false);
    const tab = o.tab !== undefined ? o.tab : o.group in TAB_OF && !(o.head && o.head.back) ? (o.group === 'Dinero' && o.page !== 'Pagos' ? 4 : TAB_OF[o.group]) : o.role === 'coord' && o.group === 'Comentarios' ? 3 : o.group ? 4 : false;
    const ph = o.phoneHead !== undefined ? o.phoneHead : o.head && { ...o.head };
    const body = o.bare ? R(o.phoneMain || o.main, ctx)
      : [tab !== false && !(ph && ph.back) && o.phoneBar !== false && phoneBar({ branch: o.branch === 'Todo el estudio' || (o.branch || '').startsWith('nota:') ? false : undefined }), ph && R(head(ph), ctx), (o.phoneTop || o.top) && R(o.phoneTop || o.top, ctx), R(o.phoneMain || [...(o.main || []), ...(o.side || [])], ctx)];
    const file = `${o.id}-cel.dc.html`;
    const hh = o.phoneH || (o.phoneFixed ?? o.fixed) ? o.phoneH || 844 : HEIGHTS[file] || 1400;
    out.push({ file, title: `${o.title} · celular`, w: 390, h: hh, section: o.section, lot: o.lot, covers: o.phoneCovers, replaces: o.phoneReplaces,
      html: phoneFrame({ tab: o.bare ? false : tab, role: o.role, group: o.group, bare: o.bare, detalle: !!o.phoneHead, body, over: o.over && R(o.over, ctx) }, hh) });
  }
  return out;
};

module.exports = [];
Object.assign(module.exports, { MARCA, FLECHA, GRIS_X, INICIALES, h2x, sinCaja, repite, unaAccion, B, P, S, C, SOMBRA, RADIO, T, h, tx, icon, esc, R, NAV, LINK, cel, BADGES: CUENTAS, sidebar, topbar, phoneBar, head, back, act, acts, linkBtn, h2, views, panel, search, filters, pager,
  alFinal, pie, table, cell, cell2, person, skelList, skelTiles, skelPanel, skelHead, empty, error, dialog, drawer, toast, page, laptopFrame, phoneFrame });
