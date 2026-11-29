// Shared pieces of «Congelar plan» (apps/client-mobile/src/subscription/freeze-plan-screen.tsx, freeze-window.ts,
// freeze-refusal-copy.ts; packages/mobile-core/src/ui/calendar.tsx, form-error-summary.tsx). It exports no boards: the
// 36-congelar-* modules compose their states from `congelar`.
// A task route over «Mi plan» (navigation.tsx, `taskRoutes`): back control «Mi plan», no tab bar. A form: the rules as an
// informative line, the month calendar in a white card (the chosen days in rosa profundo, the band between them in rosa 50, the
// days she cannot pick struck through), the summary, «Motivo», and «Enviar solicitud» as the one solid button at the end (rule 27).
// The page is longer than the screen once the summary, a reason or the form error shows: those boards are drawn scrolled to the
// end of the page, so «Motivo» and the button are in view (the header stays: it sits outside the scroll in the code).
// Sample: the plan of Mi plan, vie 27 nov to mié 24 feb; today vie 27 nov.
const K = require('./30-planes-0-piezas.cjs');
const { P, S, C, RADIO, h, tx, icon, any, tarea, alerta, cargando, fallo } = K;

const L = { miPlan: 'C12-mi-plan.dc.html', enRevision: 'C12c-mi-plan-congelamiento-en-revision.dc.html' };
const board = (section) => (file, title, html, covers) => ({ file, title, w: 390, h: 844, html, section, ...(covers ? { covers } : {}) });

const REGLAS = 'Elige el primer y el último día. Puedes congelar hasta 15 días, una vez por plan.';
const reglas = () => P.note('info', REGLAS);

// --- the calendar --------------------------------------------------------------------------------------------------------------
// mes({ title, first, days, today, off(d), start, end, prev, next }) — `first` is the column of day 1 (0 = lunes).
const MESES = { nov: { title: 'Noviembre 2026', first: 6, days: 30 }, dic: { title: 'Diciembre 2026', first: 1, days: 31 }, feb: { title: 'Febrero 2027', first: 0, days: 28 } };
const flecha = (dir, on) => h('a', { style: `width:44px;height:44px;border-radius:22px;display:inline-flex;align-items:center;justify-content:center;color:${on ? C.r600 : C.r500}`, href: '#', 'aria-label': dir === 'back' ? 'Mes anterior' : 'Mes siguiente', 'aria-disabled': on ? undefined : 'true' }, icon(dir === 'back' ? 'back' : 'chev', 20));
const dia = (n, o) => {
  const place = o.start === null ? null : o.end === null || o.start === o.end ? (n === o.start ? 'one' : null) : n === o.start ? 'start' : n === o.end ? 'end' : n > o.start && n < o.end ? 'in' : null;
  const filled = place === 'one' || place === 'start' || place === 'end'; const off = o.off(n);
  // The band between the two days is rosa 50 edged in rosa 200, so the day numbers on it keep their contrast (rule 7).
  const edge = `box-shadow:inset 0 1px ${C.r200},inset 0 -1px ${C.r200};`;
  const band = place === 'in' ? `background:${C.r50};${edge}` : place === 'start' ? `background:linear-gradient(90deg,transparent 50%,${C.r50} 50%);` : place === 'end' ? `background:linear-gradient(90deg,${C.r50} 50%,transparent 50%);` : '';
  return h('span', `display:flex;align-items:center;justify-content:center;height:42px;${band}`,
    h('a', { style: `width:44px;height:44px;margin:-1px 0;border-radius:22px;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;text-decoration:none;position:relative;${filled ? `background:${C.r600};color:${C.blanco};` : `color:${C.r600};`}${n === o.today && !filled ? `border:1.5px solid ${C.r600};` : ''}`, href: '#', 'data-sel': filled ? '1' : undefined, 'aria-label': `${n}${off ? ', no disponible' : ''}` },
      tx(filled ? 'titulo-fila' : 'cuerpo', String(n), off ? 'text-decoration:line-through' : '')));
};
// `weeks` keeps only the last weeks: the page scrolled, with the month's name and its first weeks above the screen.
const mes = (o) => { const m = MESES[o.month];
  const cells = [...Array.from({ length: m.first }, () => h('span', 'height:42px')), ...Array.from({ length: m.days }, (_, i) => dia(i + 1, o))];
  while (cells.length % 7) cells.push(h('span', 'height:42px'));
  return h('div', { style: 'display:flex;flex-direction:column;gap:0', 'data-c': 'calendario' },
    !o.weeks && h('div', 'display:flex;align-items:center;justify-content:space-between', flecha('back', o.prev), tx('titulo-bloque', m.title), flecha('chev', o.next)),
    !o.weeks && h('div', 'display:grid;grid-template-columns:repeat(7,minmax(0,1fr))', ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((l) => tx('pastilla', l, 'text-align:center;padding:0 0 4px'))),
    h('div', 'display:grid;grid-template-columns:repeat(7,minmax(0,1fr));row-gap:0', o.weeks ? cells.slice(-7 * o.weeks) : cells)); };
