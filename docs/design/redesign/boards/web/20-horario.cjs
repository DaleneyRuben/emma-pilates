// Batch 12 · Horario (apps/admin-web/src/schedule/, oversight/evaluations/): the week of classes with a class open beside it,
// booking a client, cancelled classes, the class's edit and weekly-series tabs, a new class, the notices after each change, and
// the nutrition appointments. On the phone the week is the day strip and the day's list (schedule/day-list.tsx), and the class
// opens as its own screen.
const W = require('./00-piezas.cjs');
const { MARCA, P, S, C, SOMBRA, h, tx, icon, page, act, acts, linkBtn, h2, views, panel, dialog, drawer, toast, search } = W;

const SECTION = 'Horario';
const A = (...n) => n.map((x) => `W-A-${x}`);
const G = (...n) => n.map((x) => `W-G-${x}`);
const WEEK = [['Lun', 23], ['Mar', 24], ['Mié', 25], ['Jue', 26], ['Vie', 27], ['Sáb', 28], ['Dom', 29]];
// [day, hour, type, instructor, state, flags]; state is free places, «Llena», or a cancellation («cancelada · mínimo»…).
// flags: 'eq' = more places than working equipment (a dot on the block, owner's equipment flag); 'wait' = waiting list.
const CLS = [
  [0, 7, 'Mat', 'Lorena Choque', '3 lugares'], [0, 10, 'Reformer', 'Daniela Ortiz', '1 lugar'], [0, 18, 'Reformer', 'Daniela Ortiz', 'Llena'], [0, 19, 'Mat', 'Lorena Choque', '4 lugares'],
  [1, 7, 'Mat', 'Lorena Choque', 'cancelada · mínimo'], [1, 9, 'Reformer', 'Daniela Ortiz', '2 lugares', 'eq'], [1, 18, 'Reformer', 'Daniela Ortiz', 'Llena'], [1, 19, 'Mat', 'Lorena Choque', '6 lugares'],
  [2, 7, 'Mat', 'Lorena Choque', '5 lugares'], [2, 10, 'Reformer', 'Daniela Ortiz', '3 lugares'], [2, 18, 'Reformer', 'Daniela Ortiz', '1 lugar'], [2, 19, 'Mat', 'Lorena Choque', '2 lugares'],
  [3, 7, 'Mat', 'Lorena Choque', 'cancelada · estudio'], [3, 9, 'Reformer', 'Daniela Ortiz', '4 lugares', 'eq'], [3, 18, 'Reformer', 'Daniela Ortiz', 'Llena'], [3, 19, 'Mat', 'Lorena Choque', '7 lugares'],
  [4, 7, 'Mat', 'Lorena Choque', 'Llena'], [4, 10, 'Reformer', 'Daniela Ortiz', '2 lugares'], [4, 18, 'Reformer', 'Daniela Ortiz', 'Llena', 'wait'], [4, 19, 'Mat', 'Lorena Choque', '8 lugares'],
  [5, 7, 'Mat', 'Lorena Choque', 'serie en pausa'], [5, 9, 'Reformer', 'Daniela Ortiz', '5 lugares'], [5, 10, 'Mat', 'Lorena Choque', '9 lugares'], [5, 18, 'Reformer', 'Daniela Ortiz', '8 lugares', 'eq'],
];
const pad = (n) => String(n).padStart(2, '0');
const isCancel = (st) => /^(cancelada|serie en pausa)/.test(st);
const count = (d) => CLS.filter((c) => c[0] === d && !isCancel(c[4])).length;
const HH = 90; const FOLD = 44;
// The week grid (laptop). sel = [day, hour] of the open class; open = the folded hours shown; none = an empty week.
const grid = (o = {}) => {
  const slots = o.open ? [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20] : [7, 8, 9, 10, 'fold', 18, 19, 20];
  const top = (hr) => { let y = 0; for (const s of slots) { if (s === hr) return y; y += s === 'fold' ? FOLD : HH; } return y; };
  const total = slots.reduce((a, s) => a + (s === 'fold' ? FOLD : HH), 0);
  const libres = (c) => (o.pill && o.sel && c[0] === o.sel[0] && c[1] === o.sel[1] && /lugar/.test(c[4]) ? [...c.slice(0, 4), o.pill, ...c.slice(5)] : c);
  const list = o.none ? [] : o.noCancel ? CLS.filter((c) => !isCancel(c[4])) : CLS.map(libres);
  const block = ([d, hr, type, who, st, flag]) => {
    const on = o.sel && d === o.sel[0] && hr === o.sel[1];
    if (isCancel(st)) {
      return h('a', { style: `position:absolute;left:3px;right:3px;top:${top(hr) + 3}px;height:${HH - 6}px;padding:4px 8px;box-sizing:border-box;border-radius:12px;border:1.5px dashed ${C.r400};display:flex;flex-direction:column;justify-content:center;gap:2px;text-decoration:none;${on ? `background:${C.r600};color:${C.blanco};border-color:${C.r600};` : `background:${C.r50};color:${C.r600};`}`, href: 'RW-horario-cancelada.dc.html', 'aria-label': `${pad(hr)}:00 ${type}, ${st}` },
        (MARCA ? [`${pad(hr)}:00`, type] : [`${pad(hr)}:00 · ${type}`]).map((l) => tx('secundario', l, 'text-decoration:line-through')), (MARCA ? st.split(' · ') : [st]).map((l) => tx('pastilla', l)));
    }
    return h('a', { style: `position:absolute;left:3px;right:3px;top:${top(hr) + 3}px;height:${HH - 6}px;padding:6px 8px;box-sizing:border-box;border-radius:12px;text-decoration:none;display:flex;flex-direction:column;justify-content:center;gap:2px;overflow:hidden;${on ? `background:${C.r600};color:${C.blanco};box-shadow:${SOMBRA.principal};` : `background:${C.blanco};color:${C.r600};border:1px solid ${MARCA ? C.r400 : C.r200};box-shadow:${SOMBRA.disco};`}`, href: 'RW-horario-clase-llena.dc.html', 'data-sel': on ? '1' : undefined, 'aria-label': `${pad(hr)}:00 ${type} con ${who}, ${st}${flag === 'eq' ? ', más lugares que equipos' : ''}` },
      flag === 'eq' && h('span', { style: `position:absolute;top:7px;right:7px;width:9px;height:9px;border-radius:5px;background:${on ? C.blanco : C.destructivo}`, 'aria-hidden': 'true' }),
      tx(MARCA ? 'boton-chico' : 'compacto-600', `${pad(hr)}:00`), tx('secundario', type),
      MARCA && (st === 'Llena' || st === '1 lugar') ? h('span', `align-self:flex-start;padding:${on ? '2px 0' : '2px 6px'};border-radius:6px;white-space:nowrap;${on ? '' : st === 'Llena' ? `border:1px solid ${C.r400};background:${C.blanco}` : `border:1px solid ${C.r600};background:${C.r600};color:${C.blanco}`}`, tx('pastilla', flag === 'wait' ? 'Llena · 2' : st))
        : st === 'Llena' ? h('span', `align-self:flex-start;padding:1px 6px;border-radius:6px;white-space:nowrap;${on ? `background:${C.blanco};color:${C.r600}` : `background:${C.r600};color:${C.blanco}`}`, tx('pastilla', flag === 'wait' ? 'Llena · 2' : 'Llena')) : tx('pastilla', st));
  };
  return P.card([
    h('div', `display:grid;grid-template-columns:52px repeat(7,minmax(0,1fr));border-bottom:1px solid ${C.r100}`, h('span'), WEEK.map(([l, d], i) => h('div', 'display:flex;flex-direction:column;align-items:center;gap:2px;padding:10px 0',
      tx('pastilla', l.toUpperCase()), i === 4 && !o.none ? h('span', `min-width:34px;height:34px;border-radius:17px;background:${C.r600};color:${C.blanco};display:inline-flex;align-items:center;justify-content:center`, tx('titulo-lista', String(o.none ? d + 7 : d))) : h('span', 'height:34px;display:inline-flex;align-items:center', tx('titulo-lista', String(o.none ? i + 1 : d))),
      tx('pastilla', o.none ? 'Sin clases' : i === 4 ? 'Hoy' : count(i) ? `${count(i)} ${count(i) === 1 ? 'clase' : 'clases'}` : 'Sin clases')))),
    h('div', `display:grid;grid-template-columns:52px repeat(7,minmax(0,1fr));position:relative;height:${total}px`,
      h('div', 'position:relative', slots.map((s) => s !== 'fold' && h('span', `position:absolute;right:8px;top:${top(s) + 4}px`, tx('secundario', `${pad(s)}:00`)))),
      WEEK.map((_, d) => h('div', `position:relative;border-left:1px solid ${C.suave};${d === 6 ? `background:${MARCA ? 'rgba(239,225,221,.35)' : 'rgba(249,231,223,.35)'}` : ''}`,
        slots.map((s, i) => i > 0 && h('span', `position:absolute;left:0;right:0;top:${top(s)}px;height:1px;background:${C.suave}`)), list.filter((c) => c[0] === d).map(block))),
      !o.open && h('a', { style: `position:absolute;left:52px;right:0;top:${top('fold')}px;height:${FOLD}px;display:flex;align-items:center;justify-content:center;gap:8px;background:${C.r50};border-top:1px dashed ${MARCA ? C.r400 : C.r300};border-bottom:1px dashed ${MARCA ? C.r400 : C.r300};color:${C.r600};text-decoration:none`, href: 'RW-horario-desplegado.dc.html', 'aria-expanded': 'false', 'data-c': 'horas-plegadas' },
        icon('down', 16), tx('compacto-600', 'Ver de 11:00 a 18:00'), tx('secundario', '· sin clases esta semana')),
      o.open && h('a', { style: `position:absolute;right:8px;top:${top(11) + 8}px;display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 12px;border-radius:999px;background:${C.blanco};${MARCA ? `border:1px solid ${C.r400}` : `box-shadow:${SOMBRA.disco}`};color:${C.r600};text-decoration:none`, href: 'RW-horario.dc.html', 'aria-expanded': 'true' }, icon('down', 14, 'currentColor', 'transform:rotate(180deg)'), tx('pastilla', 'Plegar las horas sin clases')),
      o.none && h('div', `position:absolute;left:52px;right:0;top:${top(8) + 6}px;display:flex;justify-content:center`, P.card(tx('compacto-600', 'No hay clases programadas esta semana.'), 'padding:14px 18px'))),
  ], 'overflow:hidden;padding:0 10px 10px');
};
const disc = (ic, label) => h('a', { style: `width:44px;height:44px;border-radius:22px;background:${C.blanco};${MARCA ? `border:1px solid ${C.r400};box-sizing:border-box` : `box-shadow:${SOMBRA.disco}`};display:inline-flex;align-items:center;justify-content:center;color:${C.r600}`, href: '#', 'aria-label': label }, icon(ic, 18));
const weekLabel = (o = {}) => (o.none ? '1 – 7 de marzo de 2027' : '23 – 29 de noviembre de 2026');
const weekBar = (o = {}) => (ctx) => (ctx.wide
  ? h('div', 'display:flex;align-items:center;gap:12px;flex-wrap:wrap', !MARCA && h('div', 'width:260px', P.seg(['Clases', 'Nutrición'], o.nutri ? 1 : 0, ['RW-horario.dc.html', 'RW-horario-nutricion.dc.html'])), !MARCA && h('span', 'flex:1'), P.smallBtn('Hoy'), disc('back', 'Semana anterior'), disc('chev', 'Semana siguiente'), tx('titulo-lista', weekLabel(o)))
  : [P.seg(['Clases', 'Nutrición'], o.nutri ? 1 : 0, ['RW-horario-cel.dc.html', 'RW-horario-nutricion-cel.dc.html']), h('div', 'display:flex;align-items:center;gap:8px', disc('back', 'Semana anterior'), tx('titulo-lista', o.none ? '1 – 7 mar' : '23 – 29 nov', 'flex:1;text-align:center'), disc('chev', 'Semana siguiente')),
    !o.nutri && P.days(WEEK.map(([l, n], i) => ({ l, n: o.none ? n - 22 + 0 : n, c: o.none ? '—' : count(i) || '—', on: i === (o.day ?? 4) })), 5)]);
