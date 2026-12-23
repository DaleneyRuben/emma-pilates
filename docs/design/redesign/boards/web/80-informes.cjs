// Batch 17 · Informes (apps/admin-web/src/indicators/, recommendations/, report/, simulator/): «El mes» (four figures, the month's
// recommendations, money, classes held and the month report with its question), «Dinero» (Reporte and Finanzas) and «Simulador».
// The Coordinator opens only «El mes», without money, «Recalcular» or «Descartar» (navigation.ts, ADR-0108). Report tables are
// sortable on the laptop where they list records (owner's decision 3) and always rows on the phone.
const W = require('./00-piezas.cjs');
const { MARCA, P, S, C, RADIO, h, tx, icon, page, act, linkBtn, h2, views, panel, table, cell } = W;

const A = (...n) => n.map((x) => `W-B-${x}`);
const G = (...n) => n.map((x) => `W-G-${x}`);
const box = (x) => [P.card(x, 'padding:8px 16px')];
const fail = (text) => P.note('alert', text, { danger: true });
const err = (what) => P.card(S.error({ icon: 'alert', text: `No pudimos cargar ${what}.`, retry: 'Reintentar' }), 'padding:8px 16px');
const TABS = ['El mes', 'Dinero', 'Simulador'];
const round = (ic, label) => h('a', { style: `width:44px;height:44px;border-radius:22px;background:${C.blanco};${W.FLECHA}display:inline-flex;align-items:center;justify-content:center;color:${C.r600};box-shadow:0 2px 6px rgba(147,97,93,.14);flex-shrink:0`, href: '#', 'aria-label': label }, icon(ic, 18));
const stepper = (m = 'noviembre de 2026', last = true) => (ctx) => h('div', 'display:flex;align-items:center;gap:8px', round('back', 'Mes anterior'), tx('titulo-lista', m, ctx.wide ? '' : 'flex:1;text-align:center'), h('span', last ? 'opacity:.4' : '', round('chev', 'Mes siguiente')));
// A figure: label, amount, the lines that say what it counts.
const tile = (label, figure, lines = [], o = {}) => P.card([tx('etiqueta', label, MARCA ? '' : 'font-size:11px'), tx(o.big === false ? 'cifra' : 'cifra-grande', figure), lines.filter(Boolean).map((l) => (Array.isArray(l) ? tx('compacto-600', l[0]) : tx('secundario', l)))], `display:flex;flex-direction:column;gap:4px;padding:16px;${o.dark ? (MARCA ? `background:${C.rosa};color:${C.cacao};border-color:${C.rosa};` : `background:${C.r600};color:${C.blanco};`) : ''}`, { 'data-c': 'cifra' });
const grid = (n, kids, phoneCols = 2) => (ctx) => h('div', `display:grid;grid-template-columns:repeat(${ctx.wide ? n : phoneCols},minmax(0,1fr));gap:${ctx.wide ? 16 : 10}px`, W.R(kids, ctx));

// --- El mes -------------------------------------------------------------------------------------------------------------------------
const KPIS = (o = {}) => grid(4, o.empty ? [tile('Ocupación', '0 %', [], { dark: true }), tile('Clientas por clase', '0,0'), tile('Clientas activas', '41'), tile('Renovación', '0 %')]
  : [tile('Ocupación', '72 %', [], { dark: true }), tile('Clientas por clase', '5,8'), tile('Clientas activas', '41'), tile('Renovación', '68 %')]);
const MONEY = (o = {}) => grid(3, o.empty ? [tile('Cobrado', 'Bs 0'), tile('Devengado', 'Bs 0'), tile('Diferido', 'Bs 0')] : [tile('Cobrado', 'Bs 18.426'), tile('Devengado', 'Bs 12.940,50'), tile('Diferido', 'Bs 5.485,50')], 1);
const DAYS = [['lunes', '4', '3', '1,5'], ['martes', '4', '2', '2,0'], ['miércoles', '4', '2', '1,8'], ['jueves', '4', '1', '2,3'], ['viernes', '4', '1', '2,5'], ['sábado', '3', '1', '2,7']];
const SCHED = DAYS.map(([d, n, c, avg], i) => ({ who: `Daniela Ortiz · ${d}`, text: `Revisa el horario del ${d}: de ${n} clases, ${c} se ${c === '1' ? 'canceló' : 'cancelaron'} por mínimo; promedia ${avg} clientas.`, state: i < 4 ? 'Nueva' : 'Vista' }));
const CLIENTS = ['Carla Mendoza', 'Rocío Vargas', 'Sofía Guzmán'].map((n) => ({ who: n, link: true, text: 'Contacta a la clienta: tiene un plan vigente y no reservó este mes.', state: 'Nueva' }));
const SETTLED = [{ who: 'Elena Paredes', link: true, text: 'Contacta a la clienta: tiene un plan vigente y no reservó este mes.', state: 'Resuelta' }, { who: 'Lucía Fernández', link: true, text: 'Contacta a la clienta: tiene un plan vigente y no reservó este mes.', state: 'Resuelta' }, { who: 'Isabel Arce', link: true, text: 'Contacta a la clienta: tiene un plan vigente y no reservó este mes.', state: 'Descartada' }];
const finding = (f, ro) => P.card([h('div', 'display:flex;flex-direction:column;gap:6px;min-width:0', f.link ? h('a', { style: `color:${C.r600};align-self:flex-start;min-height:24px`, href: 'RW-clientas-ficha.dc.html' }, tx('enlace', f.who)) : tx('titulo-fila', f.who), tx('compacto', f.text)),
  h('div', 'display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:auto', P.pill(f.state, f.state === 'Nueva' ? 'solid' : 'outline'), !ro && f.state !== 'Descartada' && linkBtn('Descartar', { style: 'enlace-secundario' }))], 'display:flex;flex-direction:column;gap:10px;padding:16px 18px');