// The reason a day cannot be picked: an alert line inside the card, under the calendar.
const porque = (text) => h('div', { style: `display:flex;align-items:flex-start;gap:8px;padding:10px 12px;border-radius:${RADIO.celda}px;background:${C.r50};color:${C.destructivo}`, role: 'alert' }, icon('alert', 18, 'currentColor', 'margin-top:1px'), tx('compacto', text, 'flex:1;min-width:0'));
// calendario({ month, start, end, off, why, prompt, today, prev, next })
const calendario = (o) => P.card([mes({ today: null, start: null, end: null, prev: false, next: true, off: () => false, ...o }), o.why && porque(o.why), o.prompt && tx('cuerpo', o.prompt, 'padding:0 4px')],
  `padding:${o.weeks ? '0 10px 12px;border-top:0;border-radius:0 0 20px 20px' : '4px 10px 12px'};display:flex;flex-direction:column;gap:8px`, { 'data-c': 'tarjeta-calendario' });
// November: the days before today have passed; December: every day can be picked (the plan ends in February).
const NOV = { month: 'nov', today: 27, prev: false, off: (d) => d < 27 };
const DIC = { month: 'dic', prev: true };

// --- the summary, the reason, the form error ------------------------------------------------------------------------------
const kv = (k, v) => h('div', 'display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 14px', tx('cuerpo', k), tx('titulo-fila', v, 'text-align:right'));
const resumen = (o) => P.card([tx('titulo-bloque', o.range), h('div', `border-radius:${RADIO.celda}px;background:${C.r50};overflow:hidden`, kv('Días congelados', o.days), h('div', `height:1px;background:${C.r100}`), kv('Tu plan vencerá el', o.end)),
  tx('secundario', o.was || 'antes, el mié 24 feb', 'text-align:right')], 'padding:14px 16px;display:flex;flex-direction:column;gap:8px', { 'data-c': 'resumen' });
const SEMANA = { range: 'Del lun 7 al dom 13 dic', days: '7 días', end: 'mié 3 mar' };
// FormErrorSummary: how many are missing, then their names (FormB).
const faltan = (fields) => h('div', { style: `padding:12px 14px;border-radius:${RADIO.celda}px;background:${C.blanco};border:2px solid ${C.destructivo};display:flex;flex-direction:column;gap:2px`, role: 'alert', 'data-c': 'resumen-de-errores' },
  h('span', `display:flex;align-items:center;gap:8px;color:${C.destructivo}`, icon('alert', 18), tx('titulo-fila', fields.length === 1 ? 'Falta 1 dato para guardar' : `Faltan ${fields.length} datos para guardar`)), tx('cuerpo', fields.join(' · '), 'padding-left:26px'));

// --- «Motivo» and the line about bookings -------------------------------------------------------------------------------------
const MOTIVO = 'Viajo esa semana por trabajo.';
const motivo = (o = {}) => P.card([S.field({ label: 'Motivo', value: o.value, placeholder: o.value ? undefined : 'Cuéntale a la administración por qué', error: o.missing && 'Falta este dato' }),
  h('div', 'display:flex;align-items:flex-start;gap:8px', icon('alert', 18, 'currentColor', 'margin-top:1px'), tx('secundario', 'Si tienes reservas esos días, se cancelan al aprobarse y las clases vuelven a tu plan.', 'flex:1;min-width:0'))],
'padding:12px 14px;display:flex;flex-direction:column;gap:10px', { 'data-c': 'motivo' });
// The button: off while the calendar is closed (a blocked plan), with the busy wheel while it sends.
const enviar = (o = {}) => P.btn('Enviar solicitud', { kind: o.off ? 'off' : 'solid', busy: o.busy, href: o.off ? undefined : L.enRevision, style: 'margin-top:2px' });

// --- the screen ---------------------------------------------------------------------------------------------------------------------
const pantalla = (body, gap = 8) => tarea({ title: 'Congelar plan', back: 'Mi plan', href: L.miPlan, gap, body });
// congelar({ missing, cal, summary, value, motivoMissing, message, blocked }) — in the code's order.
// `scrolled` draws the page scrolled to its end: the rules line above the screen, the calendar whole or (with `cal.weeks`) its last
// weeks, its top edge flat where it slides under the header.
const congelar = (o = {}) => pantalla([o.missing && faltan(o.missing), !o.scrolled && reglas(), o.blocked ? alerta(o.blocked) : calendario(o.cal || DIC),
  o.summary && resumen(o.summary), motivo({ value: o.value, missing: o.motivoMissing }), o.message && alerta(o.message), enviar({ off: !!o.blocked, busy: o.busy })], o.gap);

module.exports = [];
Object.assign(module.exports, { K, L, board, REGLAS, reglas, MESES, mes, porque, calendario, NOV, DIC, resumen, SEMANA, faltan, MOTIVO, motivo, enviar, pantalla, congelar, P, S, C, RADIO, h, tx, icon, any, alerta, cargando, fallo });