const equipNote = P.note('alert', '<b style="font-weight:600">3 clases con más lugares que equipos.</b> Baja su capacidad o revisa Equipos.', { action: 'Revisar' });
// The day's classes as rows (phone), cancelled ones as a thin line with hour and type.
const dayRows = (d) => P.rows(CLS.filter((c) => c[0] === d).map(([, hr, type, who, st, flag]) => (isCancel(st)
  ? h('div', `display:flex;align-items:center;gap:10px;padding:10px ${MARCA ? '0' : '12px'};min-height:44px;color:${C.r600}`, MARCA ? h('span', 'display:inline-flex;margin-left:-4px', icon('x', 16)) : icon('x', 16), tx('compacto', `${pad(hr)}:00 · ${type} Pilates · ${st}`))
  : P.row({ type, top: `${pad(hr)}:00`, title: `${type} Pilates`, sub: who, pill: st === 'Llena' ? [flag === 'wait' ? 'Llena · 2 en espera' : 'Llena', MARCA ? 'outline' : 'solid'] : [st, MARCA && st === '1 lugar' ? 'solid' : 'outline'], href: 'RW-horario-clase-llena-cel.dc.html', after: flag === 'eq' && h('span', { style: `width:9px;height:9px;border-radius:5px;background:${C.destructivo}`, role: 'img', 'aria-label': 'Más lugares que equipos' }) }))));