const recHead = (ro, busy) => P.card([tx('etiqueta', 'Recomendaciones del mes', 'flex:1'), !ro && h('a', { style: `display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 14px;box-sizing:border-box;border-radius:999px;background:${MARCA ? `${C.blanco};border:1px solid ${C.r400}` : C.r100};color:${C.r600};text-decoration:none`, href: '#', 'data-c': 'boton' }, busy && h('span', `width:14px;height:14px;border-radius:7px;border:2px solid ${C.r300};border-top-color:${C.r600};box-sizing:border-box`), tx('boton-chico', 'Recalcular'))], 'display:flex;align-items:center;gap:10px;padding:6px 6px 6px 18px;min-height:56px');
const recs = (o = {}) => (ctx) => {
  const kind = o.kind ?? 0; const list = o.list || [SCHED, CLIENTS, SETTLED][kind];
  const body = o.recs === 'loading' ? h('div', { role: 'status', 'aria-label': 'Cargando las recomendaciones…' }, W.R([grid(2, [0, 1, 2, 3].map(() => P.card([S.bone('45%', 14), S.bone('90%', 12), S.bone('70%', 12), S.bone(64, 24, 8, 'margin-top:8px')], 'display:flex;flex-direction:column;gap:8px;padding:16px', { 'aria-hidden': 'true' })), 1)], ctx))
    : o.recs === 'error' ? err('las recomendaciones')
      : o.recs === 'empty' ? P.card(tx('cuerpo', 'Nada que revisar este mes.'), 'padding:24px;text-align:center')
        : [P.chips([`Horario · ${o.kind === 0 && o.groupEmpty ? 0 : 6}`, 'Clientas · 3', 'Resueltas'], kind, true),
          o.groupEmpty ? P.card(tx('cuerpo', 'Nada pendiente en este grupo.'), 'padding:24px;text-align:center') : grid(2, list.map((f) => finding(f, o.coord)), 1)];
  return W.R([h('section', { style: 'display:flex;flex-direction:column;gap:12px', 'aria-label': 'Recomendaciones del mes' }, W.R([recHead(o.coord, o.busy), o.recalcFail && fail('No pudimos recalcular las recomendaciones.'), body], ctx))], ctx);
};
const bs = (v) => { const [a, d] = v.toFixed(2).split('.'); return a.replace(/\B(?=(\d{3})+$)/g, '.') + (d === '00' ? '' : `,${d}`); };
// The plot takes the whole width of its card (owner, 2026-12-22); the bars widen on the laptop so one month does not look lost.
const barW = (ctx, months, series) => (!MARCA ? (series > 1 ? 26 : 44) : !ctx.wide ? (series > 1 ? (months > 1 ? 34 : 60) : 44) : months === 1 ? 140 : series > 1 ? 88 : 104);
const bars = (list, max, ticks) => (ctx) => h('div', `display:flex;gap:12px;align-items:stretch;height:200px;${MARCA ? '' : 'max-width:520px;'}margin-bottom:24px`,
  h('div', 'display:flex;flex-direction:column;justify-content:space-between;padding-top:10px;margin-bottom:-9px', ticks.map((t) => tx('secundario', t, `text-align:right${MARCA ? ';white-space:nowrap' : ''}`))),
  h('div', `flex:1;display:flex;align-items:flex-end;justify-content:space-around;gap:${ctx.wide ? 24 : MARCA ? 6 : 12}px;border-bottom:1px solid ${C.r200};position:relative;padding:0 8px`, list.map(([m, vals]) => h('div', `display:flex;flex-direction:column;align-items:center;gap:6px;height:100%;justify-content:flex-end;position:relative;top:${MARCA ? 24 : 22}px`,
    h('div', `display:flex;align-items:flex-end;gap:${MARCA && !ctx.wide && list.length > 1 ? 4 : 6}px;height:178px`, vals.map(([v, col], i) => h('span', 'position:relative;display:block', MARCA && vals.length > 1 && h('span', `position:absolute;${!ctx.wide && list.length > 1 && i > 0 ? 'left:0' : 'left:50%;transform:translateX(-50%)'};bottom:100%;padding-bottom:4px;white-space:nowrap`, tx('pastilla', ctx.wide || list.length === 1 ? `Bs ${bs(v)}` : bs(v))), h('span', { style: `display:block;width:${barW(ctx, list.length, vals.length)}px;height:${Math.max(2, Math.round((v / max) * 178))}px;background:${col};border-radius:4px 4px 0 0`, 'aria-hidden': 'true' })))), tx('secundario', m)))));
const held = (o = {}) => (ctx) => (o.empty ? P.card(tx('cuerpo', 'Sin clases dictadas en este mes.'), 'padding:24px;text-align:center')
  : P.card([tx('titulo-seccion', 'Clases dictadas'), bars([['Sep', [[82, C.r500]]], ['Oct', [[91, C.r500]]], ['Nov', [[84, C.r500]]]], 100, ['100', '75', '50', '25', '0'])(ctx)], 'display:flex;flex-direction:column;gap:14px;padding:16px 20px', { role: 'img', 'aria-label': 'Clases dictadas: septiembre 82, octubre 91, noviembre 84' }));
