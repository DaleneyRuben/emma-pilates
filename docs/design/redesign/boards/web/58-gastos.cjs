// Batch 15 · Dinero · Gastos (apps/admin-web/src/back-office/expenses/): the month's expenses of the branch, a sortable table on
// the laptop with the month's total beside it, rows on the phone; new and edit in a side panel; categories.
const W = require('./00-piezas.cjs');
const { MARCA, P, S, C, RADIO, h, tx, icon, page, act, acts, linkBtn, h2, panel, dialog, drawer, toast, pager, table, cell } = W;

const PIEZA = MARCA ? require('./02-piezas-marca.cjs') : {};
const SECTION = 'Dinero · Gastos';
const A = (...n) => n.map((x) => `W-B-${x}`);
const G = (...n) => n.map((x) => `W-G-${x}`);
const box = (x) => [P.card(x, 'padding:8px 16px')];
const EXP = [['mar 17 nov', 'Luz', 'Factura de noviembre', 'Bs 350'], ['lun 9 nov', 'Limpieza', 'Productos de limpieza', 'Bs 120,50'], ['mar 3 nov', 'Luz', '—', 'Bs 80']];
const DELETED = [['jue 19 nov', 'Luz', 'Eliminado por Ana Méndez · jue 19 nov · 21:49 · Se registró dos veces', 'Bs 100'], ['mar 17 nov', 'Limpieza', 'Eliminado por Ana Méndez · mié 18 nov · 01:37', 'Bs 45']];
const expTable = (list = EXP, o = {}) => table({ cols: [{ label: 'Fecha', w: '120px', sorted: 'desc' }, { label: 'Categoría', w: '140px' }, { label: 'Detalle', w: 'minmax(0,1fr)', sortable: false }, { label: 'Monto', w: '120px', align: 'right' }, { label: '', w: '90px', sortable: false }],
  rows: list.map(() => ''), sel: o.sel,
  tableRow: (i, sel) => { const e = list[i]; return [cell(e[0], 'compacto-600'), o.deleted ? h('span', 'display:flex;gap:6px;align-items:center;flex-wrap:wrap', cell(e[1]), P.pill('Eliminado', sel ? 'white' : 'danger')) : cell(e[1]), cell(e[2], o.deleted ? 'secundario' : 'compacto'), cell(e[3], 'titulo-lista', `text-align:right;${o.deleted ? 'text-decoration:line-through' : ''}`), o.deleted ? h('span') : MARCA && sel ? tx('compacto-600', 'Editar') : linkBtn('Editar', { style: 'enlace-secundario', href: 'RW-gastos-editar.dc.html' })]; },
  phone: (i) => { const e = list[i]; return { icon: 'money', title: e[1], sub: `${e[0]} · ${e[2]}`, amount: o.deleted && MARCA ? undefined : e[3], after: o.deleted && MARCA && tx('titulo-lista', e[3], 'white-space:nowrap;text-decoration:line-through'), pillBelow: o.deleted && ['Eliminado', 'danger'], href: o.deleted ? undefined : 'RW-gastos-editar-cel.dc.html' }; } });
const totals = (o = {}) => P.card([tx('etiqueta', 'Noviembre'), o.total === 'busy' ? [tx('compacto', 'Sumando el mes…'), S.bone('60%', 30, 8)] : o.total === 'error' ? [P.note('alert', 'No pudimos cargar el total del mes.', { danger: true }), P.smallBtn('Reintentar', 'refresh')]
  : o.empty ? [tx('cifra-grande', 'Bs 0'), tx('secundario', 'Sin gastos este mes.')] : [tx('cifra-grande', 'Bs 550,50'), S.facts([['Limpieza', 'Bs 120,50'], ['Luz', 'Bs 430']])],
  W.pie(linkBtn(o.deleted ? 'Volver a los gastos' : 'Ver gastos borrados', { href: o.deleted ? 'RW-gastos-lista.dc.html' : 'RW-gastos-borrados.dc.html' }))], 'display:flex;flex-direction:column;gap:8px;padding:16px');