const dayTitle = (d) => P.sec(`${['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'][d]} ${WEEK[d][1]}${d === 4 ? ' · Hoy' : ''}`, `${count(d)} ${count(d) === 1 ? 'clase' : 'clases'}`);
const head = (o = {}) => ({ title: 'Horario', sub: o.none ? 'Sucursal Achumani · sala única · 0 clases esta semana' : 'Sucursal Achumani · sala única · 21 clases esta semana · 3 canceladas', actions: [act('Nueva clase', { icon: 'plus', kind: o.form ? 'outline' : 'solid', href: 'RW-horario-nueva.dc.html' })] });

// --- the class panel ---------------------------------------------------------------------------------------------------------------
const K = {
  full: { ey: 'Vie 27 nov · 18:00 – 19:00', type: 'Reformer Pilates', who: 'Daniela Ortiz', line: 'Daniela Ortiz · 8 de 8 reservas · 2 en lista de espera', pill: ['Llena', MARCA ? 'outline' : 'solid'], n: 8, sel: [4, 18] },
  free: { ey: 'Sáb 28 nov · 18:00 – 19:00', type: 'Reformer Pilates', who: 'Daniela Ortiz', line: 'Daniela Ortiz · 0 de 8 reservas', pill: ['8 lugares'], n: 0, sel: [5, 18], eq: true },
  // Carla has just been booked, and a class with four bookings.
  una: { ey: 'Sáb 28 nov · 18:00 – 19:00', type: 'Reformer Pilates', who: 'Daniela Ortiz', line: 'Daniela Ortiz · 1 de 8 reservas', pill: ['7 lugares'], n: 1, sel: [5, 18], eq: true },
  cuatro: { ey: 'Sáb 28 nov · 18:00 – 19:00', type: 'Reformer Pilates', who: 'Daniela Ortiz', line: 'Daniela Ortiz · 4 de 8 reservas', pill: ['4 lugares'], n: 4, sel: [5, 18], eq: true },
  past: { ey: 'Lun 23 nov · 10:00 – 11:00', type: 'Reformer Pilates', who: 'Daniela Ortiz', line: 'Daniela Ortiz · 7 de 8 reservas', pill: ['Pasada'], n: 7, sel: [0, 10] },
};
const BOOKED = [['CM', 'Carla Mendoza', '12.ª clase · Fundadora'], ['EP', 'Elena Paredes', 'Primera clase'], ['IA', 'Isabel Arce', '9.ª clase · Fundadora'], ['LF', 'Lucía Fernández', '21.ª clase · Fundadora'], ['MQ', 'Mariana Quiroga', '7.ª clase · Fundadora'], ['SG', 'Sofía Guzmán', '15.ª clase · Fundadora'], ['VA', 'Valentina Arce', '4.ª clase'], ['VQ', 'Valeria Quiroga', '11.ª clase · Fundadora']];
const WAIT = [['NR', 'Natalia Ríos'], ['GA', 'Gabriela Antezana']];
const quitar = (nm) => h('a', { style: `display:inline-flex;align-items:center;min-height:44px;padding:0 6px;color:${C.destructivo}`, href: 'RW-horario-quitar.dc.html', 'aria-label': `Quitar a ${nm}` }, tx('enlace-secundario', 'Quitar'));
const roster = (o = {}) => {
  const k = o.k || K.full;
  if (o.error) return [P.card(S.error({ icon: 'alert', text: 'No pudimos cargar quiénes reservaron.', retry: 'Reintentar' }), 'padding:8px 16px')];
  if (!k.n) return [h2('Reservaron (0)'), P.note('info', 'Nadie reservó todavía.'), acts(act('Reservar a una clienta', { kind: 'outline', icon: 'plus', href: 'RW-horario-reservar.dc.html' }))];
  if (o.past) return [P.note('clock', 'Clase pasada: solo lectura.'), h2(`Reservaron (${k.n})`), P.rows(BOOKED.slice(0, k.n).map(([i, nm, s], j) => ({ initials: i, title: nm, sub: s, pill: j === 3 ? [MARCA ? 'Faltó' : 'No vino', 'danger'] : ['Asistió'] })))];
  return [h2(`Reservaron (${k.n})`), P.rows(BOOKED.slice(0, k.n).map(([i, nm, s]) => ({ initials: i, title: nm, sub: s, after: W.alFinal(quitar(nm), 6) }))),
    k === K.full && [h2('Lista de espera (2)'), P.rows(WAIT.map(([i, nm], j) => ({ title: nm, sub: 'Entra sola si se libera un lugar', after: h('span', `order:-1;width:40px;height:40px;border-radius:20px;background:${C.r100};display:inline-flex;align-items:center;justify-content:center`, tx(MARCA ? 'boton-chico' : 'titulo-lista', String(j + 1))), initials: null })))],
    o.extra, acts(act(k === K.full ? 'Agregar a la lista de espera' : 'Reservar a una clienta', { kind: 'outline', icon: 'plus', href: 'RW-horario-reservar.dc.html' }))];
};
const field = S.field;
const editForm = (o = {}) => [P.note('info', 'Cambia solo esta clase. Para cambiar la serie, usa Serie semanal.'),
  S.facts([['Tipo de clase', 'Reformer Pilates']]),
  field({ label: 'Instructora', value: o.noWho ? '' : 'Daniela Ortiz', placeholder: 'Elige una instructora', right: 'down', error: o.noWho ? 'Elige una instructora.' : o.inactive && 'Esta instructora ya no puede dar clases en esta sucursal.', hint: 'Si cambias de instructora, le avisamos a la nueva.' }),
  h('div', 'display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px', field({ label: 'Fecha', value: o.past ? '20/11/2026' : o.vie ? '27/11/2026' : '28/11/2026', icon: 'cal', error: o.past && 'Elige una fecha desde hoy.' }), field({ label: 'Hora', value: o.noHour ? '' : '18:00', placeholder: 'hh:mm', icon: 'clock', error: o.clash ? 'Se cruza con otra clase de esta sucursal o con otra clase de la instructora.' : o.noHour && 'Elige la hora.' })),
  tx('secundario', 'Si cambias el día o la hora, avisamos a las clientas con reserva.'),
  h('div', 'display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px', field({ label: 'Duración', value: o.dur ? '300 min' : '60 min', error: o.dur && 'Entre 5 y 240 minutos.' }), field({ label: 'Capacidad', value: o.cap ? String(o.cap) : '8', error: o.cap === 0 ? 'Entre 1 y 100 lugares.' : o.cap && 'No puedes bajar de 4: ya hay 4 reservas confirmadas.', hint: o.cap === undefined ? 'Ajústala si hay equipo fuera de servicio.' : null })),
  o.fail && P.note('alert', o.fail, { danger: true }), acts(act('Guardar', { busy: o.busy })),
  P.note('info', 'Si no llega a 2 reservas, el sistema la cancela sola 3 h antes de empezar.'), o.cancelFail && P.note('alert', o.cancelFail, { danger: true }), acts(act('Cancelar esta clase', { kind: 'danger', href: 'RW-horario-cancelar.dc.html' }))];