const PARAS = ['En noviembre de 2026 se dictaron 84 clases, con una ocupación del 72 %. Había 41 clientas activas.', 'La renovación del mes fue del 68 %.', 'Se cancelaron 10 clases por no llegar al mínimo de reservas.', 'Hay 9 recomendaciones para revisar. Estas son las principales, cada una con el dato que la sostiene.'];
const ACTIONS = [['Contacta a las 3 clientas que no reservaron este mes.', 'Tienen un plan vigente y no reservaron ninguna clase este mes.'], ['Revisa el horario del lunes.', 'De 4 clases, 3 se cancelaron por mínimo; promedia 1,5 clientas.'], ['Revisa el horario del martes.', 'De 4 clases, 2 se cancelaron por mínimo; promedia 2,0 clientas.']];
const report = (o = {}) => (ctx) => (o.report === 'loading' ? P.card([tx('titulo-bloque', 'Informe del mes'), h('div', { style: 'display:flex;flex-direction:column;gap:8px', role: 'status', 'aria-label': 'Cargando el informe…' }, S.bone('95%', 14), S.bone('80%', 14), S.bone('88%', 14), S.bone('60%', 14))], 'display:flex;flex-direction:column;gap:14px;padding:16px 20px')
  : o.report === 'error' ? err('el informe')
    : P.card([tx('titulo-bloque', 'Informe del mes'), (o.empty ? ['En octubre de 2026 no se dictaron clases.'] : PARAS).map((p) => tx('cuerpo', p)),
      !o.empty && h('ul', { style: 'margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:12px', 'aria-label': 'Acciones' }, ACTIONS.map(([t, b]) => h('li', 'display:flex;flex-direction:column;gap:2px', tx('titulo-fila', t), tx('secundario', `Porque: ${b}`)))),
      h('div', `display:flex;${ctx.wide ? 'align-items:flex-end' : 'flex-direction:column;align-items:stretch'};gap:10px`, h('div', 'flex:1;min-width:0', S.field({ label: 'Pregunta sobre el mes', value: o.question || '', focus: !!o.question })), W.R([act('Preguntar', { busy: o.asking })], ctx)),
      o.askFail && fail('No pudimos responder la pregunta.'), o.answer && tx('cuerpo', 'El lunes: promedió 1,5 clientas por clase y 3 de sus 4 clases se cancelaron por no llegar al mínimo de reservas. Los otros días promediaron 2 clientas o más.')], 'display:flex;flex-direction:column;gap:12px;padding:16px 20px', { 'aria-label': 'Informe del mes' }));
const elMes = (id, title, o = {}) => page({ id, title: `Informes · El mes · ${title}`, section: 'Informes · El mes', lot: 17, group: 'Informes', page: 'El mes', role: o.coord ? 'coord' : undefined, branch: 'Todo el estudio',
  covers: o.covers, phoneCovers: o.covers, phoneReplaces: o.phoneReplaces,
  head: { title: 'El mes', sub: 'Asistencia, ocupación y clientas del mes', actions: [stepper(o.empty ? 'octubre de 2026' : undefined, !o.empty)] }, top: [!o.coord && views(TABS, 0)],
  main: o.kpis === 'loading' ? [(ctx) => h('div', { role: 'status', 'aria-label': 'Cargando los indicadores…' }, W.skelTiles(4)(ctx)), recs(o)]
    : o.kpis === 'error' ? [err('los indicadores'), recs(o)]
      : [KPIS(o), recs(o), !o.coord && MONEY(o), held(o), !o.noReport && report(o)] });

// --- Dinero · Reporte ---------------------------------------------------------------------------------------------------------------
const RANGE = ['Este mes', 'Últimos 3 meses', 'Últimos 6 meses', 'Elegir fechas'];
const picker = (o = {}) => (ctx) => h('div', 'display:flex;flex-direction:column;gap:10px', h('div', `display:flex;${ctx.wide ? 'align-items:center' : 'flex-direction:column;align-items:stretch'};gap:10px;flex-wrap:wrap`,
  ctx.wide ? h('div', 'width:560px', P.seg(RANGE, o.range ?? 0)) : P.chips(RANGE, o.range ?? 0), MARCA && ctx.wide ? h('div', 'display:flex;align-self:center', P.select(`Sucursal: ${o.branch ? 'Achumani' : 'Todas las sucursales'}`, 'pin')) : P.select(`Sucursal: ${o.branch ? 'Achumani' : 'Todas las sucursales'}`, 'pin')),
  o.range === 3 && h('div', `display:grid;grid-template-columns:${ctx.wide ? '200px 200px' : 'minmax(0,1fr) minmax(0,1fr)'};gap:10px`, S.field({ label: 'Desde', value: o.from || '01/11/2026', icon: 'cal' }), S.field({ label: 'Hasta', value: o.to || '27/11/2026', icon: 'cal' })),
  o.dateErr && fail('La fecha inicial no puede ser posterior a la final.'));
