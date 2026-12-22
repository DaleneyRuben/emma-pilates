// Ajustes · Planes with the fields of follow-up 333 (recommended classes a week and the plan's tag), which the older «Planes» boards
// of 70-ajustes.cjs lack. Follow-up 345 needs the edit form with one field in error on both sizes, in both looks, so it is composed
// here. The words are the ones of apps/admin-web/src/catalog/plans/plan-panel.tsx and plan-badge-field.tsx.
const W = require('./00-piezas.cjs');
const { MARCA, P, S, C, h, tx, page, act, linkBtn, views, drawer, pager, table, cell } = W;

const TABS = ['Tipos de clase', 'Planes', 'Sucursales', 'Reglas del estudio', 'QR del estudio'];
// [name, validity, recommended a week, classes, price, visible, tag]
const PLANS = [['Pase de invitada', '30 días', '—', '1 clase', 'Bs 0', false], ['Clase suelta', '30 días', '—', '1 clase', 'Bs 80', true], ['4 clases', '30 días', '1 por semana', '4 clases', 'Bs 290', true],
  ['8 clases', '30 días', '2 por semana', '8 clases', 'Bs 590', true, 'Más elegido'], ['12 clases', '30 días', '3 por semana', '12 clases', 'Bs 820', true], ['Bimestral 16 clases', '60 días', '3 por semana', '16 clases', 'Bs 1.120', true, 'Mejor precio'],
  ['Bimestral 24 clases', '60 días', '4 por semana', '24 clases', 'Bs 1.560', true], ['Trimestral 24 clases', '90 días', '3 por semana', '24 clases', 'Bs 1.590', true], ['Trimestral 36 clases', '90 días', '4 por semana', '36 clases', 'Bs 2.190', true]];
const list = table({ cols: [['Nombre', 'minmax(0,1.6fr)'], ['Vigencia', '100px'], ['Recomendado', '130px'], ['Clases incluidas', '130px'], ['Precio', '110px', 'right'], ['Visibilidad', '110px']].map(([label, w, align]) => ({ label, w, align, sortable: false })), gap: 20,
  rows: PLANS.map(() => ''),
  tableRow: (i) => { const p = PLANS[i]; return [h('span', 'display:flex;align-items:center;gap:8px;flex-wrap:wrap', tx('titulo-fila', p[0]), p[6] && P.pill(p[6])), cell(p[1]), cell(p[2]), cell(p[3]), cell(p[4], 'compacto-600', 'text-align:right'), h('span', '', P.pill(p[5] ? 'Visible' : 'Oculto', p[5] ? 'solid' : 'outline'))]; },
  phone: (i) => { const p = PLANS[i]; return { icon: 'doc', title: p[0], sub: `${p[1]} · ${p[3]}`, amount: p[4], pillBelow: [p[5] ? 'Visible' : 'Oculto', p[5] ? 'solid' : 'outline'], href: '#' }; } });
// The tag's field: its count on the label's line and the tag as the app shows it.
const tagField = () => h('div', 'display:flex;flex-direction:column;gap:6px',
  h('div', 'display:flex;justify-content:space-between;align-items:baseline;gap:8px', tx('compacto-600', 'Etiqueta (opcional)'), tx('secundario', '12/20')), S.field({ value: 'Mejor precio' }),
  h('span', 'display:flex;align-items:center;gap:8px;flex-wrap:wrap', tx('secundario', MARCA ? 'Así se ve en la app:' : 'Hasta 20 caracteres. En la app el plan se destaca con borde y esta etiqueta:'), P.pill('Mejor precio', 'solid')));
const PRECIO = 'Escribe un monto como 1.050,00.';
const form = [P.note('alert', '<b style="font-weight:600">Falta 1 dato para guardar</b><br>Precio', { danger: true }), S.field({ label: 'Nombre', value: 'Bimestral 16 clases' }), tagField(),
  h('div', 'display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;align-items:start', S.field({ label: 'Vigencia', value: '60 días', right: 'down' }), S.field({ label: 'Clases incluidas', value: '16' })),
  !MARCA && tx('secundario', 'Cantidad fija para todo el periodo.'),
  S.field({ label: 'Clases recomendadas por semana (opcional)', value: '3 clases por semana', right: 'down', hint: 'Solo es una sugerencia para la clienta; no limita sus reservas.' }),
  S.field({ label: 'Precio', value: '1120 Bs', error: PRECIO, hint: MARCA ? null : 'En bolivianos.' }),
  S.field({ label: 'Orden en la app', value: '6', hint: 'Los planes se muestran a las clientas de menor a mayor.' }),
  P.note('info', 'Las suscripciones vigentes y las compras ya iniciadas conservan su precio.'),
  (ctx) => h('div', `display:flex;${ctx.wide ? 'align-items:center;gap:16px' : 'flex-direction:column;gap:8px'};margin-top:4px`, W.R([act('Guardar'), linkBtn('Ocultar en la app')], ctx))];

module.exports = page({ id: 'RW-ajustes-plan-editar-error', title: 'Ajustes · Planes · editar con un dato por corregir', section: 'Ajustes · Planes', lot: 18, group: 'Ajustes', page: 'Planes', branch: 'Todo el estudio',
  fixed: true, phoneFixed: false, laptopH: 1040,
  head: { title: 'Planes', sub: MARCA ? undefined : 'El catálogo que las clientas ven al comprar un plan en la app.', actions: [act('Nuevo plan', { icon: 'plus', kind: 'outline' })] },
  top: [views(TABS, 1), P.select('Visibilidad: Todos', 'filter')], main: [list, pager('Mostrando 1–9 de 9 · página 1 de 1')],
  phoneHead: { title: 'Editar plan', back: 'Planes', backHref: 'RW-ajustes-planes-cel.dc.html' }, tab: false, phoneTop: [], phoneMain: form,
  over: (ctx) => ctx.wide && drawer({ title: 'Editar plan', body: form, w: 480 })(ctx) });