const seriesForm = (o = {}) => [P.note('info', 'Los cambios valen para esta clase y las siguientes de la serie.'), o.gone ? P.note('alert', 'Esta serie semanal ya no está vigente. Cambia solo esta clase en Editar.') : [
  h2('Serie semanal de Reformer Pilates'), tx('secundario', 'Las clases que ya tienen reservas o lista de espera se mantienen sin cambios.'),
  field({ label: 'Instructora', value: o.v2 ? '' : 'Daniela Ortiz', placeholder: 'Elige una instructora', right: 'down', error: o.v2 && 'Elige una instructora.' }),
  h('div', 'display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px', field({ label: 'Día de la semana', value: o.v1 ? '' : 'Sábado', placeholder: 'Elige', right: 'down', error: o.v1 && 'Elige un día.' }), field({ label: 'Hora', value: o.v2 ? '' : '18:00', placeholder: 'hh:mm', error: o.v2 && 'Elige la hora.' }), field({ label: 'Duración', value: o.v2 ? '3 min' : '60 min', error: o.v2 && 'Entre 5 y 240 minutos.' })),
  field({ label: 'Capacidad', value: o.v2 ? '0' : '8', error: o.v2 && 'Entre 1 y 100 lugares.' }),
  field({ label: 'Vigente desde', value: o.v1 ? '' : '28/11/2026', placeholder: 'dd/mm/aaaa', icon: 'cal', error: o.v1 && 'Elige desde qué fecha rige.', hint: o.v1 ? null : 'Fecha en hora de Bolivia. Las clases anteriores no cambian.' }),
  field({ label: 'Vigente hasta (opcional)', value: o.v1 ? '20/11/2026' : o.v2 ? '31/02/2027' : '', placeholder: 'Sin fecha de fin', icon: 'cal', error: o.v1 ? 'Elige una fecha desde «Vigente desde» en adelante.' : o.v2 && 'Elige una fecha válida.', hint: o.v1 || o.v2 ? null : 'Sin fecha de fin, la serie sigue cada semana hasta que la pauses o la termines.' }),
  o.fail && P.note('alert', o.fail, { danger: true }), acts(act('Guardar')),
  h2(o.paused ? 'Serie semanal · cada sábado 18:00 · en pausa' : 'Serie semanal · cada sábado 18:00'),
  acts(act(o.paused ? 'Reanudar la serie' : 'Pausar la serie', { kind: 'outline', href: 'RW-horario-pausar.dc.html' }), act('Terminar la serie', { kind: 'danger', href: 'RW-horario-terminar.dc.html' }))]];
const panelHead = (k, o = {}) => [h('div', 'display:flex;flex-direction:column;gap:4px', h('div', 'display:flex;align-items:center;gap:10px', tx('etiqueta', k.ey, 'flex:1'), h('a', { style: `width:${MARCA ? 44 : 40}px;height:${MARCA ? 44 : 40}px;border-radius:22px;display:inline-flex;align-items:center;justify-content:center;color:${MARCA ? 'rgba(74,74,74,.7)' : C.r600}`, href: 'RW-horario.dc.html', 'aria-label': 'Cerrar' }, icon('x', MARCA ? 22 : 18))),
  h('div', 'display:flex;align-items:center;gap:10px;justify-content:space-between', tx('titulo-bloque', k.type), P.pill(...k.pill)), h('div', 'display:flex;align-items:center;gap:6px', icon('user', 16), tx('compacto', k.line))),
  o.paused && P.note('clock', '<b style="font-weight:600">Serie en pausa.</b> En pausa del 27 nov al 10 dic.'),
  k.eq && P.note('alert', 'Faltan equipos: 7 equipos Reformer funcionando para 8 lugares. Baja su capacidad o revisa Equipos.', { danger: true }),
  !o.noTabs && P.seg([`Reservas · ${k.n}`, 'Editar', 'Serie semanal'], o.tab || 0)];
// One class board: the week with the class open beside it (laptop); the class on its own screen (phone).
const clase = (id, title, o) => {
  const k = o.k || K.full;
  return page({ id, title: `Horario · ${title}`, section: SECTION, lot: 12, group: 'Horario', page: 'Clases', sideW: 420, covers: o.covers, phoneCovers: o.covers, replaces: o.replaces, phoneReplaces: o.phoneReplaces, fixed: !!o.over,
    head: head({ form: o.form }), top: [weekBar(), equipNote], main: [grid({ sel: k.sel, pill: k.pill[0] })], side: [panel([panelHead(k, o), o.body])],
    phoneHead: { title: k.type, sub: `${k.ey} · ${k.line}`, back: 'Horario', backHref: 'RW-horario-cel.dc.html' }, tab: false, phoneTop: [],
    phoneMain: [h('div', 'align-self:flex-start', P.pill(...k.pill)), panelHead(k, o).slice(1), o.body], over: o.over });
};
const week = (id, title, o = {}) => page({ id, title: `Horario · ${title}`, section: SECTION, lot: 12, group: 'Horario', page: 'Clases', covers: o.covers, phoneCovers: o.phoneCovers || o.covers, replaces: o.replaces, phoneReplaces: o.phoneReplaces, fixed: !!o.over,
  head: head(o), top: [weekBar(o), !o.none && !o.plain && equipNote, o.note], main: o.main || [grid(o)], phoneMain: o.phoneMain || [dayTitle(o.day ?? 4), dayRows(o.day ?? 4)], over: o.over });