const VOIDED = P.card([tx('titulo-fila', 'Ventas anuladas'), tx('secundario', 'Fuera de los totales. Una anulación corrige un error y no devuelve dinero.'), h('div', 'display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap', tx('secundario', 'Se registró dos veces'), tx('secundario', 'Bs 247 · mié 18 nov · 19:40'))], 'display:flex;flex-direction:column;gap:6px;padding:12px 16px', { 'aria-label': 'Ventas anuladas' });
const reportTiles = (o = {}) => grid(3, o.zero ? [tile('Entró', 'Bs 0', ['Pagos confirmados en el rango', 'Efectivo Bs 0 · QR Bs 0', 'Planes Bs 0 · Evaluaciones Bs 0'], { dark: true }), tile('Salió', 'Bs 0', ['Nómina más los gastos de cada sucursal']), tile('Quedó', 'Bs 0', ['Ingresos menos gastos'])]
  : o.branch ? [tile('Entró', 'Bs 3.299,50', [['+9 % que octubre'], 'Pagos en efectivo cobrados en Achumani'], { dark: true }), tile('Salió', 'Bs 550,50', ['Gastos registrados en Achumani']), tile('Quedó', 'Bs 2.749', ['Ingresos menos gastos'])]
    : [tile('Entró', o.months ? 'Bs 49.966' : 'Bs 18.426', [!o.months && ['+13 % que octubre'], 'Pagos confirmados en el rango', o.months ? 'Efectivo Bs 9.870,50 · QR Bs 40.095,50' : 'Efectivo Bs 3.299,50 · QR Bs 15.126,50', o.months ? 'Planes Bs 48.256 · Evaluaciones Bs 1.710' : 'Planes Bs 17.796 · Evaluaciones Bs 630'], { dark: true }),
      tile('Salió', o.months ? 'Bs 21.510,50' : 'Bs 1.525,50', ['Nómina más los gastos de cada sucursal']),
      tile('Quedó', o.months ? '+Bs 28.455,50' : '+Bs 16.900,50', ['Ingresos menos gastos', o.budget === false ? 'Punto de equilibrio: carga el presupuesto en Finanzas' : 'Punto de equilibrio de noviembre: Bs 22.160,71'])], 1);
const CONCEPTS = (b) => [['Planes vendidos', b ? 'Bs 3.159,50' : 'Bs 17.796', b ? 'Bs 2.892' : 'Bs 15.840'], ['Evaluaciones', b ? 'Bs 140' : 'Bs 630', b ? 'Bs 140' : 'Bs 490'], ['Entró', b ? 'Bs 3.299,50' : 'Bs 18.426', b ? 'Bs 3.032' : 'Bs 16.330', true],
  ...(b ? [] : [['Sueldos', 'Bs 975', 'Bs 9.135']]), ['Gastos del estudio', 'Bs 550,50', 'Bs 980'], ['Salió', b ? 'Bs 550,50' : 'Bs 1.525,50', b ? 'Bs 980' : 'Bs 10.115', true], ['Quedó', b ? '+Bs 2.749' : '+Bs 16.900,50', b ? '+Bs 2.052' : '+Bs 6.215', true]];
const comparison = (o = {}) => (o.cmpFail ? err('la comparación con el mes anterior') : [h2('Mes contra mes'), table({ cols: [{ label: 'Concepto', w: 'minmax(0,1fr)', sortable: false }, { label: 'Noviembre de 2026', w: '200px', align: 'right', sortable: false }, { label: 'Octubre de 2026', w: '200px', align: 'right', sortable: false }],
  rows: CONCEPTS(o.branch).map(() => ''), tableRow: (i) => { const c = CONCEPTS(o.branch)[i]; return [cell(c[0], c[3] ? 'titulo-fila' : 'compacto'), cell(c[1], c[3] ? 'titulo-fila' : 'compacto', 'text-align:right'), cell(c[2], c[3] ? 'titulo-fila' : 'compacto', 'text-align:right')]; },
  phone: (i) => { const c = CONCEPTS(o.branch)[i]; return { icon: c[3] ? 'chart' : 'money', title: c[0], sub: `noviembre ${c[1]} · octubre ${c[2]}` }; } })]);
