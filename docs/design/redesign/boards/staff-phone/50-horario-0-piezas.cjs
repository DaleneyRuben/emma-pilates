// Shared pieces of «Horario» and the equipment faults on a phone (50-horario-*.cjs). It exports no boards. Conventions are those of
// the approved «Horario · asistente» (E-H01, 05-referencia-c-gestion.cjs): the role header, the week, today's next class as the main
// card (read-only, it opens nothing), the day's count over its rows, «Reservar para una clienta» as the one solid button; the folded
// cancellations of «Mi agenda» (15-instructora-0-piezas.cjs) and the branch line of «Hoy» (25-hoy-y-caja-0-piezas.cjs).
// Copy follows apps/staff-mobile/src/schedule (schedule-screen.tsx, schedule-class-card.tsx), ui/class-day-cards.tsx,
// ui/session-time.ts, trainer/agenda-cancellations.ts and equipment-faults/* (equipment-faults-screen.tsx, equipment-fault-screen.tsx,
// equipment-faults-row.tsx, fault-row.tsx, fault-copy.ts).
// Sample, Friday 27 November 2026 at 09:41. Achumani today: 08:00 Mat Pilates 4 de 8 and 09:00 Reformer Pilates (Completa) have
// started, 11:00 Cadillac 3 de 8 is next (79 min away: «Próxima») and 18:00 Mat Pilates 5 de 8, all Daniela Ortiz, 50 min. Norte today
// (no class left, E-S02): 07:00 Reformer Pilates 6 de 8 and 08:00 Mat Pilates 5 de 8 with Camila Rojas were given; 09:00 Cadillac was
// cancelled at 07:00 for the minimum. Achumani on sáb 28 is batch 8a's (E-R01d). Sunday 29: Achumani holds no class and Norte's three
// were all cancelled (E-R02a, E-R02b). Two faults are open, both at Achumani (E-D01 «2 Abiertas»): Reformer 4, out of service since
// mié 25 nov (the «fuera de servicio» unit of E-I10), and Reformer 3, reported by Daniela after the 08:00 class (E-I13). The
// assistant of E-H01 works at Achumani only; the coordinator, the administrator and the assistant with two branches see Achumani and
// Norte, so their header names the role alone and the branch line shows. The coordinator is Ana Méndez.
const X = require('./05-referencia-0-piezas.cjs');
const I = require('./15-instructora-0-piezas.cjs');
const Y = require('./25-hoy-y-caja-0-piezas.cjs');
const R = require('../client-phone/25-mis-reservas-0-piezas.cjs');
const Z = require('./40-cobros-0-piezas.cjs');

const { F, TABS, P, S, C, RADIO, h, tx, icon, screen } = X;
const N = { horario: F.horario, fallas: 'E-H06.dc.html', falla: 'E-H07.dc.html', cancelar: '#' };

// --- the frame per role ---------------------------------------------------------------------------------------------------------------
// conBarra(role, o) — Horario is the third tab of the assistant, the coordinator (with K01's count 4) and the administrator.
const conBarra = (role, o) => (role === 'coord' ? X.barraCoord(screen({ ...o, tabs: TABS.coordinator, on: 2, over: [X.tabCount(4), o.over] }))
  : screen({ ...o, tabs: role === 'admin' ? P.TABS.admin : TABS.assistant, on: 2 }));
const ROL = { asistente: 'Asistente · Achumani', dos: 'Asistente', coord: 'Coordinadora', admin: 'Administradora' };
const cabeza = (role) => X.head(ROL[role], 'Horario');
// horario({ role, body, over }) — the tab root as it opens. alFinal: scrolled to its end, the header fixed (40-cobros-0-piezas.cjs).
const horario = (o) => conBarra(o.role === 'dos' ? 'asistente' : o.role, { gap: o.gap ?? 10, over: o.over, body: [cabeza(o.role), ...o.body] });
const alFinal = (o) => { const html = Z.alFinal(o.body, { tabs: o.role === 'coord' ? TABS.coordinator : o.role === 'admin' ? P.TABS.admin : TABS.assistant, on: 2, head: cabeza(o.role), headH: 146, shift: o.shift, over: o.role === 'coord' ? X.tabCount(4) : undefined });
  return o.role === 'coord' ? X.barraCoord(html) : html; };

// --- the pieces of the day ------------------------------------------------------------------------------------------------------------
// The read-only roles' rows (PlainRowGroup): «Cancelar una clase» and, for the coordinator, «Fallas de equipos» with how many are open.
const soloLectura = (role, open = '2 abiertas') => P.rows([{ title: 'Cancelar una clase', href: N.cancelar }, role === 'coord' && { title: 'Fallas de equipos', right: open, href: N.fallas }].filter(Boolean));
const rama = (name = 'Achumani') => Y.rama(false, name);
const SEMANA = [['Hoy', 27], ['sáb', 28], ['dom', 29], ['lun', 30], ['mar', 1], ['mié', 2], ['jue', 3]];
const semana = (on = 27) => P.days(SEMANA.map(([l, n]) => ({ l, n, on: n === on })));
// With two branches or more the branch line and the week share one white card (schedule-screen.tsx: styles.week).
const linea = (name) => h('a', { style: `display:flex;align-items:center;gap:8px;min-height:44px;padding:0 4px;text-decoration:none;color:${C.r600}`, href: '#', 'aria-expanded': 'false' },
  icon('pin', 16), tx('cuerpo', `Sucursal <span style="${X.T['titulo-fila']}">${name}</span>`, 'flex:1;min-width:0', { raw: true }), icon('chev', 14));