// --- booking a client --------------------------------------------------------------------------------------------------------------
const bookHead = [h('div', 'display:flex;flex-direction:column;gap:2px', MARCA ? h('div', 'display:flex;align-items:center;gap:10px', tx('titulo-bloque', 'Reservar a una clienta', 'flex:1'), h('a', { style: `width:44px;height:44px;display:inline-flex;align-items:center;justify-content:center;color:${W.GRIS_X}`, href: 'RW-horario-clase.dc.html', 'aria-label': 'Cerrar' }, icon('x', 22))) : tx('titulo-bloque', 'Reservar a una clienta'), tx('secundario', 'Reformer Pilates · sáb 28 nov · 18:00')), !MARCA && linkBtn('Volver a la clase', { href: 'RW-horario-clase.dc.html' })];
const RESULTS = [P.row({ initials: 'CM', title: 'Carla Mendoza', sub: 'Trimestral 24 clases', after: P.smallBtn('Elegir', null, 'RW-horario-reservar-confirmar.dc.html'), pad: 8 }), P.row({ initials: 'CS', title: 'Carolina Suárez', sub: 'carolina.suarez@gmail.com', pill: ['Sin plan activo'], pad: 8 })];
const bookNote = P.note('info', 'La reserva usa una clase de su plan y le llega el aviso como si reservara ella.');
const book = (o = {}) => [bookHead, search('Buscar por nombre, correo o teléfono', { value: o.q ?? 'Car' }),
  o.state === 'busy' ? h('div', { style: 'display:flex;flex-direction:column;gap:6px', role: 'status' }, tx('compacto-600', 'Buscando…'), S.boneRow(), S.boneRow())
    : o.state === 'none' ? P.note('info', 'No encontramos clientas con esa búsqueda.')
      : o.state === 'error' ? P.note('alert', 'No pudimos buscar. Inténtalo de nuevo.', { danger: true })
        : MARCA ? P.rows(RESULTS) : P.card(RESULTS, 'padding:4px 4px'), bookNote];
const confirmBook = (o = {}) => [bookHead, (ctx) => P.card(W.R([h('div', 'display:flex;align-items:center;gap:10px', P.avatar('CM'), h('div', 'flex:1;display:flex;flex-direction:column', tx('titulo-fila', 'Carla Mendoza'), tx('secundario', o.error ? 'Trimestral 24 clases' : 'Trimestral 24 clases · le quedan 18 de 24'))),
  tx('cuerpo', o.wait ? '¿Agregar a Carla Mendoza a la lista de espera?' : '¿Reservar a Carla Mendoza en esta clase?'),
  o.wait && P.note('info', 'La clase está llena: la clienta entra a la lista de espera en el puesto 3.'),
  o.error && P.note(MARCA ? 'info' : 'alert', o.error, { danger: !MARCA }),
  o.error ? acts(act('Elegir otra clase', { kind: MARCA ? 'outline' : 'solid' })) : acts(act(o.wait ? 'Agregar a la lista' : 'Confirmar la reserva'), ctx.wide ? linkBtn('Elegir otra') : W.pie(linkBtn('Elegir otra')))], ctx), 'display:flex;flex-direction:column;gap:12px;padding:16px'),
  o.wait ? P.note('info', 'Si se libera un lugar, entra sola y le llega el aviso.') : !o.error && bookNote];
const booking = (id, title, body, covers, k = K.free) => page({ id, title: `Horario · reservar a una clienta · ${title}`, section: SECTION, lot: 12, group: 'Horario', page: 'Clases', sideW: 420, covers, phoneCovers: covers,
  head: head({ form: true }), top: [weekBar(), equipNote], main: [grid({ sel: k.sel })], side: [panel(body)],
  phoneHead: { title: 'Reservar a una clienta', sub: 'Reformer Pilates · sáb 28 nov · 18:00', back: 'Reformer Pilates', backHref: 'RW-horario-clase-cel.dc.html' }, tab: false, phoneTop: [], phoneMain: body.slice(1) });

// --- cancelled class (read only) ---------------------------------------------------------------------------------------------------
const cancelled = (o) => [h('div', 'display:flex;flex-direction:column;gap:4px', !(MARCA && o.cel) && tx('etiqueta', 'Clase cancelada'), tx('titulo-bloque', o.what)), h('div', 'align-self:flex-start', P.pill(o.pill, 'danger')),
  P.note('info', o.text), S.facts([['Instructora', o.who || 'Lorena Choque'], ...(o.places ? [['Lugares', o.places]] : [])])];
const cancelledBoard = (id, title, o, covers) => page({ id, title: `Horario · clase cancelada · ${title}`, section: SECTION, lot: 12, group: 'Horario', page: 'Clases', sideW: 420, covers, phoneCovers: covers,
  head: head(), top: [weekBar(), equipNote], main: [grid({ sel: o.sel })], side: [panel(cancelled(o))],
  phoneHead: { title: 'Clase cancelada', back: 'Horario', backHref: 'RW-horario-cel.dc.html' }, tab: false, phoneTop: [], phoneMain: cancelled({ ...o, cel: true }) });

// --- a new class (side panel on the laptop, its own screen on the phone) -----------------------------------------------------------
const ROWS = (o = {}) => P.card([[['Sábado', '18:00', '60 min'], ['Lunes', '18:00', '60 min'], ...(o.dup ? [['Sábado', '18:30', '60 min']] : [])].map(([d, t, m], i) => h('div', `display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) minmax(0,1fr) 44px;gap:8px;align-items:start;padding:8px 10px;${i ? `border-top:1px solid ${C.r100}` : ''}`,
  field({ value: d, right: 'down' }), field({ value: t, error: o.dup && i === 2 ? 'Se cruza con Sábado 18:00.' : null }), field({ value: m }), h('a', { style: `width:44px;height:52px;display:inline-flex;align-items:center;justify-content:center;color:${C.destructivo}`, href: '#', 'aria-label': `Quitar ${d}` }, icon('trash', 18)))),
  h('div', 'padding:4px 10px 10px', P.smallBtn('Agregar día', 'plus'))], 'padding:0');
