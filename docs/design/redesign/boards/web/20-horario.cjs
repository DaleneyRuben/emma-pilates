// Batch 12 · Horario (apps/admin-web/src/schedule/): the week of classes, a class open beside it, nutrition appointments.
const W = require('./00-piezas.cjs');
const M = require('./01-muestra.cjs');
const { P, C, SOMBRA, h, tx, icon, page, act, acts, linkBtn, h2, views, panel } = W;

const SECTION = 'Horario';
const WEEK = [['Lun', 23], ['Mar', 24], ['Mié', 25], ['Jue', 26], ['Vie', 27], ['Sáb', 28], ['Dom', 29]];
// [day, hour, type, who, free places]; the open class carries true.
const CLS = [
  [0, 7, 'Mat', 'Lorena Choque', '3 lugares'], [0, 10, 'Reformer', 'Daniela Ortiz', '1 lugar'], [0, 18, 'Reformer', 'Daniela Ortiz', 'Llena'], [0, 19, 'Mat', 'Lorena Choque', '4 lugares'],
  [1, 9, 'Reformer', 'Daniela Ortiz', '2 lugares'], [1, 18, 'Reformer', 'Daniela Ortiz', 'Llena'], [1, 19, 'Mat', 'Lorena Choque', '6 lugares'],
  [2, 7, 'Mat', 'Lorena Choque', '5 lugares'], [2, 10, 'Reformer', 'Daniela Ortiz', '3 lugares'], [2, 18, 'Reformer', 'Daniela Ortiz', '1 lugar'], [2, 19, 'Mat', 'Lorena Choque', '2 lugares'],
  [3, 9, 'Reformer', 'Daniela Ortiz', '4 lugares'], [3, 18, 'Reformer', 'Daniela Ortiz', 'Llena'], [3, 19, 'Mat', 'Lorena Choque', '7 lugares'],
  [4, 7, 'Mat', 'Lorena Choque', 'Llena'], [4, 10, 'Reformer', 'Daniela Ortiz', '2 lugares'], [4, 18, 'Reformer', 'Daniela Ortiz', 'Llena'], [4, 19, 'Mat', 'Lorena Choque', '8 lugares'],
  [5, 9, 'Reformer', 'Daniela Ortiz', '5 lugares'], [5, 10, 'Mat', 'Lorena Choque', '9 lugares'],
];
const pad = (n) => String(n).padStart(2, '0');
// Hours with no class in the whole week fold into one strip that opens when tapped (owner's decision 4).
const HH = 72; const FOLD = 44;
const grid = (o = {}) => {
  const slots = o.open ? [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20] : [7, 8, 9, 10, 'fold', 18, 19, 20];
  const top = (hr) => { let y = 0; for (const s of slots) { if (s === hr) return y; y += s === 'fold' ? FOLD : HH; } return y; };
  const total = slots.reduce((a, s) => a + (s === 'fold' ? FOLD : HH), 0);
  const sel = o.sel || [4, 18];
  const block = ([d, hr, type, who, st]) => { const on = d === sel[0] && hr === sel[1];
    return h('a', { style: `position:absolute;left:3px;right:3px;top:${top(hr) + 3}px;height:${HH - 6}px;padding:6px 8px;box-sizing:border-box;border-radius:12px;text-decoration:none;display:flex;flex-direction:column;justify-content:center;gap:2px;overflow:hidden;${on ? `background:${C.r600};color:${C.blanco};box-shadow:${SOMBRA.principal};` : `background:${C.blanco};color:${C.r600};border:1px solid ${C.r200};box-shadow:${SOMBRA.disco};`}`, href: 'RW-horario-clase.dc.html', 'data-sel': on ? '1' : undefined, 'aria-label': `${pad(hr)}:00 ${type} con ${who}, ${st}` },
      tx('compacto-600', `${pad(hr)}:00`), tx('secundario', type),
      st === 'Llena' ? h('span', `align-self:flex-start;padding:1px 6px;border-radius:6px;${on ? `background:${C.blanco};color:${C.r600}` : `background:${C.r600};color:${C.blanco}`}`, tx('pastilla', 'Llena')) : tx('pastilla', st)); };
  const n = (i) => CLS.filter((c) => c[0] === i).length;
  return P.card([
    h('div', `display:grid;grid-template-columns:52px repeat(7,minmax(0,1fr));border-bottom:1px solid ${C.r100}`, h('span'), WEEK.map(([l, d], i) => h('div', 'display:flex;flex-direction:column;align-items:center;gap:2px;padding:10px 0',
      tx('pastilla', l.toUpperCase()), i === 4 ? h('span', `min-width:34px;height:34px;border-radius:17px;background:${C.r600};color:${C.blanco};display:inline-flex;align-items:center;justify-content:center`, tx('titulo-lista', String(d))) : h('span', 'height:34px;display:inline-flex;align-items:center', tx('titulo-lista', String(d))),
      tx('pastilla', i === 4 ? 'Hoy' : n(i) ? `${n(i)} ${n(i) === 1 ? 'clase' : 'clases'}` : 'Sin clases')))),
    h('div', `display:grid;grid-template-columns:52px repeat(7,minmax(0,1fr));position:relative;height:${total}px`,
      h('div', 'position:relative', slots.map((s) => s !== 'fold' && h('span', `position:absolute;right:8px;top:${top(s) + 4}px`, tx('secundario', `${pad(s)}:00`)))),
      WEEK.map((_, d) => h('div', `position:relative;border-left:1px solid ${C.r100};${d === 6 ? 'background:rgba(249,231,223,.35)' : ''}`,
        slots.map((s, i) => i > 0 && h('span', `position:absolute;left:0;right:0;top:${top(s)}px;height:1px;background:${C.r100}`)),
        CLS.filter((c) => c[0] === d).map(block))),
      !o.open && h('a', { style: `position:absolute;left:52px;right:0;top:${top('fold')}px;height:${FOLD}px;display:flex;align-items:center;justify-content:center;gap:8px;background:${C.r50};border-top:1px dashed ${C.r300};border-bottom:1px dashed ${C.r300};color:${C.r600};text-decoration:none`, href: '#', 'aria-expanded': 'false', 'data-c': 'horas-plegadas' },
        icon('down', 16), tx('compacto-600', 'Ver de 11:00 a 18:00'), tx('secundario', '· sin clases esta semana'))),
  ], 'overflow:hidden;padding:0 10px 10px');
};
const disc = (ic, label) => h('a', { style: `width:44px;height:44px;border-radius:22px;background:${C.blanco};box-shadow:${SOMBRA.disco};display:inline-flex;align-items:center;justify-content:center;color:${C.r600}`, href: '#', 'aria-label': label }, icon(ic, 18));
const weekBar = (ctx) => (ctx.wide
  ? h('div', 'display:flex;align-items:center;gap:12px;flex-wrap:wrap', h('div', 'width:260px', P.seg(['Clases', 'Nutrición'], 0, ['RW-horario.dc.html', 'RW-horario-nutricion.dc.html'])), h('span', 'flex:1'), P.smallBtn('Hoy'), disc('back', 'Semana anterior'), disc('chev', 'Semana siguiente'), tx('titulo-lista', '23 – 29 de noviembre de 2026'))
  : [P.seg(['Clases', 'Nutrición'], 0, ['RW-horario-cel.dc.html', 'RW-horario-nutricion-cel.dc.html']), h('div', 'display:flex;align-items:center;gap:8px', disc('back', 'Semana anterior'), tx('titulo-lista', '23 – 29 nov', 'flex:1;text-align:center'), disc('chev', 'Semana siguiente')),
    P.days(WEEK.map(([l, n], i) => ({ l, n, c: CLS.filter((c) => c[0] === i).length || '—', on: i === 4 })), 5)]);