const MONTHS3 = [['septiembre de 2026', 'Bs 15.210', 'Bs 9.870', '+Bs 5.340'], ['octubre de 2026', 'Bs 16.330', 'Bs 10.115', '+Bs 6.215'], ['noviembre de 2026', 'Bs 18.426', 'Bs 1.525,50', '+Bs 16.900,50']];
const monthChart = (o = {}) => (ctx) => P.card([tx('titulo-seccion', 'Mes por mes'), !MARCA && tx('secundario', 'Ingresos y gastos comparados por mes, en bolivianos'),
  h('div', 'display:flex;gap:16px;align-items:center', h('span', 'display:inline-flex;gap:6px;align-items:center', h('span', `width:12px;height:12px;border-radius:3px;background:${C.r600}`), tx('secundario', 'Ingresos')), h('span', 'display:inline-flex;gap:6px;align-items:center', h('span', `width:12px;height:12px;border-radius:3px;background:${C.r300}`), tx('secundario', 'Gastos'))),
  bars(o.months ? [['Sep', [[15210, C.r600], [9870, C.r300]]], ['Oct', [[16330, C.r600], [10115, C.r300]]], ['Nov', [[18426, C.r600], [1525.5, C.r300]]]] : o.branch ? [['Nov', [[3299.5, C.r600], [550.5, C.r300]]]] : [['Nov', [[18426, C.r600], [1525.5, C.r300]]]], 20000, ['Bs 20.000', 'Bs 10.000', 'Bs 0'])(ctx)],
'display:flex;flex-direction:column;gap:8px;padding:16px 20px', { role: 'img', 'aria-label': 'Mes por mes: ingresos y gastos' });
const CATS = (b, m) => (MARCA && m ? [['Nómina', 'Bs 19.100', 'Viene de Nómina, no de las categorías'], ['Luz', 'Bs 1.290'], ['Agua', 'Bs 759'], ['Limpieza', 'Bs 361,50']] : b ? [['Luz', 'Bs 430'], ['Limpieza', 'Bs 120,50']] : [['Nómina', 'Bs 975', 'Viene de Nómina, no de las categorías'], ['Luz', 'Bs 430'], ['Limpieza', 'Bs 120,50']]);
const catTable = (o = {}) => [h2('Gastos por categoría'), o.zero ? P.card(tx('compacto', 'Sin gastos en este rango.'), 'padding:16px') : table({ cols: [{ label: 'Categoría', w: 'minmax(0,1fr)' }, { label: 'Monto total', w: '140px', align: 'right', sorted: 'desc' }],
  rows: [...CATS(o.branch, o.months), ['Total de gastos', MARCA && o.months ? 'Bs 21.510,50' : o.branch ? 'Bs 550,50' : 'Bs 1.525,50', null, true]].map(() => ''),
  tableRow: (i) => { const c = [...CATS(o.branch, o.months), ['Total de gastos', MARCA && o.months ? 'Bs 21.510,50' : o.branch ? 'Bs 550,50' : 'Bs 1.525,50', null, true]][i]; return [c[2] ? h('span', 'display:flex;flex-direction:column', tx('compacto-600', c[0]), tx('secundario', c[2])) : cell(c[0], c[3] ? 'titulo-fila' : 'compacto'), cell(c[1], c[3] ? 'titulo-fila' : 'compacto', 'text-align:right')]; },
  phone: (i) => { const c = [...CATS(o.branch, o.months), ['Total de gastos', MARCA && o.months ? 'Bs 21.510,50' : o.branch ? 'Bs 550,50' : 'Bs 1.525,50', null, true]][i]; return { icon: c[3] ? 'chart' : 'money', title: c[0], sub: c[2] || undefined, amount: c[1] }; } })];
const monthTable = (o = {}) => { const list = o.zero ? [['marzo de 2026', 'Bs 0', 'Bs 0', 'Bs 0']] : o.months ? MONTHS3 : [o.branch ? ['noviembre de 2026', 'Bs 3.299,50', 'Bs 550,50', '+Bs 2.749'] : MONTHS3[2]];
  const total = o.zero ? ['Total del rango', 'Bs 0', 'Bs 0', 'Bs 0'] : o.months ? ['Total del rango', 'Bs 49.966', 'Bs 21.510,50', '+Bs 28.455,50'] : ['Total del rango', ...list[0].slice(1)];
  const all = [...list, total];
  return [h2('Totales por mes'), table({ cols: [{ label: 'Mes', w: 'minmax(130px,1fr)', sorted: 'asc' }, { label: 'Ingresos', w: '92px', align: 'right' }, { label: 'Gastos', w: '92px', align: 'right' }, { label: 'Neto', w: '104px', align: 'right' }],
    rows: all.map(() => ''), tableRow: (i) => { const m = all[i]; const t = i === all.length - 1; return [cell(m[0], t ? 'titulo-fila' : 'compacto'), cell(m[1], t ? 'titulo-fila' : 'compacto', 'text-align:right'), cell(m[2], t ? 'titulo-fila' : 'compacto', 'text-align:right'), cell(m[3], t ? 'titulo-fila' : 'compacto-600', 'text-align:right')]; },
    phone: (i) => { const m = all[i]; return { icon: i === all.length - 1 ? 'chart' : 'cal', title: m[0], sub: `Ingresos ${m[1]} · gastos ${m[2]}`, amount: m[3] }; } })];
};
const revenue = (o = {}) => [h2(`Ingreso devengado · ${o.zero ? 'marzo de 2026' : 'noviembre de 2026'}`), o.revenue === 'loading' ? (ctx) => h('div', { role: 'status', 'aria-label': 'Cargando el ingreso devengado…' }, W.skelTiles(3)(ctx))
  : o.revenue === 'error' ? err('el ingreso devengado')
    : [grid(3, o.zero ? [tile('Caja', 'Bs 0', [], { big: false }), tile('Devengado', 'Bs 0', [], { big: false }), tile('Diferido', 'Bs 0', [], { big: false })] : [tile('Caja', 'Bs 18.426', [], { big: false }), tile('Devengado', 'Bs 12.940,50', [], { big: false }), tile('Diferido', 'Bs 5.485,50', [], { big: false })], 1),
      P.card([tx('titulo-fila', `Clases pendientes de dar hoy: ${o.zero ? '0' : '512'}`), o.branch && tx('secundario', 'Todo el estudio, no solo Achumani: no se separa por sucursal.')], 'display:flex;flex-direction:column;gap:2px;padding:12px 18px')]];