const semanaCon = (name = 'Achumani', on = 27) => P.card([linea(name), P.days(SEMANA.map(([l, n]) => ({ l, n, on: n === on })), 4)], 'padding:4px 8px 10px;display:flex;flex-direction:column;gap:6px', { 'data-c': 'semana' });
// ScheduleNextClass as E-H01 draws it.
const proxima = () => X.main([X.entre(tx('etiqueta', 'Próxima'), P.pill('3 de 8', 'white')), tx('titulo-seccion', '11:00 · Cadillac'), P.heroLine('pin', 'Achumani · Daniela Ortiz · 50 min')],
  { fig: 'plank_w.png', figO: { top: 46, w: 68, right: 8 }, pad: '14px 20px 18px' });
const clase = (hour, type, sub, places) => X.cls({ hour, type, sub, ...(places === 'Completa' ? { pill: 'Completa' } : { places }) });
const DO = 'Daniela Ortiz · 50 min';
const HOY = [clase('08:00', 'Mat Pilates', DO, '4 de 8'), clase('09:00', 'Reformer Pilates', DO, 'Completa'), clase('18:00', 'Mat Pilates', DO, '5 de 8')];
const dia = (label, list) => [P.sec(label), P.rows(list)];
// A cancelled class (ClassRow): the hour, the class and its cause; it opens nothing.
const cancelada = (hour, type, cause) => ({ type, top: hour, title: type, sub: cause, chev: false });
const pliegue = I.pliegue;
const lectura = () => P.card(tx('secundario', 'Solo lectura. Para reservar, abre la ficha de una clienta.', 'text-align:center;display:block'), 'padding:10px 14px', { 'data-c': 'nota' });
const reservar = () => P.btn('Reservar para una clienta', { href: F.buscar });
// StateScreen «inList» with the calendar: the illustration, the sentence and the note (its next step is the strip above it).
const sinClases = (small) => h('div', { style: `display:flex;flex-direction:column;align-items:center;gap:8px;padding:${small ? '4px' : '18px'} 8px;text-align:center`, 'data-c': 'vacio' },
  h('span', `width:${small ? 104 : 148}px;height:${small ? 104 : 148}px;border-radius:50%;background:${C.blanco};box-shadow:0 4px 14px -8px rgba(147,97,93,.35);position:relative;overflow:hidden`, h('img', { src: 'ill/side.png', alt: '', style: `position:absolute;left:50%;top:50%;width:${small ? 106 : 150}px;transform:translate(-50%,-50%)` })),
  tx('titulo-bloque', 'Este día no hay clases', 'margin-top:4px'), tx('cuerpo', 'Elige otro día de la semana.'));

// --- the faults ------------------------------------------------------------------------------------------------------------------------
// FaultRow: what it is and when, what she wrote (two lines at most), who reported it, then «Fuera de servicio» or who resolved it.
const falla = (o) => h(o.href ? 'a' : 'div', { style: `display:flex;flex-direction:column;gap:4px;padding:12px 16px;text-decoration:none;color:${C.r600}`, href: o.href, 'data-c': 'fila' },
  h('span', 'display:flex;align-items:baseline;gap:8px', tx('titulo-fila', o.title, 'flex:1;min-width:0'), tx('secundario', o.when)), tx('cuerpo', o.text), tx('secundario', `Reportó ${o.by}`),
  o.out && h('span', 'align-self:flex-start;margin-top:2px', P.pill('Fuera de servicio')), o.outcome && h('span', 'display:flex;align-items:center;gap:6px', !o.off && icon('check', 16), tx('secundario', o.outcome)));
const fallas = (list) => P.card(list.map((f, i) => [i > 0 && X.raya(16), falla(f)]), 'overflow:hidden', { 'data-c': 'lista' });
const R3 = { title: 'Reformer 3', when: 'hoy 08:53', text: 'El resorte rojo se soltó en la clase de las 08:00.', by: 'Daniela Ortiz', href: N.falla };
const R4 = { title: 'Reformer 4', when: 'mié 25 nov', text: 'La correa del pie izquierdo se suelta cuando la clienta empuja.', by: 'Andrea Suárez', out: true, href: N.falla };
// pantallaFallas({ branch, open, tab, body, over }) — BackBar to Horario, the branch line (with the open count on each choice when
// opened), «Abiertas · N» | «Resueltas», then the list. The coordinator's bar stays (not a task route).
const pantallaFallas = (o) => conBarra('coord', { gap: 12, deco: 'none', over: o.over, body: [P.title('Fallas de equipos', { back: 'Horario', href: N.horario }), rama(o.branch), P.seg([`Abiertas · ${o.open}`, 'Resueltas'], o.tab || 0, [N.fallas, 'E-H10.dc.html']), ...o.body] });

module.exports = [];
Object.assign(module.exports, { X, I, Y, R, Z, N, conBarra, ROL, cabeza, horario, alFinal, soloLectura, rama, SEMANA, semana, semanaCon, proxima, clase, DO, HOY, dia, cancelada, pliegue, lectura, reservar, sinClases, falla, fallas, R3, R4, pantallaFallas, F, TABS, P, S, C, RADIO, h, tx, icon, screen });
