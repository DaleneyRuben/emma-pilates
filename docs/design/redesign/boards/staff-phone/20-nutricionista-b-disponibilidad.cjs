// The nutritionist's «Mi disponibilidad» and the block form behind it: the list, its load and failure, the empty state; «Nuevo
// horario» and «Editar horario» with the single-branch card, the refused save, the hour wheel and the two confirmation sheets.
// Copy: apps/staff-mobile/src/nutritionist/availability-screen.tsx, availability-block-form-screen.tsx,
// availability-block-form-parts.tsx, availability-block-sheets.tsx, time-wheel-sheet.tsx and time-wheel.ts.
const N = require('./20-nutricionista-0-piezas.cjs');

const { X, K, P, S, h, dispHead, dispNote, semanales, disponibilidad, form, LUNES, rueda } = N;
const board = X.board('Nutricionista · disponibilidad');

// --- Mi disponibilidad ----------------------------------------------------------------------------------------------------------------
// The weekly blocks sorted by day, each opening «Editar horario»; «Nuevo horario» ends the content (the code keeps it in the footer).
const lista = disponibilidad([dispNote(), semanales(), P.btn('Nuevo horario', { href: N.N.nuevo })]);
// Loading: the note stays over the shape of the list card (its label and three blocks).
const boneBlock = () => h('div', 'display:flex;align-items:center;gap:12px;padding:14px', S.bone(32, 16), h('span', 'flex:1;display:flex;flex-direction:column;gap:7px', S.bone('42%', 16), S.bone('74%', 12)));
const cargando = disponibilidad([dispNote(), P.card([h('div', 'padding:14px 14px 6px', S.bone(190, 12)), [boneBlock(), boneBlock(), boneBlock()].map((b) => [X.raya(0), b])], 'overflow:hidden', { 'data-c': 'cargando', role: 'status', 'aria-label': 'Cargando horarios' })]);
// The list failed: QueryFailure alone under the title (no note, no button).
const error = disponibilidad([K.falla('No pudimos cargar tus horarios.')]);
// No blocks yet: the state card in the middle of the space under the title.
const vacia = disponibilidad([h('div', 'flex:1'), P.card(S.empty({ fig: 'side.png', title: 'Aún no publicaste horarios', text: 'Publica un rango y las clientas podrán reservar su evaluación.', action: P.btn('Nuevo horario', { href: N.N.nuevo }) }), 'padding:0 16px 12px'), h('div', 'flex:1')]);

// --- Nuevo / Editar horario -------------------------------------------------------------------------------------------------------------
// Nothing chosen yet: «Elegir» in both hours, today chosen as the start, the sentence about turnos, «Guardar» unavailable.
const nuevo = form({ branch: null, off: true });
// One branch only: «Sucursal» names it, with no pills to choose.
const unaSucursal = form({ branch: 'una', off: true });
// Editing a block with bookings: what it makes, how many are booked, and that those stay; «Eliminar horario» ends it.
const editar = form(LUNES);
// Refused (the server's word for it): NoticeRow under the cards, «Guardar» still on to try again.
const MIE = { day: 2, branch: 0, start: '16:00', end: '18:00', turnos: '2 turnos de 45 min' };
const rechazado = form({ ...MIE, notice: 'Se superpone con otro de tus horarios.' });

// --- Rueda de hora --------------------------------------------------------------------------------------------------------------------
const H = (list, struck = []) => list.map((t) => [t === null ? null : String(t), struck.includes(t)]);
// «Hora de fin» while editing Lunes: 13:00, four hours and five turnos.
const fin = form({ ...LUNES, over: rueda({ name: 'Hora de fin', time: '13:00', line: '4 h · 5 turnos de 45 min', hours: H([11, 12, 13, 14, 15]), minutes: H([null, null, '00', '15', '30']) }) });
// «Hora de inicio» of a new block: it opens on 9:00, every quarter from 6:00.
const inicio = form({ branch: null, off: true, over: rueda({ name: 'Hora de inicio', time: '9:00', line: 'Cada 15 minutos, de 6:00 a 22:00', hours: H([7, 8, 9, 10, 11]), minutes: H([null, null, '00', '15', '30']) }) });
// «Hora de fin» after a 9:00 start, at its earliest (9:45): the hours and quarters before it are struck through.
const tachadas = form({ day: 0, branch: 0, start: '9:00', end: null, off: true,
  over: rueda({ name: 'Hora de fin', time: '9:45', line: '45 min · 1 turno de 45 min', hours: H([7, 8, 9, 10, 11], [7, 8]), minutes: H(['15', '30', '45', null, null], ['15', '30']) }) });

// --- Hojas ---------------------------------------------------------------------------------------------------------------------------
// BlockChangeSheet: the bookings that stay, the date it takes effect. Applying a change is the sheet's solid answer; removing the
// block ends it, so it takes the Destructivo outline (rule 22).
const hoja = (title, from, action) => S.sheet({ title, body: [S.para('Las 2 evaluaciones ya reservadas se mantienen.'), S.para(from)], actions: [action, P.link('Volver', { href: N.N.editar })] });
const aplicar = form({ ...LUNES, end: '12:00', turnos: '4 turnos de 45 min · 2 ya tienen reserva', over: hoja('¿Aplicar el cambio?', 'Aplicar desde el vie 27 nov.', P.btn('Aplicar cambio', { href: N.N.disp })) });
const quitar = form({ ...LUNES, over: hoja('¿Quitar este horario?', 'Quitar desde el vie 27 nov.', P.btn('Quitar horario', { kind: 'danger', href: N.N.disp })) });

module.exports = [
  board(N.N.disp, 'N05 · Mi disponibilidad · con horarios', lista),
  board('E-N05a.dc.html', 'N05a · Mi disponibilidad · cargando (la nota se queda)', cargando, ['EP-A-42']),
  board('E-N05b.dc.html', 'N05b · Mi disponibilidad · no se pudo cargar', error, ['EP-A-43']),
  board('E-N06.dc.html', 'N06 · Mi disponibilidad · sin horarios', vacia),
  board(N.N.nuevo, 'N07 · Nuevo horario · vacío', nuevo),
  board('E-N07a.dc.html', 'N07a · Nuevo horario · una sola sucursal (igual al editar)', unaSucursal, ['EP-A-44']),
  board('E-N07b.dc.html', 'N07b · Nuevo horario · guardado rechazado («Se superpone…»; igual los demás motivos)', rechazado, ['EP-A-48']),
  board(N.N.editar, 'N08 · Editar horario · con reservas', editar),
  board('E-N09.dc.html', 'N09 · Rueda de hora · hora de fin', fin),
  board('E-N09a.dc.html', 'N09a · Rueda de hora · hora de inicio', inicio, ['EP-A-45']),
  board('E-N09b.dc.html', 'N09b · Rueda de hora · hora de fin con filas tachadas', tachadas, ['EP-A-46']),
  board('E-N10.dc.html', 'N10 · Editar horario · ¿aplicar el cambio?', aplicar),
  board('E-N10a.dc.html', 'N10a · Editar horario · ¿quitar este horario?', quitar, ['EP-A-47']),
];