const equipNote = P.note('alert', '<b style="font-weight:600">3 clases con más lugares que equipos.</b> Baja su capacidad o revisa Equipos.', { action: 'Revisar' });
const dayList = (ctx) => P.rows(M.TODAY.map((c) => ({ type: c.type, top: c.hour, title: c.type, sub: c.who, pill: c.st, href: ctx.wide ? 'RW-horario-clase.dc.html' : 'RW-horario-clase-cel.dc.html' })));
// The open class: when, who, full or free places, its tabs, who booked, the waiting list, and its actions.
const claseDetalle = () => [
  h('div', 'display:flex;flex-direction:column;gap:4px', tx('etiqueta', 'Vie 27 nov · 18:00 – 19:00'), h('div', 'display:flex;align-items:center;gap:10px;justify-content:space-between', tx('titulo-bloque', 'Reformer Pilates'), P.pill('Llena', 'solid')), h('div', 'display:flex;align-items:center;gap:6px', icon('user', 16), tx('compacto', 'Daniela Ortiz · 8 de 8 reservas'))),
  P.seg(['Reservas · 8', 'Editar', 'Serie semanal'], 0),
  P.rows(M.ROSTER.map(([i, nm, pl]) => ({ initials: i, title: nm, sub: pl, after: h('a', { style: `width:44px;height:44px;border-radius:22px;display:inline-flex;align-items:center;justify-content:center;color:${C.r600}`, href: '#', 'aria-label': `Opciones de la reserva de ${nm}` }, icon('more', 20)) }))),
  P.note('info', 'La lista de espera está abierta: 2 clientas esperan un lugar.'),
  acts(act('Reservar a una clienta', { kind: 'outline' }), act('Cancelar clase', { kind: 'danger' })),
];

module.exports = [
  ...page({ id: 'RW-horario-clase', title: 'Horario · clase abierta', section: SECTION, lot: 12, group: 'Horario', page: 'Clases', sideW: 400,
    head: { title: 'Horario', sub: 'Sucursal Achumani · sala única · 20 clases esta semana', actions: [act('Nueva clase', { icon: 'plus' })] },
    top: [weekBar, equipNote], main: [grid()], side: [panel(claseDetalle())],
    phoneHead: { title: 'Reformer Pilates', sub: 'Vie 27 nov · 18:00 – 19:00 · Daniela Ortiz · 8 de 8 reservas', back: 'Horario', backHref: 'RW-horario-cel.dc.html' }, tab: false, phoneTop: [],
    phoneMain: [h('div', 'align-self:flex-start', P.pill('Llena', 'solid')), claseDetalle().slice(1)] }),
];
Object.assign(module.exports, { WEEK, CLS, grid, weekBar, equipNote, dayList, claseDetalle, disc });