const tablesPair = (o) => (ctx) => h('div', `display:grid;grid-template-columns:${ctx.wide ? 'minmax(0,1fr) minmax(0,1fr)' : '1fr'};gap:20px;align-items:start`, h('div', 'display:flex;flex-direction:column;gap:10px;min-width:0', W.R(catTable(o), ctx)), h('div', 'display:flex;flex-direction:column;gap:10px;min-width:0', W.R(monthTable(o), ctx)));
const reportBody = (o = {}) => (o.state === 'loading' ? [(ctx) => h('div', { role: 'status', 'aria-label': 'Cargando el reporte…', style: 'display:flex;flex-direction:column;gap:14px' }, W.skelTiles(3)(ctx), W.skelList(4)), revenue({ revenue: 'loading' })]
  : o.state === 'error' ? [err('el reporte'), revenue(o)]
    : [o.voided && VOIDED, reportTiles(o), !o.months && comparison(o), o.zero ? P.card(tx('cuerpo', 'Sin ingresos ni gastos en este rango.'), 'padding:24px;text-align:center') : monthChart(o), tablesPair(o), revenue(o)]);
const dineroSub = (o) => (o.zero ? 'dom 1 mar – mar 31 mar · Todas las sucursales' : o.months ? 'mar 1 sep – vie 27 nov · Todas las sucursales' : `dom 1 nov – vie 27 nov · ${o.branch ? 'Sucursal Achumani' : 'Todas las sucursales'}`);
const dinero = (id, title, o = {}) => page({ id, title: `Informes · Dinero · ${title}`, section: 'Informes · Dinero', lot: 17, group: 'Informes', page: 'Dinero', branch: o.branch ? 'Achumani' : 'Todo el estudio',
  covers: o.covers, phoneCovers: o.covers, phoneReplaces: o.phoneReplaces,
  head: { title: 'Dinero', sub: o.finance ? 'Caja del mes · Todas las sucursales' : dineroSub(o) }, top: [views(TABS, 1), !o.finance && picker(o), (ctx) => h('div', ctx.wide ? 'width:300px' : '', P.seg(['Reporte', 'Finanzas'], o.finance ? 1 : 0)), !o.finance && o.branch && P.card(tx('cuerpo', 'La nómina y los ingresos por QR se ven solo en «Todas las sucursales».'), 'padding:12px 18px')],
  main: o.finance ? finance(o) : reportBody(o) });

// --- Dinero · Finanzas --------------------------------------------------------------------------------------------------------------
const BUDGET = [['Alquiler', 'Bs 6.500', 'Bs 0'], ['Sueldos', 'Bs 9.000', 'Bs 975'], ['Luz y agua', 'Bs 600', 'Bs 430'], ['Limpieza', 'Bs 300', 'Bs 120,50'], ['Mantenimiento de equipos', 'Bs 400', 'Bs 0'], ['Publicidad', 'Bs 500', 'Bs 0'], ['Imprevistos (5 %)', 'Bs 865', '—'], ['Total', 'Bs 18.165', 'Bs 1.525,50', true]];
const budgetTable = () => [h2('Presupuesto frente a lo gastado'), table({ cols: [{ label: 'Línea', w: 'minmax(0,1fr)', sortable: false }, { label: 'Presupuesto', w: '160px', align: 'right', sortable: false }, { label: 'Gastado', w: '160px', align: 'right', sortable: false }],
  rows: BUDGET.map(() => ''), tableRow: (i) => { const b = BUDGET[i]; return [cell(b[0], b[3] ? 'titulo-fila' : 'compacto'), cell(b[1], b[3] ? 'titulo-fila' : 'compacto', 'text-align:right'), cell(b[2], b[3] ? 'titulo-fila' : 'compacto', 'text-align:right')]; },
  phone: (i) => { const b = BUDGET[i]; return { icon: b[3] ? 'chart' : 'doc', title: b[0], sub: `Presupuesto ${b[1]} · gastado ${b[2]}` }; } })];
const finance = (o = {}) => [stepper(), o.fin === 'loading' ? (ctx) => h('div', { role: 'status', 'aria-label': 'Cargando las finanzas…' }, W.skelTiles(4)(ctx)) : o.fin === 'error' ? err('las finanzas') : [
  grid(4, [tile('Ingresos en caja', 'Bs 18.426', ['Pagos confirmados en el mes'], { dark: true }), tile('Impuesto', 'Bs 2.948,16', ['16 % de los ingresos en caja']), tile('Resultado', '+Bs 13.502,34', ['Ingresos en caja menos impuesto, gastos, sueldos y nutricionista']),
    tile('Punto de equilibrio', o.budget ? 'Bs 22.160,71' : '—', [o.budget ? 'Ingreso en caja que cubre el presupuesto y la nutricionista' : 'Carga tu presupuesto para calcularlo'])], 1),
  P.card([tx('compacto', 'Costo de la nutricionista Bs 450'), tx('compacto', 'Sueldos pagados Bs 975')], 'display:flex;flex-direction:column;gap:2px;padding:12px 18px'),
  o.budget ? budgetTable() : (ctx) => W.R(box(S.empty({ fig: 'side.png', title: 'Aún no hay presupuesto.', action: W.R([W.act('Cargar presupuesto de apertura', { busy: o.seedBusy }), o.seedFail && h('div', 'margin-top:8px', fail('No pudimos cargar el presupuesto.'))], ctx) })), ctx)]];

