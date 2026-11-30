// Shared pieces of the nutritionist's boards on a phone (20-nutricionista-*.cjs). It exports no boards. Conventions are those of
// the approved «Mi agenda» (E-N01 in 05-referencia-a-inicios.cjs): the role header, the next appointment as the main card with
// her initials, «Escribirle por WhatsApp» as the white button and «Cancelar evaluación» inside, and one white card per later one.
// Copy follows apps/staff-mobile/src/nutritionist (nutritionist-agenda-screen.tsx, agenda-next-appointment.tsx, agenda-copy.ts,
// agenda-later-card.tsx, availability-screen.tsx, availability-block-form-screen.tsx, availability-block-form-parts.tsx,
// availability-block-sheets.tsx, time-wheel-sheet.tsx, time-wheel.ts, nutritionist-format.ts).
// Sample: Friday 27 November 2026, 09:41. Gabriela Rojas sees clients at Achumani and Norte. Today Isabel Arce 10:30 (first
// evaluation, paid) and Lucía Fernández 11:15 (follow-up, paid); Monday 30 Sofía Guzmán 09:00 (follow-up, not paid). Her weekly
// blocks: Lun 9:00 – 13:00 Achumani (Sofía's the one booking ahead), Mié 15:00 – 18:00 Norte from Monday 30, Vie 9:00 – 12:00 Achumani until Friday 18 December.
const X = require('./05-referencia-0-piezas.cjs');
const K = require('./15-instructora-0-piezas.cjs');

const { P, S, C, RADIO, h, tx, icon, screen } = X;
const N = { agenda: 'E-N01.dc.html', disp: 'E-N05.dc.html', nuevo: 'E-N07.dc.html', editar: 'E-N08.dc.html' };
// role-tabs.tsx: Agenda, Disponibilidad, Mis pagos, Perfil (the reference list leaves Disponibilidad without its board).
const tabs = X.TABS.nutritionist.map((t, i) => (i === 1 ? ['clock', 'Disponibilidad', N.disp] : t));

