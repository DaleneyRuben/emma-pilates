// Batch 16 · Estudio · Insumos (apps/admin-web/src/back-office/supplies/): stock of the branch as rows (a day-to-day page), the
// movements as a table, new / edit / archive, withdrawal and restock. The Coordinator sees the stock without «Nuevo insumo».
const W = require('./00-piezas.cjs');
const { MARCA, P, S, C, h, tx, icon, page, act, acts, linkBtn, h2, views, panel, dialog, toast, pager, table, cell } = W;

const SECTION = 'Estudio · insumos';
const A = (...n) => n.map((x) => `W-B-${x}`);
const G = (...n) => n.map((x) => `W-G-${x}`);
const box = (x) => [P.card(x, 'padding:8px 16px')];
// [name, stock, state, kind]
const STOCK = [['Toallas', '24', 'Suficiente', 'outline'], ['Papel higiénico', '3', 'Stock bajo', 'solid'], ['Desinfectante', '0', 'Stock bajo', 'solid'], ['Agua en botella', '36', 'Suficiente', 'outline']];
const actions = (s, o = {}) => h('span', 'display:flex;gap:8px;align-items:center', s[1] === '0' ? MARCA ? P.smallBtn('Retiro').replace('style="', 'aria-disabled="true" style="opacity:.4;') : h('span', { style: `display:inline-flex;align-items:center;min-height:44px;padding:0 14px;border-radius:999px;border:1px dashed ${C.r400};color:${C.r600};opacity:.7`, 'aria-disabled': 'true' }, tx('boton-chico', 'Retiro')) : P.smallBtn('Retiro', null, 'RW-insumos-retiro.dc.html'), P.smallBtn('Reposición', null, 'RW-insumos-reposicion.dc.html'));
const stockRows = (o = {}) => (ctx) => P.rows((o.list || STOCK).map((s) => ({ icon: 'box', title: s[0], sub: `${s[1]} unid. en stock`, [ctx.wide ? 'pill' : 'pillBelow']: [s[2], s[3]], after: !o.coord && ctx.wide && h('span', 'display:flex;gap:10px;align-items:center', actions(s), W.MARCA && ctx.wide && o.sel === s[0] ? tx('compacto-600', 'Editar') : linkBtn('Editar', { style: 'enlace-secundario', href: 'RW-insumos-editar.dc.html' })), sel: ctx.wide && o.sel === s[0], href: o.coord || ctx.wide ? undefined : 'RW-insumos-editar-cel.dc.html', chev: !o.coord && !ctx.wide })));
const head = (o = {}) => ({ title: 'Insumos', sub: o.sub || 'Sucursal Achumani · 2 con stock bajo', actions: o.coord || o.moves ? undefined : [act('Nuevo insumo', { icon: 'plus', kind: o.form ? 'outline' : 'solid', href: 'RW-insumos-nuevo.dc.html' })] });
const panelHead = (t) => h('div', 'display:flex;align-items:center;gap:10px', tx('titulo-bloque', t, 'flex:1'), h('a', { style: `width:44px;height:44px;border-radius:22px;display:inline-flex;align-items:center;justify-content:center;color:${C.r600}`, href: 'RW-insumos.dc.html', 'aria-label': 'Cerrar' }, icon('x', 20)));
const supplyForm = (o = {}) => [o.summary && P.note('alert', o.summary, { danger: true }),
  S.field({ label: 'Nombre', value: o.edit ? 'Toallas' : o.name || '', placeholder: 'Ej.: Papel higiénico', error: o.err && 'Escribe el nombre.' }),
  o.edit ? [S.facts([['Cantidad en stock', '24 unid.']]), tx('secundario', 'Cambia solo con «Registrar retiro» y «Registrar reposición».')]
    : S.field({ label: 'Cantidad en stock', value: o.name ? '10' : '', placeholder: 'Ej.: 10', error: o.err && 'Escribe un número entero desde 0.', hint: o.err ? null : 'Solo al crearlo: después cambia con retiros y reposiciones.' }),
  S.field({ label: 'Umbral de alerta', value: o.edit ? '4' : o.name ? '4' : '', placeholder: 'Ej.: 4', error: o.err && 'Escribe un número entero desde 0.', hint: o.err ? null : 'Con esta cantidad o menos, Insumos lo marca con stock bajo.' }),
  o.fail && P.note('alert', o.fail, { danger: true }), acts(act('Guardar'), o.edit && act('Archivar insumo', { kind: 'danger', href: 'RW-insumos-archivar.dc.html' }))];
const moveForm = (o = {}) => [o.list === 'busy' ? h('div', { role: 'status', style: 'display:flex;flex-direction:column;gap:6px' }, tx('compacto-600', 'Insumo'), tx('compacto', 'Cargando insumos…')) : o.list === 'none' ? [tx('compacto-600', 'Insumo'), P.note('info', 'No hay insumos en esta sucursal.')]
  : S.field({ label: 'Insumo', value: o.noItem ? '' : 'Toallas (24 unid.)', placeholder: 'Elige un insumo', right: 'down', error: o.noItem && 'Elige un insumo.' }),
  S.field({ label: o.restock ? 'Cantidad repuesta' : 'Cantidad retirada', value: o.qty || '', placeholder: 'Ej.: 1', error: o.qtyErr, hint: o.qtyErr || o.restock || o.list ? null : 'Máximo: 24 unid.' }),
  o.fail && P.note('alert', o.fail, { danger: true }), acts(act('Registrar'))];