const newForm = (o = {}) => [o.summary && P.note('alert', o.summary, { danger: true }),
  P.seg(['Una sola vez', 'Cada semana'], o.weekly ? 1 : 0),
  o.weekly && tx('secundario', 'Genera las clases de los próximos 30 días y las sigue creando cada semana.'),
  field({ label: 'Tipo de clase', value: o.empty ? '' : 'Reformer Pilates', placeholder: 'Elige un tipo de clase', right: 'down', error: o.empty ? 'Elige un tipo de clase.' : o.inactive && 'Ese tipo de clase ya no está activo. Elige otro.' }),
  field({ label: 'Instructora', value: o.empty ? '' : 'Daniela Ortiz', placeholder: 'Elige una instructora', right: 'down', error: o.empty && 'Elige una instructora.', hint: 'Solo instructoras asignadas a esta sucursal.' }),
  o.weekly ? [h2('Días y horas'), ROWS(o), o.dup ? P.note('alert', 'Dos días se repiten o se cruzan. Revisa las filas.', { danger: true }) : tx('secundario', 'Cada día puede durar distinto; empieza en 60 minutos.')]
    : [h('div', 'display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px', field({ label: 'Fecha', value: o.empty ? '' : o.bad ? '20/11/2026' : '30/11/2026', placeholder: 'dd/mm/aaaa', icon: 'cal', error: o.empty ? 'Elige la fecha.' : o.bad && 'Elige una fecha desde hoy.' }), field({ label: 'Hora', value: o.empty ? '' : '18:00', placeholder: 'hh:mm', icon: 'clock', error: o.empty && 'Elige la hora.' })),
      field({ label: 'Duración', value: o.bad ? '250 min' : '60 min', error: o.bad && 'Entre 5 y 240 minutos.', hint: o.bad ? null : 'Empieza en 60 minutos; cámbiala si esta clase dura distinto.' })],
  field({ label: 'Capacidad', value: o.empty ? '' : o.bad ? '120' : '8', error: (o.empty || o.bad) && 'Entre 1 y 100 lugares.', hint: 'Se llena con la capacidad del tipo de clase; ajústala si hay equipo fuera de servicio.' }),
  o.weekly && [field({ label: 'Vigente desde', value: '28/11/2026', icon: 'cal', hint: 'Fecha en hora de Bolivia.' }), field({ label: 'Vigente hasta (opcional)', value: o.bad ? '31/02/2027' : '', placeholder: 'Sin fecha de fin', icon: 'cal', error: o.bad && 'Elige una fecha válida.', hint: o.bad ? null : 'Sin fecha de fin, la serie sigue cada semana hasta que la pauses o la termines.' })],
  o.fail && P.note('alert', o.fail, { danger: true }), acts(act('Guardar'))];
const nueva = (id, title, o, covers, replaces) => page({ id, title: `Horario · nueva clase · ${title}`, section: SECTION, lot: 12, group: 'Horario', page: 'Clases', fixed: true, phoneFixed: false, laptopH: o.dup && MARCA ? 1310 : 1240, covers, phoneCovers: covers, replaces,
  head: head({ form: true }), top: [weekBar(), equipNote], main: [grid()], phoneHead: { title: 'Nueva clase', sub: 'Sucursal Achumani · sala única', back: 'Horario', backHref: 'RW-horario-cel.dc.html' }, tab: false, phoneTop: [], phoneMain: newForm(o),
  over: (ctx) => ctx.wide && drawer({ title: 'Nueva clase', sub: 'Sucursal Achumani · sala única', body: newForm(o), w: 520 })(ctx) });

// --- nutrition ---------------------------------------------------------------------------------------------------------------------
const EVALS = [['VQ', 'Valeria Quiroga', 'Primera evaluación · Gabriela Rojas', 'mié 25 nov · 09:45'], ['CM', 'Carla Mendoza', 'Seguimiento · Gabriela Rojas', 'jue 26 nov · 10:30'], ['SG', 'Sofía Guzmán', 'Seguimiento · Gabriela Rojas', 'sáb 28 nov · 09:00']];
const nutri = (id, title, o = {}) => page({ id, title: `Horario · Nutrición · ${title}`, section: SECTION, lot: 12, group: 'Horario', page: 'Nutrición', covers: o.covers, phoneCovers: o.covers, phoneReplaces: o.phoneReplaces,
  head: { title: 'Nutrición', sub: o.sub || 'Sucursal Achumani · 3 evaluaciones agendadas' }, top: [weekBar({ nutri: true }), !o.noBranch && (o.filter ? P.select('Nutricionista: Gabriela Rojas', 'user') : P.select('Nutricionista: Todas', 'user'))],
  main: o.body || [P.rows(EVALS.map(([i, n, s, d]) => ({ initials: i, title: n, sub: s, right: d }))), tx('secundario', 'Mostrando 1–3 de 3 evaluaciones')], tab: 1 });
const nutriEmpty = (text) => [P.card(S.empty({ fig: 'side.png', title: 'Sin evaluaciones en este rango.', text }), 'padding:8px 16px'), !MARCA && P.note('info', 'Las clientas las agendan desde la app; la nutricionista publica su disponibilidad en la app del personal.')];

const toastWeek = (id, title, text, covers) => week(id, `aviso · ${title}`, { covers, fixed: true, over: toast(text) });

