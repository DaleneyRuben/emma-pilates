// «Detalle del plan» (apps/client-mobile/src/plans/plan-detail-screen.tsx, plan-detail-parts.tsx; start dates in
// packages/mobile-core/src/plans): the boards that existed (C09, C09g, C09r), redrawn, and inventory rows 3–11 (CP-C-3…11).
// Opened on top of «Elige tu plan»: back control with that name, no tab bar. The header names the plan; while it loads or fails it
// says «Detalle del plan». The price is the main card; «Pagar Bs …» is the one solid button, at the end of the page (rule 27).
// Audit row 26: «clases presenciales». Audit row 27: the renewal line says each date once, and the last day is 28 days after the end.
// The page is longer than the screen once a rule or a refusal shows: those boards are drawn scrolled past the price, as the old
// C09g was, so the notice and the button are both in view.
const K = require('./30-planes-0-piezas.cjs');
const { P, S, L, C, SOMBRA, RADIO, h, tx, any, tarea, bs, strike, alerta, pie, cargando, fallo, PLANES, TRI } = K;
const board = K.board('Detalle del plan');

const pantalla = (title, body, gap = 8) => tarea({ title, back: 'Elige tu plan', href: L.planes, gap, body });
// PlanHero: the price first, the list price struck beside it, the discount as a label and the validity under them.
const precio = (p, o = {}) => h('div', { style: `${P.HERO}padding:16px 20px;display:flex;flex-direction:column;gap:6px`, 'data-c': 'tarjeta-principal' },
  P.fig('side_w.png', { top: 6, w: 132, right: -10 }),
  o.offer !== false && p.list && h('div', 'position:relative;align-self:flex-start', P.pill(`${Math.round((1 - p.price / p.list) * 100)} % de descuento`, 'white')),
  h('div', 'display:flex;align-items:baseline;gap:10px;position:relative', tx('cifra-grande', bs(o.offer === false ? p.list || p.price : p.price)), o.offer !== false && p.list && strike(bs(p.list))),
  tx('compacto', `Válido por ${p.days} días`, 'position:relative'));
// PlanIncludes: icon and words, nothing to tap.
const incluye = (p) => [P.sec('Qué incluye'), P.card([['cal', `${p.classes} clases presenciales en cualquier sucursal`], ['undo', 'Cancela sin costo hasta 2 h 30 antes'], ['sun', `${p.days} días desde la fecha de inicio`], p.cap && ['clock', `Hasta ${p.cap} clases por semana`]].filter(Boolean)
  .map(([ic, t]) => h('div', 'display:flex;align-items:center;gap:10px;min-height:28px', any(ic, 18), tx('compacto', t, 'flex:1;min-width:0'))), 'padding:6px 14px', { 'data-c': 'que-incluye' })];
// StartDateStrip: weekday, day and month on each tile; the chosen one in rosa profundo. The strip scrolls sideways, so the next tile peeks.
const tile = (d) => h('a', { style: `flex:none;width:${d.n === undefined ? 120 : 50}px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-height:60px;padding:5px 4px;box-sizing:border-box;border-radius:${RADIO.celda}px;text-decoration:none;text-align:center;${d.on ? `background:${C.r600};color:${C.blanco};` : `background:${C.blanco};color:${C.r600};`}box-shadow:${SOMBRA.disco}`, href: '#', 'data-sel': d.on ? '1' : undefined },
  tx('pastilla', d.l), d.n !== undefined && [tx('titulo-lista', String(d.n)), tx('pastilla', d.m)]);
const inicio = (list, on, o = {}) => [P.sec('Fecha de inicio'), h('div', { style: `display:flex;gap:6px;overflow:hidden;padding:2px 0 4px;${o.end ? 'margin-left:-16px;justify-content:flex-end' : 'margin-right:-16px'}`, 'data-c': 'fecha-de-inicio', 'data-asoma': '1' }, list.map((d, i) => tile({ ...d, on: i === on })))];
const dia = (l, n, m) => ({ l, n, m });
const HOY = [dia('Hoy', 27, 'nov'), dia('sáb', 28, 'nov'), dia('dom', 29, 'nov'), dia('lun', 30, 'nov'), dia('mar', 1, 'dic'), dia('mié', 2, 'dic'), dia('jue', 3, 'dic'), dia('vie', 4, 'dic')];
// Presale: the window's last days and, past them, the opening day as a tile with its words and no number.
const PREVENTA = [...HOY.slice(2), dia('sáb', 5, 'dic'), dia('dom', 6, 'dic'), { l: 'Día de apertura' }];
// A renewal starts the day after the current plan ends (mié 24 feb) and may wait up to 28 days after that end.
const RENOVACION = [dia('jue', 25, 'feb'), dia('vie', 26, 'feb'), dia('sáb', 27, 'feb'), dia('dom', 28, 'feb'), dia('lun', 1, 'mar'), dia('mar', 2, 'mar'), dia('mié', 3, 'mar'), dia('jue', 4, 'mar')];
const regla = (text) => P.card(tx('cuerpo', text), 'padding:12px 14px', { 'data-c': 'regla' });
// PlanBreakdown: the list price, the discount and the total as the figure.
const fila = (k, v, total) => h('div', 'display:flex;justify-content:space-between;align-items:center;gap:12px;padding:7px 14px', tx(total ? 'titulo-fila' : 'cuerpo', k), tx(total ? 'cifra' : 'titulo-fila', v));
const desglose = (p, o = {}) => { const list = o.offer === false ? p.list || p.price : p.list || p.price; const price = o.offer === false ? list : p.price; const pct = Math.round((1 - price / list) * 100);
  return [P.sec('Desglose'), P.card([fila('Precio del plan', bs(list)), pct > 0 && fila(`Descuento ${pct} %`, `−${bs(list - price)}`), fila('Total', bs(price), true)].filter(Boolean)
    .map((r, i) => [i > 0 && h('div', `height:1px;background:${C.r100};margin:0 14px`), r]), '', { 'data-c': 'desglose' })]; };