// --- Simulador ----------------------------------------------------------------------------------------------------------------------
const FIELDS = [['Clases por semana', '33'], ['Clientas por clase', '4'], ['Precio por clase para la clienta (Bs)', '70'], ['Pago por clase a la instructora (Bs)', '65'], ['Clientas incluidas en el pago', '4'], ['Pago por clienta extra (Bs)', '8'], ['Costos fijos (Bs)', '21175'], ['Impuestos (%)', '16']];
const assumptions = (o = {}) => (ctx) => panel([tx('etiqueta', 'Tus supuestos'), h('div', `display:grid;grid-template-columns:${ctx.wide ? 'minmax(0,1fr) minmax(0,1fr)' : '1fr'};gap:14px`, FIELDS.map(([l, v], i) => S.field({ label: l, value: o.bad && i === 7 ? '100' : v })))], 'padding:24px')(ctx);
const result = () => panel([tx('etiqueta', 'Quedaría al mes'), tx('cifra-grande', 'Bs 3.163,60'), tx('secundario', '143 clases · ingreso Bs 40.040'),
  S.facts([['Entraría', 'Bs 40.040'], ['Saldría', 'Bs 36.876,40']]),
  P.card([tx('etiqueta', 'Punto de equilibrio', 'font-size:11px'), tx('cifra', 'Bs 36.273,81'), tx('secundario', 'Ingreso en caja que cubre los costos fijos, el pago a instructoras y el impuesto'), tx('secundario', '(costos fijos Bs 21.175 + pago a instructoras Bs 9.295) ÷ (1 − 16 % de impuesto) = Bs 36.273,81')], `display:flex;flex-direction:column;gap:4px;padding:14px;background:${C.crema}`)], 'padding:24px');
const PROJ = [['3', 'Bajo', 'Bs 90.090', 'Bs 91.410', 'Bs 14.414,40', '−Bs 15.734,40'], ['3', 'Base', 'Bs 120.120', 'Bs 91.410', 'Bs 19.219,20', 'Bs 9.490,80'], ['3', 'Alto', 'Bs 150.150', 'Bs 94.842', 'Bs 24.024', 'Bs 31.284'],
  ['6', 'Bajo', 'Bs 180.180', 'Bs 182.820', 'Bs 28.828,80', '−Bs 31.468,80'], ['6', 'Base', 'Bs 240.240', 'Bs 182.820', 'Bs 38.438,40', 'Bs 18.981,60'], ['6', 'Alto', 'Bs 300.300', 'Bs 189.684', 'Bs 48.048', 'Bs 62.568'],
  ['12', 'Bajo', 'Bs 360.360', 'Bs 365.640', 'Bs 57.657,60', '−Bs 62.937,60'], ['12', 'Base', 'Bs 480.480', 'Bs 365.640', 'Bs 76.876,80', 'Bs 37.963,20'], ['12', 'Alto', 'Bs 600.600', 'Bs 379.368', 'Bs 96.096', 'Bs 125.136']];
const projection = () => [h2('Proyección'), tx('secundario', 'El mes de arriba se repite. Bajo es el 80 % de las clientas y Alto el 120 %, con un tope de 12 por clase.'),
  table({ cols: [{ label: 'Meses', w: '80px', sortable: false }, { label: 'Escenario', w: '110px', sortable: false }, { label: 'Ingreso', w: 'minmax(0,1fr)', align: 'right', sortable: false }, { label: 'Costos', w: 'minmax(0,1fr)', align: 'right', sortable: false }, { label: 'Impuesto', w: 'minmax(0,1fr)', align: 'right', sortable: false }, { label: 'Resultado', w: 'minmax(0,1fr)', align: 'right', sortable: false }],
    rows: PROJ.map(() => ''), tableRow: (i) => { const p = PROJ[i]; return [cell(p[0]), cell(p[1], 'compacto-600'), cell(p[2], 'compacto', 'text-align:right'), cell(p[3], 'compacto', 'text-align:right'), cell(p[4], 'compacto', 'text-align:right'), cell(p[5], 'compacto-600', `text-align:right;${p[5].startsWith('−') ? `color:${C.destructivo}` : ''}`)]; },
    phone: (i) => { const p = PROJ[i]; return { icon: 'chart', title: `${p[0]} meses · ${p[1]}`, sub: `Ingreso ${p[2]} · costos ${p[3]}`, sub2: `Impuesto ${p[4]}`, amount: p[5] }; } })];
const pair = (l, r) => (ctx) => h('div', `display:grid;grid-template-columns:${ctx.wide ? 'minmax(0,1fr) minmax(0,1fr)' : '1fr'};gap:20px;align-items:start`, h('div', 'display:flex;flex-direction:column;gap:12px;min-width:0', W.R([l], ctx)), h('div', 'display:flex;flex-direction:column;gap:12px;min-width:0', W.R([r], ctx)));
const BAD = 'Escribe números enteros. El impuesto tiene que ser menor que 100.';
const simulador = (id, title, o = {}) => page({ id, title: `Informes · Simulador · ${title}`, section: 'Informes · Simulador', lot: 17, group: 'Informes', page: 'Simulador', role: o.coord ? 'coord' : undefined, branch: 'Todo el estudio',
  covers: o.covers, phoneCovers: o.covers, phoneReplaces: o.phoneReplaces,
  head: { title: 'Simulador', sub: o.coord ? undefined : 'Prueba un mes con otros números. Nada se guarda: es un cálculo de este momento.' }, top: [!o.coord && views(TABS, 2)],
  main: o.coord ? [P.card(tx('cuerpo', 'No tienes permiso para ver esta sección.'), 'padding:40px 24px;text-align:center', { role: 'alert' })]
    : [pair(assumptions(o), o.bad ? fail(BAD) : result()), !o.bad && projection()] });