const board = (id, title, o = {}) => page({ id, title: `Insumos · ${title}`, section: SECTION, lot: 16, group: 'Estudio', page: 'Insumos', role: o.coord ? 'coord' : 'admin', sideW: 420, fixed: !!o.over, covers: o.covers, phoneCovers: o.phoneCovers || o.covers, phoneReplaces: o.phoneReplaces,
  head: head({ ...o, form: !!o.side }), top: [views(['Stock', 'Movimientos'], 0)],
  main: o.main || [stockRows(o), pager(`Mostrando 1–${(o.list || STOCK).length} de ${(o.list || STOCK).length} insumos · página 1 de 1`)],
  side: o.side && [panel([panelHead(o.sideTitle), o.side])], phoneHead: o.side ? { title: o.sideTitle, back: 'Insumos', backHref: 'RW-insumos-cel.dc.html' } : undefined, tab: o.side ? false : undefined, phoneTop: o.side ? [] : undefined, phoneMain: o.side, badges: o.badges, over: o.over });
// Movements: a dense record, a sortable table on the laptop.
const MOVES = [['Toallas', 'Retiro', '6', 'Camila Rojas', 'vie 27 nov · 08:10'], ['Papel higiénico', 'Retiro', '4', 'Camila Rojas', 'jue 26 nov · 19:30'], ['Toallas', 'Reposición', '20', 'Ana Méndez', 'mié 18 nov · 10:18'], ['Desinfectante', 'Retiro', '2', 'Camila Rojas', 'mar 17 nov · 07:05']];
const movesTable = () => table({ gap: 24, cols: [{ label: 'Insumo', w: 'minmax(0,1.3fr)' }, { label: 'Movimiento', w: '140px' }, { label: 'Cantidad', w: '100px', align: 'right' }, { label: 'Registró', w: 'minmax(0,1fr)' }, { label: 'Fecha', w: '180px', sorted: 'desc' }],
  rows: MOVES.map(() => ''), tableRow: (i) => { const m = MOVES[i]; return [cell(m[0], 'compacto-600'), h('span', '', P.pill(m[1], m[1] === 'Retiro' ? 'outline' : 'solid')), cell(m[2], 'titulo-lista', 'text-align:right'), cell(m[3]), cell(m[4], 'compacto', 'white-space:nowrap')]; },
  phone: (i) => { const m = MOVES[i]; return { icon: 'box', title: `${m[0]} · ${m[1].toLowerCase()} de ${m[2]}`, sub: `${m[3]} · ${m[4]}` }; } });
const movesBoard = (id, title, o = {}) => page({ id, title: `Insumos · movimientos · ${title}`, section: SECTION, lot: 16, group: 'Estudio', page: 'Insumos', layout: o.main ? 'wide' : 'split', sideW: 300, covers: o.covers, phoneCovers: o.covers, phoneReplaces: o.phoneReplaces,
  head: head({ moves: true, sub: 'Sucursal Achumani' }), top: [views(['Stock', 'Movimientos'], 1), (ctx) => h('div', 'display:flex;gap:10px;align-items:center;flex-wrap:wrap', !MARCA && linkBtn('Volver a Insumos', { href: 'RW-insumos.dc.html' }), !MARCA && h('span', 'flex:1'), P.select('noviembre de 2026', 'cal'), P.select('Insumo: Todos', 'box'), P.select('Movimiento: Todos', 'filter'))],
  main: o.main || [tx('compacto', '4 movimientos en noviembre de 2026.'), movesTable(), pager('Mostrando 1–4 de 4 movimientos · página 1 de 1')], side: !o.main && [P.card([tx('etiqueta', 'Consumo del mes'), W.sinCaja(S.facts([['Toallas', '6 unid.'], ['Papel higiénico', '4 unid.'], ['Desinfectante', '2 unid.']]))], 'display:flex;flex-direction:column;gap:8px;padding:16px')] });