const monthBar = (o = {}) => (ctx) => h('div', 'display:flex;align-items:center;gap:10px;flex-wrap:wrap', h('a', { style: `width:44px;height:44px;border-radius:22px;background:${C.blanco};${W.FLECHA}display:inline-flex;align-items:center;justify-content:center;color:${C.r600}`, href: '#', 'aria-label': 'Mes anterior' }, icon('back', 18)), tx('titulo-lista', 'noviembre de 2026'), h('a', { style: `width:44px;height:44px;border-radius:22px;background:${C.blanco};${W.FLECHA}display:inline-flex;align-items:center;justify-content:center;color:${C.r600}`, href: '#', 'aria-label': 'Mes siguiente' }, icon('chev', 18)), h('span', 'flex:1'), P.select(o.cat ? `Categoría: ${o.cat}` : 'Categoría: Todas', 'filter'));
const head = (form) => ({ title: 'Gastos', sub: 'Sucursal Achumani', actions: [P.smallBtn('Editar categorías', 'pen', 'RW-gastos-categorias.dc.html'), act('Nuevo gasto', { icon: 'plus', kind: form ? 'outline' : 'solid', href: 'RW-gastos-nuevo.dc.html' })] });
const catField = (o = {}) => (o.cats === 'busy' ? h('div', { style: 'display:flex;flex-direction:column;gap:6px', role: 'status' }, tx('compacto-600', 'Categoría'), tx('compacto', 'Cargando categorías…'), S.bone('100%', 52, 14))
  : o.cats === 'none' ? [tx('compacto-600', 'Categoría'), P.note('info', 'Todavía no hay categorías: crea la primera.')]
    : o.cats === 'error' ? [tx('compacto-600', 'Categoría'), P.note('alert', 'No pudimos cargar las categorías.', { danger: true })]
      : S.field({ label: 'Categoría', value: o.cat ?? '', placeholder: 'Elige una categoría', right: 'down', error: o.catErr }));
const expForm = (o = {}) => [o.summary && P.note('alert', o.summary, { danger: true }), tx('secundario', o.edit ? 'Sucursal Achumani: un gasto no cambia de sucursal.' : 'Se registra en la sucursal Achumani.'),
  catField(o), o.newCat ? h('div', `display:flex;gap:10px;align-items:flex-start`, h('div', 'flex:1', S.field({ label: 'Nombre de la categoría', value: o.newCat === true ? '' : o.newCat, placeholder: 'Ej.: Limpieza', error: o.newCatErr })), h('span', 'display:flex;margin-top:30px', P.smallBtn('Agregar'))) : (o.cats === undefined || o.cats === 'none') && linkBtn('Nueva categoría', { style: 'enlace-secundario' }),
  S.field({ label: 'Detalle (opcional)', value: o.detail ?? '', placeholder: 'Ej.: Productos de limpieza', error: o.detailErr }),
  (ctx) => h('div', `display:grid;grid-template-columns:${ctx.wide ? 'minmax(0,1fr) minmax(0,1fr)' : '1fr'};gap:10px`, S.field({ label: 'Monto', value: o.amount ?? '', placeholder: 'Ej.: 450,50', error: o.amountErr }), o.cal ? PIEZA.campo(S.field({ label: 'Fecha', value: o.date, icon: 'cal' }), PIEZA.calendario({ hoy: 27, sel: 17, fuera: (n) => n > 27, w: ctx.wide ? undefined : 358 })) : S.field({ label: 'Fecha', value: o.date ?? '', placeholder: 'dd/mm/aaaa', icon: 'cal', error: o.dateErr })),
  o.fail && P.note('alert', o.fail, { danger: true }), acts(act('Guardar'), o.edit && act('Eliminar gasto', { kind: 'danger', href: 'RW-gastos-eliminar.dc.html' }))];
const EDIT = { edit: true, cat: 'Luz', detail: 'Factura de noviembre', amount: '350,00', date: '17/11/2026' };
const cats = (o = {}) => [tx('secundario', MARCA ? 'Todo el estudio' : 'Todo el estudio · agrupan los gastos de cada sucursal en el reporte.'),
  o.state === 'busy' ? h('div', { role: 'status' }, tx('compacto', 'Cargando categorías…'), S.boneList(2)) : o.state === 'error' ? P.note('alert', 'No pudimos cargar las categorías.', { danger: true }) : o.state === 'none' ? P.note('info', 'Todavía no hay categorías. Agrega la primera abajo.')
    : P.rows([['Luz', true], ['Limpieza', true], ['Agua', false], ...(o.extra ? [['Mantenimiento', false]] : [])].map(([n, used]) => ({ icon: 'flag', title: n, pill: used && ['En uso'], after: !used && h('a', { style: `width:44px;height:44px;display:inline-flex;align-items:center;${MARCA ? 'justify-content:flex-end;padding-right:8px;margin-right:-12px;box-sizing:border-box;flex-shrink:0' : 'justify-content:center'};color:${C.destructivo}`, href: 'RW-gastos-categoria-eliminar.dc.html', 'aria-label': `Eliminar ${n}` }, icon('trash', 18)) }))),
  o.fail && P.note('alert', o.fail, { danger: true }),
  h('div', `display:flex;gap:10px;align-items:flex-start`, h('div', 'flex:1', S.field({ label: 'Nombre de la categoría', value: o.value || '', placeholder: 'Ej.: Limpieza', error: o.err })), h('span', 'display:flex;margin-top:30px', P.smallBtn('Agregar')))];