module.exports = [
  // El mes
  ...elMes('RW-informes', 'horario', { phoneReplaces: ['RW-informes-420.dc.html'] }),
  ...elMes('RW-informes-rec-clientas', 'recomendaciones · Clientas', { kind: 1 }),
  ...elMes('RW-informes-rec-resueltas', 'recomendaciones · Resueltas', { kind: 2, covers: A(117) }),
  ...elMes('RW-informes-rec-grupo-vacio', 'recomendaciones · grupo sin pendientes', { kind: 0, groupEmpty: true, covers: A(116) }),
  ...elMes('RW-informes-rec-cargando', 'recomendaciones cargando', { recs: 'loading', covers: A(115) }),
  ...elMes('RW-informes-rec-error', 'recomendaciones con error', { recs: 'error', covers: A(115) }),
  ...elMes('RW-informes-recalcular', 'recalculando', { busy: true }),
  ...elMes('RW-informes-recalcular-error', 'error al recalcular', { recalcFail: true, covers: A(115) }),
  ...elMes('RW-informes-vacio', 'mes sin clases ni recomendaciones', { empty: true, recs: 'empty' }),
  ...elMes('RW-informes-cargando', 'indicadores cargando', { kpis: 'loading', covers: A(113) }),
  ...elMes('RW-informes-indicadores-error', 'indicadores con error', { kpis: 'error', covers: A(114) }),
  ...elMes('RW-informes-informe-cargando', 'informe del mes cargando', { report: 'loading', covers: A(118) }),
  ...elMes('RW-informes-informe-error', 'informe del mes con error', { report: 'error', covers: A(118) }),
  ...elMes('RW-informes-pregunta', 'respuesta a una pregunta', { question: '¿Qué día tuvo menos clientas?', answer: true, covers: G(62) }),
  ...elMes('RW-informes-pregunta-error', 'pregunta que falló', { question: '¿Qué día tuvo menos clientas?', askFail: true, covers: A(119) }),
  ...elMes('RW-informes-coordinadora', 'coordinadora · solo lectura', { coord: true, covers: [...A(120), ...G(61)] }),
  ...elMes('RW-informes-coordinadora-sin-informe', 'coordinadora · sin informe del mes', { coord: true, noReport: true, covers: [...A(120), ...G(61)] }),
  // Dinero · Reporte
  ...dinero('RW-informes-dinero', 'Reporte', { phoneReplaces: ['RW-informes-dinero-420.dc.html'] }),
  ...dinero('RW-informes-dinero-sin-presupuesto', 'Reporte · mes sin presupuesto', { budget: false, covers: G(63) }),
  ...dinero('RW-informes-dinero-tres-meses', 'Reporte · últimos 3 meses', { range: 1, months: true }),
  ...dinero('RW-informes-dinero-fechas', 'Reporte · elegir fechas con fechas al revés', { range: 3, from: '20/11/2026', to: '19/11/2026', dateErr: true }),
  ...dinero('RW-informes-dinero-sucursal', 'Reporte · una sucursal', { branch: true }),
  ...dinero('RW-informes-dinero-anuladas', 'Reporte · ventas anuladas', { voided: true, covers: A(124) }),
  ...dinero('RW-informes-dinero-vacio', 'Reporte · rango sin ingresos ni gastos', { range: 3, from: '01/03/2026', to: '31/03/2026', zero: true, covers: A(123) }),
  ...dinero('RW-informes-dinero-cargando', 'Reporte · cargando', { state: 'loading', covers: [...A(121), ...A(126)] }),
  ...dinero('RW-informes-dinero-error', 'Reporte · error al cargar', { state: 'error', covers: A(122) }),
  ...dinero('RW-informes-dinero-comparacion-error', 'Reporte · mes contra mes con error', { cmpFail: true, covers: A(125) }),
  ...dinero('RW-informes-dinero-devengado-error', 'Reporte · ingreso devengado con error', { revenue: 'error', covers: A(126) }),
  // Dinero · Finanzas
  ...dinero('RW-informes-finanzas', 'Finanzas · sin presupuesto', { finance: true }),
  ...dinero('RW-informes-finanzas-presupuesto', 'Finanzas · con presupuesto', { finance: true, budget: true, covers: A(128) }),
  ...dinero('RW-informes-finanzas-presupuesto-error', 'Finanzas · error al cargar el presupuesto', { finance: true, seedFail: true, covers: A(129) }),
  ...dinero('RW-informes-finanzas-cargando', 'Finanzas · cargando', { finance: true, fin: 'loading', covers: A(127) }),
  ...dinero('RW-informes-finanzas-error', 'Finanzas · error al cargar', { finance: true, fin: 'error', covers: A(127) }),
  // Simulador
  ...simulador('RW-informes-simulador', 'supuestos y resultado', { phoneReplaces: ['RW-informes-simulador-420.dc.html'] }),
  ...simulador('RW-informes-simulador-error', 'número no válido', { bad: true }),
  ...simulador('RW-informes-simulador-sin-permiso', 'sin permiso', { coord: true, covers: A(130) }),
];
