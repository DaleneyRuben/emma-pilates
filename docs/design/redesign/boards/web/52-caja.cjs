// Batch 15 · Dinero · Caja (apps/admin-web/src/back-office/cash-close/): the month's cash closes by day, a sortable table on the
// laptop and rows on the phone (owner's decision 3: a dense record page).
const W = require('./00-piezas.cjs');
const { P, S, C, h, tx, icon, page, filters, table, cell, cell2 } = W;

const SECTION = 'Dinero · Caja';
const A = (...n) => n.map((x) => `W-B-${x}`);
// [date, state, kind, expected, counted, difference, adjustment, who, note]
const DAYS = [
  ['jue 26 nov', 'Sin cierre', 'solid', 'Bs 1.352', '—', '—', '—', '—', ''],
  ['lun 23 nov', 'Cerrada', 'outline', 'Bs 502', 'Bs 500', '−Bs 2', '—', 'Camila Rojas · 20:05', 'Faltaron 2 Bs de cambio'],
  ['vie 20 nov', 'Cerrada', 'outline', 'Bs 247', 'Bs 247', 'Bs 0', '—', 'Camila Rojas · 20:12', ''],
  ['lun 2 nov', 'Cerrada', 'outline', 'Bs 501,50', 'Bs 502', '+Bs 0,50', '—', 'Camila Rojas · 15:06', 'Diferencia de redondeo'],
];
const ADJ = ['mié 18 nov', 'Cerrada', 'outline', 'Bs 697', 'Bs 697', 'Bs 0', '+Bs 247', 'Camila Rojas · 20:30', ''];
const month = (m = 'noviembre de 2026') => (ctx) => h('div', 'display:flex;align-items:center;gap:8px', h('a', { style: `width:44px;height:44px;border-radius:22px;background:${C.blanco};${W.FLECHA}display:inline-flex;align-items:center;justify-content:center;color:${C.r600};box-shadow:0 2px 6px rgba(147,97,93,.14)`, href: '#', 'aria-label': 'Mes anterior' }, icon('back', 18)), tx('titulo-lista', m, ctx.wide ? '' : 'flex:1;text-align:center'), h('a', { style: `width:44px;height:44px;border-radius:22px;background:${C.blanco};${W.FLECHA}display:inline-flex;align-items:center;justify-content:center;color:${C.r600};box-shadow:0 2px 6px rgba(147,97,93,.14)`, href: '#', 'aria-label': 'Mes siguiente' }, icon('chev', 18)));
const VIEWS = W.views(['Pagos', 'Caja', 'Sueldos', 'Gastos'], 1);
const closes = (list) => table({ gap: 20,
  cols: [{ label: 'Fecha', w: '120px', sorted: 'desc' }, { label: 'Estado', w: '120px' }, { label: 'Esperado', w: '110px', align: 'right' }, { label: 'Contado', w: '100px', align: 'right' }, { label: 'Diferencia', w: '110px', align: 'right' }, { label: 'Ajuste', w: '90px', align: 'right' }, { label: 'Cerró', w: 'minmax(0,1fr)' }, { label: 'Nota', w: 'minmax(0,1fr)', sortable: false }],
  rows: list.map(() => ''),
  tableRow: (i) => { const d = list[i]; return [cell(d[0], 'compacto-600'), h('span', '', P.pill(d[1], d[2])), cell(d[3], 'compacto', 'text-align:right'), cell(d[4], 'compacto', 'text-align:right'), cell(d[5], 'compacto-600', `text-align:right;${d[5].startsWith('−') ? `color:${C.destructivo}` : ''}`), cell(d[6], 'compacto', 'text-align:right'), cell(d[7], 'secundario'), cell(d[8] || '—', 'secundario')]; },
  phone: (i) => { const d = list[i]; return { icon: 'lock', title: d[0], sub: `Esperado ${d[3]} · contado ${d[4]} · diferencia ${d[5]}`, sub2: [d[7], d[8], d[6] !== '—' && `ajuste ${d[6]}`].filter((x) => x && x !== '—').join(' · ') || undefined, pill: [d[1], d[2]] }; } });
const board = (id, title, o = {}) => page({ id, title: `Caja · ${title}`, section: SECTION, lot: 15, group: 'Dinero', page: 'Caja', covers: o.covers, phoneCovers: o.covers, phoneReplaces: o.phoneReplaces,
  head: { title: 'Caja', sub: 'Sucursal Achumani' }, top: [month(o.month)], main: o.main || [o.note, closes(o.list || DAYS), tx('secundario', o.foot || '4 días con ventas en efectivo · 3 cerrados · 1 sin cierre')] });
const box = (x) => [P.card(x, 'padding:8px 16px')];

module.exports = [
  ...board('RW-caja', 'mes con un día sin cierre', { note: P.note('alert', '<b style="font-weight:600">1 día con ventas en efectivo sin cierre.</b> Revisa con la asistente qué pasó esos días.'), phoneReplaces: ['RW-caja-420.dc.html'] }),
  ...board('RW-caja-ajustada', 'día con ventas anuladas y ajustado después del cierre', { list: [DAYS[0], DAYS[1], DAYS[2], ADJ, DAYS[3]], covers: A(31), foot: '5 días con ventas en efectivo · 4 cerrados · 1 sin cierre',
    note: [P.note('alert', '<b style="font-weight:600">1 día con ventas en efectivo sin cierre.</b> Revisa con la asistente qué pasó esos días.'), P.note('info', 'mié 18 nov · Ventas anuladas (efectivo en caja): Bs 247 · Una venta registrada después del cierre cambió las ventas del día.')] }),
  ...board('RW-caja-vacia', 'mes sin ventas', { month: 'octubre de 2026', main: box(S.empty({ fig: 'side.png', title: 'No hubo ventas en efectivo ni cierres en este mes.', text: 'Prueba con otro mes o con otra sucursal.' })) }),
  ...board('RW-caja-cargando', 'cargando', { covers: A(28), main: [h('div', { role: 'status', 'aria-label': 'Cargando cierres de caja…' }, W.skelList(4))] }),
  ...board('RW-caja-error', 'error al cargar', { covers: A(29), main: box(S.error({ icon: 'alert', text: 'No pudimos cargar los cierres de caja.', retry: 'Reintentar' })) }),
  ...board('RW-caja-sin-sucursales', 'sin sucursales activas', { covers: A(30), main: box(S.empty({ fig: 'side.png', title: 'Sin sucursal', text: 'Todavía no hay sucursales activas.' })) }),
];