// --- Mi agenda ------------------------------------------------------------------------------------------------------------------------
const head = () => X.head('Nutricionista · Viernes 27 de noviembre', 'Hola, Gabriela', '1');
// NextAppointment: «Próxima cita» (or «En curso» once it started), the day and hour, her initials, name and kind. Without a phone
// WhatsApp can open, the white button gives way to one quiet line; a started appointment can no longer be cancelled.
// cita({ ey, when, ini, name, meta, noWa, cancel })
const cita = (o) => X.main([tx('etiqueta', o.ey || 'Próxima cita'), tx('titulo-seccion', o.when),
  h('div', 'display:flex;align-items:center;gap:12px;margin-top:8px', X.ini(o.ini), h('div', 'display:flex;flex-direction:column;gap:1px;min-width:0', tx('titulo-fila', o.name), tx('secundario', o.meta))),
  o.noWa ? tx('secundario', o.noWa, 'margin-top:10px') : h('div', 'margin-top:10px', P.btn('Escribirle por WhatsApp', { kind: 'white', icon: 'chat', href: '#' })),
  o.cancel !== false && h('a', { style: `display:inline-flex;align-items:center;justify-content:center;min-height:44px;align-self:center;color:${C.blanco}`, href: '#' }, tx('enlace', 'Cancelar evaluación'))],
{ fig: 'side_w.png', figO: { top: 4, w: 132, right: -14 }, pad: o.cancel !== false ? '20px 20px 4px' : '20px 20px 20px', tall: true });
// LaterAppointmentCard as E-N01 draws it: the hour (led by the day when it is not today) over the length, her name and the kind;
// «Cancelar evaluación» under a hairline while it can be.
const despues = (when, name, meta) => P.card([h('div', { style: 'display:flex;align-items:center;gap:16px;padding:12px 14px', 'data-c': 'fila' },
  h('span', 'display:flex;flex-direction:column;gap:2px;flex-shrink:0', tx('titulo-lista', when, 'white-space:nowrap'), tx('secundario', '45 min')),
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:1px', tx('titulo-fila', name), tx('secundario', meta))),
X.raya(), h('div', 'padding:0 14px;display:flex', P.link('Cancelar evaluación', { center: false }))], 'overflow:hidden', { 'data-c': 'cita' });
const ISA = { when: 'Hoy · 10:30', ini: 'IA', name: 'Isabel Arce', meta: 'Primera evaluación · 45 min · Pagada' };
const LUC = despues('11:15', 'Lucía Fernández', 'Hoy · Seguimiento · Pagada');
const SOF = despues('lun 30 nov · 09:00', 'Sofía Guzmán', 'Seguimiento');
// agenda({ notice, next, later, over }) — the tab root as E-N01 orders it.
const agenda = (o = {}) => screen({ tabs, on: 0, gap: 10, over: o.over, body: [head(), o.notice, cita(o.next || ISA), ...(o.later === null ? [] : [P.sec('Después'), ...(o.later || [LUC, SOF])])] });

// --- Mi disponibilidad ------------------------------------------------------------------------------------------------------------
// RootHeader with the title alone (no capsule, no bell); the note is a quiet aside on the body.
const dispHead = () => P.title('Mi disponibilidad');
const dispNote = () => P.note('clock', 'Las clientas eligen turnos de 45 min dentro de estos rangos.');
// One weekly block: the weekday as a word in weight, the range, its turnos and bookings (and branch with several), its dates.
const franja = (tag, range, meta, dates) => h('a', { style: `display:flex;align-items:center;gap:12px;min-height:64px;padding:12px 14px;box-sizing:border-box;text-decoration:none;color:${C.r600}`, href: N.editar, 'data-c': 'fila' },
  tx('titulo-fila', tag, 'width:40px;flex-shrink:0'), h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px', tx('titulo-fila', range), tx('secundario', meta), dates && tx('secundario', dates)), icon('chev', 16));
const label = (text) => h('div', 'padding:14px 14px 10px', tx('etiqueta', text));
const FRANJAS = [franja('Lun', '9:00 – 13:00', '5 turnos · 1 con reserva · Sucursal Achumani'), franja('Mié', '15:00 – 18:00', '4 turnos · sin reservas · Sucursal Norte', 'Desde el lun 30 nov'),
  franja('Vie', '9:00 – 12:00', '4 turnos · 2 con reserva · Sucursal Achumani', 'Hasta el vie 18 dic')];
const semanales = () => P.card([label('Horarios semanales · 3 horarios'), FRANJAS.map((f) => [X.raya(0), f])], 'overflow:hidden', { 'data-c': 'lista' });
const disponibilidad = (body) => screen({ tabs, on: 1, gap: 10, body: [dispHead(), ...body] });

// --- Nuevo / Editar horario -----------------------------------------------------------------------------------------------------------
// A task (no tab bar): each step on its white card with its label inside; «Guardar» (and «Eliminar horario») end the form.
const box = (name, ...kids) => P.card([tx('etiqueta', name), ...kids], 'padding:14px 14px 16px;display:flex;flex-direction:column;gap:10px');
const sel = (on) => (on ? `background:${C.r600};color:${C.blanco};border:1px solid ${C.r600};` : `background:${C.blanco};color:${C.r600};border:1px solid ${C.r400};`);
const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const NOMBRES = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
// The seven day tiles share the row; selected = rosa profundo fill.
const dias = (on) => box('Día', h('div', 'display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px', DIAS.map((d, i) => h('a', { style: `display:flex;align-items:center;justify-content:center;min-height:44px;border-radius:12px;box-sizing:border-box;text-decoration:none;${sel(i === on)}`, href: '#', 'aria-label': NOMBRES[i], 'data-sel': i === on ? '1' : undefined }, tx('compacto', d)))));
// Several branches: the pills; a single one: her name as text.
const sucursal = (on) => box('Sucursal', on === 'una' ? tx('titulo-fila', 'Achumani') : h('div', 'display:flex;flex-wrap:wrap;gap:8px', ['Achumani', 'Norte'].map((b, i) => h('a', { style: `display:inline-flex;align-items:center;justify-content:center;min-height:44px;min-width:48px;padding:0 16px;box-sizing:border-box;border-radius:999px;text-decoration:none;${sel(i === on)}`, href: '#', 'aria-label': `Sucursal ${b}`, 'data-sel': i === on ? '1' : undefined }, tx('compacto', b)))));
const hora = (name, value) => h('a', { style: `flex:1;display:flex;flex-direction:column;gap:4px;padding:10px 14px;min-height:72px;box-sizing:border-box;border-radius:${RADIO.celda}px;background:${C.blanco};border:1.5px solid ${C.r400};text-decoration:none;color:${C.r600}`, href: '#', 'aria-label': `${name}: ${value || 'Elegir'}` },
  tx('secundario', name), value ? tx('cifra', value) : tx('cuerpo', 'Elegir'));
const horario = (start, end) => box('Horario', h('div', 'display:flex;gap:10px', hora('Hora de inicio', start), hora('Hora de fin', end)));
// «A partir del» (or «Aplicar cambios desde»): fifteen date tiles from today in a strip that runs off the card; then what the block
// makes («5 turnos de 45 min · 2 ya tienen reserva») or, before both hours, what the system will do.
const FECHAS = [['Hoy', 27], ['sáb', 28], ['dom', 29], ['lun', 30], ['mar', 1], ['mié', 2], ['jue', 3]];
const fechas = h('div', { style: 'display:flex;gap:6px;margin:0 -14px;padding:0 14px;overflow:hidden', 'data-asoma': '1' }, FECHAS.map(([d, n], i) => h('a', { style: `display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;flex:none;width:48px;height:60px;border-radius:12px;box-sizing:border-box;text-decoration:none;${sel(i === 0)}`, href: '#', 'data-sel': i === 0 ? '1' : undefined }, tx('pastilla', d), tx('cifra', String(n)))));
const desde = (o) => box(o.edit ? 'Aplicar cambios desde' : 'A partir del', fechas,
  o.turnos ? h('div', 'display:flex;align-items:flex-start;gap:12px', icon('clock', 22), tx('cuerpo', o.turnos, 'flex:1;min-width:0')) : tx('cuerpo', 'El sistema generará turnos de evaluación individuales dentro de este horario.'),
  o.kept && tx('secundario', o.kept));
// form({ edit, day, branch, start, end, turnos, kept, notice, off, over }) — `branch` is the index chosen, null for none, 'una'.
const form = (o) => screen({ deco: 'none', bg: X.K.BG, gap: 10, over: o.over, body: [P.title(o.edit ? 'Editar horario' : 'Nuevo horario', { back: 'Mi disponibilidad', href: N.disp }),
  dias(o.day), o.branch !== undefined && sucursal(o.branch), horario(o.start, o.end), desde(o), o.notice && K.aviso(o.notice),
  P.btn('Guardar', o.off ? { kind: 'off' } : { href: N.disp }), o.edit && P.link('Eliminar horario', { danger: true })] });
// The block being edited (Lunes 9:00 – 13:00 at Achumani, Sofía booked), as E-N08 opens it; countLabel keeps the singular.
const LUNES = { edit: true, day: 0, branch: 0, start: '9:00', end: '13:00', turnos: '5 turnos de 45 min · 1 ya tiene reserva', kept: '1 evaluación reservada se mantiene.' };

// --- Rueda de hora (TimeWheelSheet) --------------------------------------------------------------------------------------------------
// The field's name over the time, the line under it, two five-row columns with the chosen row on the band in the middle; rows the
// field cannot take are struck through and do nothing. Every row keeps the same ink: the choice shows in the band.
const fila = (t, off) => h('div', { style: 'height:44px;display:flex;align-items:center;justify-content:center', 'aria-disabled': off ? 'true' : undefined }, t !== null && tx('cifra', t, off ? 'text-decoration:line-through' : ''));
const columna = (list) => h('div', 'flex:1;position:relative;height:220px',
  h('div', `position:absolute;left:0;right:0;top:88px;height:44px;border-radius:12px;background:${C.r50};border:1px solid ${C.r200};box-sizing:border-box`),
  h('div', 'position:relative;display:flex;flex-direction:column', list.map(([t, off]) => fila(t, off))));
// rueda({ name, time, line, hours:[[text, struck]…5], minutes:[…5] })
const rueda = (o) => S.sheet({ body: [h('div', 'display:flex;flex-direction:column;align-items:center;gap:4px', tx('cuerpo', o.name), tx('cifra-grande', o.time), tx('secundario', o.line)),
  h('div', { style: 'display:flex;gap:8px', role: 'group', 'aria-label': o.name }, columna(o.hours), columna(o.minutes))],
actions: [P.btn('Listo', { href: '#' }), P.link('Volver')] });

// --- Hojas de confirmación ---------------------------------------------------------------------------------------------------------
// A fact of a sheet (IconRow): the icon on its disc and the line. The code's «receipt» glyph is not in the kit: drawn here in its stroke.
const RECIBO = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0"><path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg>';
const hecho = (ic, text) => h('div', 'display:flex;align-items:center;gap:12px;min-height:44px', h('span', `width:40px;height:40px;border-radius:20px;background:${C.r100};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0`, ic === 'receipt' ? RECIBO : icon(ic, 20)), tx('compacto-600', text, 'flex:1;min-width:0'));

module.exports = [];
Object.assign(module.exports, { X, K, N, tabs, head, cita, despues, ISA, LUC, SOF, agenda, dispHead, dispNote, franja, semanales, disponibilidad, form, LUNES, rueda, hecho, P, S, C, h, tx, icon, screen });