const board = (id, title, o = {}) => page({ id, title: `Gastos · ${title}`, section: SECTION, lot: 15, group: 'Dinero', page: 'Gastos', sideW: 320, phoneH: o.phoneH, fixed: !!o.over || !!o.form || !!o.cats, phoneFixed: (o.form || o.cats) && !o.over ? false : undefined, laptopH: o.form || o.cats ? 1100 : undefined, covers: o.covers, phoneCovers: o.covers, phoneReplaces: o.phoneReplaces,
  head: head(o.form || o.cats), top: [monthBar(o), o.deleted && P.sec('Gastos borrados de noviembre de 2026')], main: o.main || [expTable(o.list, o), pager(`Mostrando 1–${(o.list || EXP).length} de ${(o.list || EXP).length} gastos · página 1 de 1`)], side: [totals(o)],
  phoneHead: o.form ? { title: o.form.edit ? 'Editar gasto' : 'Nuevo gasto', back: 'Gastos', backHref: 'RW-gastos-cel.dc.html' } : o.cats ? { title: 'Editar categorías', back: 'Gastos', backHref: 'RW-gastos-cel.dc.html' } : undefined,
  tab: o.form || o.cats ? false : undefined, phoneTop: o.form || o.cats ? [] : undefined, phoneMain: o.form ? expForm(o.form) : o.cats ? cats(o.cats) : undefined,
  over: (o.form || o.cats || o.over) && ((ctx) => W.R([ctx.wide && o.form && drawer({ title: o.form.edit ? 'Editar gasto' : 'Nuevo gasto', body: expForm(o.form), w: 480 }), ctx.wide && o.cats && drawer({ title: 'Editar categorías', body: cats(o.cats), w: 480 }), o.over], ctx)) });
const emptyMain = (title) => box(S.empty({ fig: 'side.png', title }));