const pagar = (p, o = {}) => pie({ note: 'Pagas por QR y subes tu comprobante', label: `Pagar ${bs(o.offer === false ? p.list || p.price : p.price)}`, href: L.pago });

const plan = (name, classes) => ({ ...PLANES.find((p) => p.name === name), classes });
const T36 = plan('Trimestral 36 clases', 36);
const OCHO = plan('8 clases', 8);
// detalle({ plan, offer, dates, on, end, after, error, scrolled }) — `after` goes under the start dates, `error` under the breakdown.
const detalle = (o = {}) => { const p = o.plan || T36;
  return pantalla(p.name, [!o.scrolled && precio(p, o), incluye(p), inicio(o.dates || HOY, o.on ?? 0, o), o.after, desglose(p, o), o.error && alerta(o.error), pagar(p, o)]); };

const RULE = 'Tienes una clase reservada con tu acceso actual. Elige un inicio después de esa clase.';
// A guest with her free class booked for sáb 28: the plan may start from dom 29, which the screen picks for her.
const invitada = (o = {}) => detalle({ plan: OCHO, scrolled: true, ...o });
const rechazo = (text) => detalle({ scrolled: true, error: text });
const LINE = 'Tu plan actual vence el mié 24 feb. El nuevo empieza el jue 25 feb; se puede elegir hasta el mié 24 mar.';

// --- Cargando y error: the header says «Detalle del plan» until the plan is known ---
const cargandoPlan = pantalla('Detalle del plan', cargando('Cargando plan', [S.boneHero(112), S.bone(120, 18, 8, 'margin-top:6px'), P.card(Array.from({ length: 4 }, () => h('div', 'display:flex;align-items:center;gap:10px;min-height:30px', S.bone(18, 18, 9), S.bone('70%', 12))), 'padding:6px 14px'),
  S.bone(140, 18, 8, 'margin-top:6px'), h('div', 'display:flex;gap:6px', Array.from({ length: 6 }, () => S.bone(50, 64, RADIO.celda))), S.bone(100, 18, 8, 'margin-top:6px'), S.bone('100%', 120, 20), S.bone('100%', 52, RADIO.boton)]), 10);
const errorPlan = pantalla('Detalle del plan', fallo('No pudimos cargar el plan.'), 10);

module.exports = [
  board('C09-detalle-del-plan.dc.html', 'C09 · Detalle del plan', detalle()),
  board('C09a-detalle-del-plan-cargando.dc.html', 'C09a · Detalle del plan · cargando', cargandoPlan, ['CP-C-3']),
  board('C09a2-detalle-del-plan-error.dc.html', 'C09a2 · Detalle del plan · error al cargar', errorPlan, ['CP-C-4']),
  board('C09s-detalle-del-plan-sin-descuento.dc.html', 'C09s · Detalle del plan · plan sin descuento', detalle({ plan: OCHO, offer: false }), ['CP-C-5']),
  board('C09p-detalle-del-plan-preventa.dc.html', 'C09p · Detalle del plan · preventa, con el día de apertura al final de las fechas', detalle({ dates: PREVENTA, on: PREVENTA.length - 1, end: true }), ['CP-C-6']),
  board('C09g-detalle-del-plan-clase-reservada.dc.html', 'C09g · Detalle del plan · inicio antes de una clase reservada', invitada({ on: 0, after: alerta(RULE) })),
  board('C09g2-detalle-del-plan-clase-reservada-inicio-valido.dc.html', 'C09g2 · Detalle del plan · clase de invitada reservada, inicio válido', invitada({ on: 2, after: regla(RULE) }), ['CP-C-7']),
  board('C09g3-detalle-del-plan-error-al-iniciar-el-pago.dc.html', 'C09g3 · Detalle del plan · no se pudo iniciar el pago', invitada({ on: 2, after: regla(RULE), error: 'No pudimos iniciar el pago. Inténtalo de nuevo.' })),
  board('C09r-detalle-del-plan-renovacion.dc.html', 'C09r · Detalle del plan · renovación', detalle({ scrolled: true, dates: RENOVACION, after: regla(LINE) })),
  board('C09e-detalle-del-plan-plan-actual-activo.dc.html', 'C09e · Detalle del plan · compra rechazada: el plan actual sigue activo', rechazo('Tu plan actual sigue activo. Podrás comprar uno nuevo cuando venza.'), ['CP-C-8']),
  board('C09e2-detalle-del-plan-no-disponible.dc.html', 'C09e2 · Detalle del plan · compra rechazada: el plan ya no se vende', rechazo('Este plan no está disponible para compra.'), ['CP-C-9']),
  board('C09e3-detalle-del-plan-fecha-no-disponible.dc.html', 'C09e3 · Detalle del plan · compra rechazada: fecha de inicio fuera de rango', rechazo('Esa fecha de inicio no está disponible.'), ['CP-C-10']),
  board('C09e4-detalle-del-plan-ya-hay-plan-siguiente.dc.html', 'C09e4 · Detalle del plan · compra rechazada: ya hay un plan siguiente', rechazo('Ya tienes un plan siguiente.'), ['CP-C-11']),
];