module.exports = [
  // The week.
  ...week('RW-horario', 'semana', { covers: G(9), phoneReplaces: ['RW-horario-420.dc.html'] }),
  ...week('RW-horario-desplegado', 'semana con las horas sin clases abiertas', { open: true, phoneMain: [dayTitle(4), dayRows(4)] }),
  ...week('RW-horario-canceladas', 'semana con llenas en espera y canceladas', { covers: [...A(47), ...G(6)], phoneCovers: G(8), day: 3, phoneMain: [dayTitle(3), dayRows(3)] }),
  ...week('RW-horario-vacia', 'semana sin clases', { none: true, phoneMain: [P.card(S.empty({ fig: 'side.png', title: 'No hay clases programadas esta semana.', action: act('Nueva clase', { icon: 'plus', full: true })({ wide: false }) }), 'padding:8px 16px')] }),
  ...page({ id: 'RW-horario-dia-sin-clases', title: 'Horario · día sin clases (celular)', section: SECTION, lot: 12, only: 'phone', group: 'Horario', page: 'Clases', phoneCovers: A(56), head: head(), top: [weekBar({ day: 6 })], phoneMain: [P.sec('Domingo 29', 'Sin clases'), P.card(tx('compacto', 'Sin clases este día.'), 'padding:16px')] }),
  ...week('RW-horario-error', 'error de carga', { covers: A(44), plain: true, main: [P.card(S.error({ icon: 'alert', text: 'No pudimos cargar el horario.', retry: 'Reintentar' }), 'padding:8px 16px')], phoneMain: [P.card(S.error({ icon: 'alert', text: 'No pudimos cargar el horario.', retry: 'Reintentar' }), 'padding:8px 16px')] }),
  ...week('RW-horario-sin-sucursales', 'sin sucursales activas', { covers: A(45), plain: true, main: [P.card(S.empty({ fig: 'side.png', title: 'Sin sucursal', text: 'Todavía no hay sucursales activas. Crea una en Sucursales para armar su horario.', action: P.smallBtn('Ir a Sucursales', null, 'RW-ajustes-sucursales.dc.html') }), 'padding:8px 16px')],
    phoneMain: [P.card(S.empty({ fig: 'side.png', title: 'Sin sucursal', text: 'Todavía no hay sucursales activas. Crea una en Sucursales para armar su horario.' }), 'padding:8px 16px')] }),
  ...week('RW-horario-recortada', 'semana recortada al límite', { covers: A(46), note: P.note('info', 'Se muestran las primeras 60 clases de la semana.') }),
  ...toastWeek('RW-horario-aviso-creada', 'clase creada', 'Clase creada.', A(48)),
  ...toastWeek('RW-horario-aviso-serie-creada', 'serie creada', 'Serie semanal creada: 8 clases en los próximos 30 días. 1 se omitió porque se cruzaba con otra clase.', A(49)),
  ...toastWeek('RW-horario-aviso-editada', 'clase actualizada', 'Clase actualizada.', A(50)),
  ...toastWeek('RW-horario-aviso-serie-cambiada', 'serie actualizada', 'Serie actualizada desde el 28 nov: 4 clases nuevas; 3 sin reservas se reemplazaron y 1 con reservas se mantiene sin cambios.', A(51)),
  ...toastWeek('RW-horario-aviso-serie-terminada', 'serie terminada', 'La serie deja de repetirse desde el 5 dic: 2 clases sin reservas se cancelaron.', A(52)),
  ...toastWeek('RW-horario-aviso-cancelada', 'clase cancelada', 'Clase cancelada: 8 reservas reembolsadas y avisos enviados.', A(53)),
  ...toastWeek('RW-horario-aviso-pausada', 'serie en pausa', 'Serie en pausa · vuelve el 11 dic', A(54)),
  ...toastWeek('RW-horario-aviso-reanudada', 'serie reanudada', 'Serie reanudada · sus clases vuelven a la app', A(55)),
  // The class open beside the week.
  ...clase('RW-horario-clase', 'clase sin reservas', { k: K.free, body: roster({ k: K.free }), covers: G(10, 11), phoneReplaces: ['RW-horario-clase-420.dc.html'] }),
  ...clase('RW-horario-clase-llena', 'clase llena con lista de espera', { body: roster(), covers: A(57) }),
  ...clase('RW-horario-quitar', 'quitar una reserva', { body: roster(), covers: A(58), over: dialog({ title: '¿Quitar a Lucía Fernández de esta clase?', text: 'La clase vuelve a su plan y, si hay lista de espera, entra la primera.', actions: [act('Quitar', { kind: 'danger' }), act('Volver', { kind: 'outline' })] }) }),
  ...clase('RW-horario-quitar-rechazado', 'quitar rechazado', { body: roster({ extra: P.note('alert', 'La clase ya está dentro del plazo de cancelación: no se puede quitar esta reserva.', { danger: true }) }), covers: A(59) }),
  ...clase('RW-horario-quitar-fallo', 'quitar · no se pudo', { body: roster({ extra: P.note('alert', 'No pudimos quitar la reserva. Inténtalo de nuevo.', { danger: true }) }), covers: A(125) }),
  ...clase('RW-horario-quitada', 'aviso tras quitar', { body: roster(), covers: A(60), over: toast('Quitamos a Lucía Fernández de la clase.', { tabs: false }) }),
  ...clase('RW-horario-reservada', 'aviso tras reservar', { k: K.una, body: roster({ k: K.una }), covers: A(61), over: toast('Carla Mendoza quedó reservada.', { tabs: false }) }),
  ...clase('RW-horario-clase-pasada', 'clase pasada (solo lectura)', { k: K.past, body: roster({ k: K.past, past: true }), covers: A(62), noTabs: true }),
  ...clase('RW-horario-reservas-error', 'reservas · error de carga', { body: roster({ error: true }), covers: A(63) }),
  ...clase('RW-horario-clase-editar', 'editar solo esta clase', { k: K.free, tab: 1, form: true, body: editForm() }),
  ...clase('RW-horario-editar-errores', 'editar · errores', { k: K.free, tab: 1, form: true, body: editForm({ noWho: true, past: true, noHour: true, dur: true, cap: 0 }), covers: G(18) }),
  ...clase('RW-horario-editar-choque', 'editar · choque y capacidad', { k: K.cuatro, tab: 1, form: true, body: editForm({ clash: true, cap: 3 }), covers: A(71) }),
  ...clase('RW-horario-editar-rechazado', 'editar · la clase ya no se puede cambiar', { k: K.free, tab: 1, form: true, body: editForm({ fail: 'Esta clase ya empezó o fue cancelada; ya no se puede cambiar.' }), covers: A(72) }),
  ...clase('RW-horario-editar-fallo', 'editar · no se pudo guardar', { k: K.free, tab: 1, form: true, body: editForm({ fail: 'No pudimos guardar. Inténtalo de nuevo.' }), covers: G(16) }),
  ...clase('RW-horario-editar-inactiva', 'editar · instructora que ya no está en la sucursal', { k: K.free, tab: 1, form: true, body: editForm({ inactive: true }), covers: A(128) }),
  ...clase('RW-horario-cancelar-rechazado', 'cancelar rechazado', { k: K.free, tab: 1, form: true, body: editForm({ cancelFail: 'Esta clase ya no se puede cancelar: empezó o ya fue cancelada.' }), covers: G(15) }),
  ...clase('RW-horario-cancelar', 'cancelar esta clase sin reservas', { k: K.free, tab: 1, form: true, body: editForm(), over: dialog({ title: '¿Cancelar esta clase?', text: 'No tiene reservas. Se cancela y desaparece de la app.', actions: [act('Sí, cancelar la clase', { kind: 'danger' }), act('Volver', { kind: 'outline' })] }) }),
  ...clase('RW-horario-cancelar-con-reservas', 'cancelar con reservas y lista de espera', { tab: 1, form: true, body: editForm({ vie: true }), covers: A(70), over: dialog({ title: '¿Cancelar esta clase?', text: 'Se cancelan las 8 reservas y cada clienta recupera su clase, aunque falten menos de 2 h 30. Avisamos a cada clienta y a las 2 personas en lista de espera. No se puede deshacer.', actions: [act('Sí, cancelar la clase', { kind: 'danger' }), act('Volver', { kind: 'outline' })] }) }),
  ...clase('RW-horario-clase-serie', 'serie semanal', { k: K.free, tab: 2, form: true, body: seriesForm() }),
  ...clase('RW-horario-serie-errores', 'serie · errores de fecha y día', { k: K.free, tab: 2, form: true, body: seriesForm({ v1: true }), covers: A(74) }),
  ...clase('RW-horario-serie-errores-datos', 'serie · errores de datos', { k: K.free, tab: 2, form: true, body: seriesForm({ v2: true }), covers: G(19) }),
  ...clase('RW-horario-serie-rechazada', 'serie · cambio rechazado', { k: K.free, tab: 2, form: true, body: seriesForm({ fail: 'Esta serie ya está en pausa. Cierra el panel y actualiza el horario.' }), covers: G(14) }),
  ...clase('RW-horario-serie-no-vigente', 'serie ya no vigente', { k: K.free, tab: 2, form: true, body: seriesForm({ gone: true }), covers: A(73) }),
  ...clase('RW-horario-serie-pausada', 'serie en pausa', { k: K.free, tab: 2, form: true, paused: true, body: seriesForm({ paused: true }) }),
  ...clase('RW-horario-pausar', 'pausar la serie', { k: K.free, tab: 2, form: true, body: seriesForm(), over: dialog({ title: 'Pausar la serie', text: 'En esas fechas no se publican clases de la serie. Las que ya tienen reservas se mantienen; cancélalas una por una si hace falta.', body: [field({ label: 'Pausar desde', placeholder: 'dd/mm/aaaa', icon: 'cal' }), field({ label: 'Vuelve el (opcional)', placeholder: 'Hasta que la reanudes', icon: 'cal' })], actions: [act('Pausar la serie'), linkBtn('Volver')] }) }),
  ...clase('RW-horario-terminar', 'terminar la serie', { k: K.free, tab: 2, form: true, body: seriesForm(), over: dialog({ title: '¿Terminar esta serie semanal?', text: 'Reformer Pilates deja de repetirse desde la fecha que elijas. Las clases sin reservas se cancelan; las que tienen reservas o lista de espera se mantienen.', body: [field({ label: 'Deja de repetirse desde', value: '05/12/2026', icon: 'cal' })], actions: [act('Terminar serie', { kind: 'danger' }), act('Volver', { kind: 'outline' })] }) }),
  // Booking a client.
  ...booking('RW-horario-reservar', 'búsqueda', book(), G(12)),
  ...booking('RW-horario-reservar-buscando', 'buscando', book({ state: 'busy' }), A(64)),
  ...booking('RW-horario-reservar-sin-resultados', 'sin resultados', book({ q: 'Zoe', state: 'none' }), A(65)),
  ...booking('RW-horario-reservar-error', 'error de búsqueda', book({ state: 'error' }), A(66)),
  ...booking('RW-horario-reservar-confirmar', 'confirmar y error', confirmBook({ error: 'Carla Mendoza no tiene clases disponibles en su plan.' })),
  ...booking('RW-horario-reservar-rechazada', 'reserva rechazada', confirmBook({ error: 'La clase se llenó mientras elegías.' }), A(124)),
  ...booking('RW-horario-reservar-rechazada-otra', 'reserva rechazada · otra clase a esa hora', confirmBook({ error: 'Carla Mendoza ya tiene otra clase a esa hora.' }), G(13)),
  ...booking('RW-horario-lista-espera', 'agregar a la lista de espera', confirmBook({ wait: true }), A(67), K.full),
  // Cancelled classes.
  ...cancelledBoard('RW-horario-cancelada', 'mínimo no alcanzado', { sel: [1, 7], what: 'Mat Pilates · mar 24 nov · 07:00', pill: 'Cancelada · mínimo no alcanzado', text: 'Se canceló sola el martes 24 de noviembre a las 04:03: no llegó al mínimo de reservas. Las clientas que reservaron recuperaron su clase.', places: '1 de 10 al cancelarse' }, G(7)),
  ...cancelledBoard('RW-horario-cancelada-estudio', 'por el estudio', { sel: [3, 7], what: 'Mat Pilates · jue 26 nov · 07:00', pill: 'Cancelada por el estudio', text: 'La canceló el estudio el miércoles 25 de noviembre a las 19:40. Las clientas que reservaron recuperaron su clase y les llegó un aviso.', places: '6 de 10 al cancelarse' }, A(68)),
  ...cancelledBoard('RW-horario-cancelada-pausa', 'serie en pausa', { sel: [5, 7], what: 'Mat Pilates · sáb 28 nov · 07:00', pill: 'Serie en pausa', text: 'Esta clase no se publica: su serie está en pausa.' }, A(69)),
  // A new class.
  ...nueva('RW-horario-nueva', 'una sola vez', { empty: false }),
  ...nueva('RW-horario-nueva-semanal', 'cada semana', { weekly: true }),
  ...nueva('RW-horario-nueva-errores', 'faltan datos', { empty: true, summary: 'Faltan 5 datos para guardar' }),
  ...nueva('RW-horario-nueva-valores', 'valores no válidos', { bad: true }, G(17)),
  ...nueva('RW-horario-nueva-semanal-valores', 'cada semana · fecha de fin no válida', { weekly: true, bad: true }),
  ...nueva('RW-horario-nueva-repetidos', 'días repetidos o cruzados', { weekly: true, dup: true }, A(75)),
  ...nueva('RW-horario-nueva-inactivo', 'tipo de clase inactivo', { inactive: true, fail: 'Revisa los datos: hay un valor que no es válido.' }),
  // Nutrition.
  ...nutri('RW-horario-nutricion', 'evaluaciones de la semana', { phoneReplaces: ['RW-horario-nutricion-420.dc.html'] }),
  ...nutri('RW-horario-nutricion-vacia', 'semana sin evaluaciones', { sub: 'Sucursal Achumani · ninguna en la semana · próxima: mié 2 dic · 09:45', body: nutriEmpty('Prueba con otra semana.'), phoneReplaces: ['RW-horario-nutricion-vacia-420.dc.html'] }),
  ...nutri('RW-horario-nutricion-sin-agenda', 'ninguna evaluación agendada', { sub: 'Sucursal Achumani · ninguna evaluación agendada', body: nutriEmpty('Prueba con otra semana.'), covers: G(20) }),
  ...nutri('RW-horario-nutricion-filtro', 'filtro sin evaluaciones', { filter: true, sub: 'Sucursal Achumani · ninguna en la semana', body: nutriEmpty('Prueba con otra semana o quita el filtro de nutricionista.'), covers: A(77) }),
  ...nutri('RW-horario-nutricion-error', 'error de carga', { body: [P.card(S.error({ icon: 'alert', text: 'No pudimos cargar las evaluaciones.', retry: 'Reintentar' }), 'padding:8px 16px')], covers: A(76) }),
  ...nutri('RW-horario-nutricion-sin-sucursales', 'sin sucursales activas', { noBranch: true, sub: 'Sin sucursal', body: [P.card(S.empty({ fig: 'side.png', title: 'Sin sucursal', text: 'Todavía no hay sucursales activas. Las evaluaciones se ven por sucursal.' }), 'padding:8px 16px')], covers: A(78) }),
];
Object.assign(module.exports, { WEEK, CLS, grid, weekBar, equipNote, dayRows, dayTitle, K, roster, panelHead, head });