module.exports = [
  ...board('RW-gastos', 'mes sin gastos', { empty: true, main: emptyMain('No hay gastos en noviembre de 2026.'), phoneReplaces: ['RW-gastos-420.dc.html'] }),
  ...board('RW-gastos-lista', 'con gastos del mes'),
  ...board('RW-gastos-borrados', 'gastos borrados del mes', { deleted: true, list: DELETED }),
  ...board('RW-gastos-borrados-vacio', 'ningún gasto borrado', { deleted: true, main: emptyMain('No hay gastos borrados en noviembre de 2026.'), covers: A(58) }),
  ...board('RW-gastos-cargando', 'cargando', { main: [W.skelList(3)], total: 'busy', covers: A(54) }),
  ...board('RW-gastos-error', 'error al cargar', { main: box(S.error({ icon: 'alert', text: 'No pudimos cargar los gastos.', retry: 'Reintentar' })), covers: A(55) }),
  ...board('RW-gastos-sin-sucursales', 'sin sucursales activas', { empty: true, main: box(S.empty({ fig: 'side.png', title: 'Sin sucursal', text: 'Todavía no hay sucursales activas. Crea una en Sucursales para registrar sus gastos.' })), covers: A(56) }),
  ...board('RW-gastos-filtro-vacio', 'filtro de categoría vacío', { cat: 'Agua', main: emptyMain('No hay gastos de esta categoría en noviembre de 2026.'), covers: A(57) }),
  ...board('RW-gastos-total-error', 'total del mes con error', { total: 'error', covers: A(59) }),
  ...board('RW-gastos-registrado', 'aviso tras registrar', { over: toast('Gasto de Bs 350 en Luz registrado en Achumani.'), covers: A(60) }),
  ...board('RW-gastos-nuevo', 'nuevo gasto', { empty: true, main: emptyMain('No hay gastos en noviembre de 2026.'), form: {} }),
  ...board('RW-gastos-nuevo-errores', 'nuevo · faltan datos', { empty: true, main: emptyMain('No hay gastos en noviembre de 2026.'), form: { summary: 'Faltan 3 datos para guardar', catErr: 'Elige una categoría.', amountErr: 'Escribe un monto como 450,50.', dateErr: 'Elige la fecha del gasto.' } }),
  ...board('RW-gastos-nueva-categoria', 'nuevo · nueva categoría', { empty: true, main: emptyMain('No hay gastos en noviembre de 2026.'), form: { newCat: true } }),
  ...board('RW-gastos-nuevo-categorias', 'nuevo · categorías cargando', { form: { cats: 'busy' }, covers: A(61) }),
  ...board('RW-gastos-nuevo-rechazo', 'nuevo · rechazo y límites', { form: { cat: 'Limpieza', detail: 'Productos de limpieza para los dos pisos y el depósito, con trapeadores nuevos, baldes y bolsas grandes de basura', detailErr: 'Escribe hasta 120 caracteres.', amount: '120,50', date: '27/11/2026', fail: 'Esta sucursal está archivada: ya no recibe registros nuevos.' }, covers: A(62) }),
  ...board('RW-gastos-nuevo-generico', 'nuevo · rechazos genéricos', { form: { cat: 'Limpieza', amount: '120,50', date: '27/11/2026', fail: 'Esta sucursal ya no existe. Elige otra en la barra superior.' }, covers: G(50) }),
  ...board('RW-gastos-editar', 'editar gasto', { sel: 0, form: EDIT }),
  ...board('RW-gastos-eliminar', 'eliminar gasto', { sel: 0, form: EDIT, over: dialog({ title: '¿Eliminar este gasto?', text: 'Deja de contar en los totales y en Informes › Dinero. Sigue en la lista de Gastos, marcado como eliminado, con quién y cuándo, y ya no se puede editar.', body: [S.field({ label: 'Motivo (opcional)', area: true })], actions: [act('Eliminar', { kind: 'danger' }), act('Volver', { kind: 'outline' })] }) }),
  ...board('RW-gastos-eliminar-error', 'eliminar · error en el diálogo', { sel: 0, form: EDIT, over: dialog({ title: '¿Eliminar este gasto?', text: 'Deja de contar en los totales y en Informes › Dinero. Sigue en la lista de Gastos, marcado como eliminado, con quién y cuándo, y ya no se puede editar.', body: [S.field({ label: 'Motivo (opcional)', area: true }), P.note('alert', 'Este gasto ya fue eliminado. Cierra el panel y vuelve a abrir la lista.', { danger: true })], actions: [act('Eliminar', { kind: 'danger' }), act('Volver', { kind: 'outline' })] }), covers: A(63) }),
  ...board('RW-gastos-corregido', 'aviso tras corregir', { over: toast('Guardamos la corrección del gasto de Luz.') }),
  ...board('RW-gastos-categorias', 'editar categorías', { cats: {} }),
  ...board('RW-gastos-categorias-cargando', 'categorías cargando', { cats: { state: 'busy' }, covers: A(64) }),
  ...board('RW-gastos-categorias-rechazo', 'categorías · rechazos y validación', { cats: { value: 'Luz', err: 'Ya existe una categoría con ese nombre.', fail: 'No puedes eliminarla: un gasto la usa.' }, covers: A(66) }),
  ...board('RW-gastos-categoria-larga', 'categorías · nombre de más de 60 caracteres', { cats: { value: 'Mantenimiento de equipos Reformer, Cadillac y sillas de las dos sucursales', err: 'Hasta 60 caracteres.' }, covers: G(52) }),
  ...board('RW-gastos-categoria-agregada', 'categorías · aviso de categoría agregada', { cats: { extra: true }, over: toast('Categoría «Mantenimiento» agregada.'), covers: G(51) }),
  ...board('RW-gastos-categoria-eliminar', 'eliminar categoría', { cats: {}, over: dialog({ title: '¿Eliminar «Agua»?', text: 'Deja de aparecer al registrar un gasto. Ningún gasto la usa.', actions: [act('Eliminar', { kind: 'danger' }), act('Volver', { kind: 'outline' })] }) }),
  ...board('RW-gastos-categoria-eliminada', 'categorías · aviso de categoría eliminada', { cats: {}, over: toast('Categoría «Agua» eliminada.'), covers: A(65) }),
  ...(MARCA ? board('RW-gastos-calendario', 'editar · calendario abierto', { sel: 0, phoneH: 1010, form: { ...EDIT, cal: true } }) : []),
];