module.exports = [
  ...board('RW-insumos', 'stock', { badges: { insumos: null }, sub: 'Sucursal Achumani · ningún insumo con stock bajo', list: [STOCK[0], STOCK[3]], phoneReplaces: ['RW-insumos-420.dc.html'] }),
  ...board('RW-insumos-stock-bajo', 'stock bajo', { covers: G(59) }),
  ...board('RW-insumos-coordinadora', 'coordinadora', { coord: true, covers: A(93) }),
  ...board('RW-insumos-vacio', 'sin insumos', { badges: { insumos: null }, sub: 'Sucursal Achumani · ningún insumo con stock bajo', main: box(S.empty({ fig: 'side.png', title: 'Todavía no hay insumos en esta sucursal.', text: 'Crea el primero con «Nuevo insumo».' })) }),
  ...board('RW-insumos-cargando', 'cargando', { main: [W.skelList(4)], covers: A(90) }),
  ...board('RW-insumos-error', 'error al cargar', { main: box(S.error({ icon: 'alert', text: 'No pudimos cargar los insumos.', retry: 'Reintentar' })), covers: A(91) }),
  ...board('RW-insumos-sin-sucursales', 'sin sucursales activas', { main: box(S.empty({ fig: 'side.png', title: 'Sin sucursal', text: 'Todavía no hay sucursales activas. Crea una en Sucursales para llevar sus insumos.' })), covers: A(92) }),
  ...board('RW-insumos-aviso', 'aviso tras registrar un retiro', { over: toast('Retiro registrado: 6 Toallas. Quedan 18 unid.'), covers: A(94) }),
  ...board('RW-insumos-nuevo', 'nuevo insumo', { side: supplyForm(), sideTitle: 'Nuevo insumo' }),
  ...board('RW-insumos-nuevo-errores', 'nuevo · faltan datos', { side: supplyForm({ summary: 'Faltan 3 datos para guardar', err: true }), sideTitle: 'Nuevo insumo' }),
  ...board('RW-insumos-nuevo-rechazo', 'nuevo · rechazo del servidor', { side: supplyForm({ name: 'Toallas', fail: 'Ya hay un insumo activo con ese nombre en esta sucursal.' }), sideTitle: 'Nuevo insumo', covers: A(95) }),
  ...board('RW-insumos-nuevo-generico', 'nuevo · rechazos genéricos', { side: supplyForm({ name: 'Velas aromáticas', fail: 'No tienes permiso para hacer este cambio.' }), sideTitle: 'Nuevo insumo', covers: G(57) }),
  ...board('RW-insumos-nuevo-archivada', 'nuevo · sucursal archivada', { side: supplyForm({ name: 'Velas aromáticas', fail: 'Esta sucursal está archivada: ya no recibe registros nuevos.' }), sideTitle: 'Nuevo insumo', covers: G(58) }),
  ...board('RW-insumos-editar', 'editar insumo', { sel: 'Toallas', side: supplyForm({ edit: true }), sideTitle: 'Editar insumo' }),
  ...board('RW-insumos-archivar', 'archivar insumo', { sel: 'Toallas', side: supplyForm({ edit: true }), sideTitle: 'Editar insumo', over: dialog({ title: '¿Archivar este insumo?', text: 'Dejará de aparecer en Insumos y en Registrar retiro. Sus movimientos seguirán en Insumos › Movimientos.', actions: [act('Archivar', { kind: 'danger' }), act('Volver', { kind: 'outline' })] }) }),
  ...board('RW-insumos-retiro', 'registrar retiro', { side: moveForm(), sideTitle: 'Registrar retiro', phoneReplaces: ['RW-insumos-retiro-420.dc.html'] }),
  ...board('RW-insumos-retiro-exceso', 'retiro mayor que el stock', { side: moveForm({ qty: '99', qtyErr: 'Solo hay 24 unid. en stock.' }), sideTitle: 'Registrar retiro' }),
  ...board('RW-insumos-retiro-sin-stock', 'retiro rechazado: sin stock suficiente', { side: moveForm({ qty: '20', fail: 'No hay stock suficiente para ese retiro.' }), sideTitle: 'Registrar retiro', covers: A(153) }),
  ...board('RW-insumos-retiro-faltan', 'retiro · faltan datos', { side: moveForm({ noItem: true, qtyErr: 'Escribe un número entero desde 1.' }), sideTitle: 'Registrar retiro', covers: A(96) }),
  ...board('RW-insumos-retiro-lista', 'retiro · insumos cargando', { side: moveForm({ list: 'busy' }), sideTitle: 'Registrar retiro', covers: A(97) }),
  ...board('RW-insumos-reposicion', 'registrar reposición', { side: moveForm({ restock: true }), sideTitle: 'Registrar reposición' }),
  ...movesBoard('RW-insumos-movimientos', 'mes con movimientos', { phoneReplaces: ['RW-insumos-movimientos-420.dc.html'] }),
  ...movesBoard('RW-insumos-movimientos-vacio', 'mes sin movimientos', { main: box(S.empty({ fig: 'side.png', title: 'Sin movimientos en este rango.', text: 'Prueba con otro mes o con todos los insumos.' })) }),
  ...movesBoard('RW-insumos-movimientos-cargando', 'cargando', { main: [W.skelList(4)], covers: A(98) }),
  ...movesBoard('RW-insumos-movimientos-error', 'error al cargar', { main: box(S.error({ icon: 'alert', text: 'No pudimos cargar los movimientos.', retry: 'Reintentar' })), covers: A(99) }),
  ...movesBoard('RW-insumos-movimientos-sin-sucursales', 'sin sucursales activas', { main: box(S.empty({ fig: 'side.png', title: 'Sin sucursal', text: 'Todavía no hay sucursales activas.' })), covers: A(100) }),
];
