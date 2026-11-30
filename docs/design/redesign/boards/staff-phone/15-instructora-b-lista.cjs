// The class's list and attendance in their other states: who is coming before the class, attendance taken before the start,
// reopened after saving, the save error, the class without bookings (before and once started) and the list that failed to load.
// Copy: apps/staff-mobile/src/trainer/trainer-roster-screen.tsx, roster-block.tsx, roster-rows.tsx.
const K = require('./15-instructora-0-piezas.cjs');

const { P, S, h, tx, X, I, bloque, viene, MAT, CAD, marcas, cabeza, reportar, lista, aviso, falla } = K;
const board = X.board('Instructora · lista de la clase');
const guardar = (on) => P.btn('Guardar asistencia', on ? { href: 'E-I08.dc.html' } : { kind: 'off' });
const centro = (text, style = 'compacto') => tx(style, text, 'text-align:center');
// EmptyState «Sin reservas» on its white card: the illustration, the title and the sentence; the code offers no action here.
const sinReservas = () => P.card(S.empty({ fig: 'side.png', title: 'Sin reservas', text: 'No hay reservas para esta clase.' }), 'padding:0 16px 4px');

// --- Before the class: who is coming ------------------------------------------------------------------------------------------------
// Over an hour before, the eyebrow gives the start; the block lists day, branch, places and the new clients. A first class
// carries the note «Primera clase: explícale el método» and the list's one solid label, «Nueva». The list's own label
// («Quién viene · 3 clientas») is the screen's title, as E-I06 makes «Asistencia» its title.
const quienViene = lista({ title: 'Quién viene · 3 clientas',
  block: bloque({ kind: 'Cadillac', ey: 'Empieza a las 11:00', title: '11:00 · Cadillac', detail: 'vie 27 nov · Achumani · 3 de 8 lugares · 1 clienta nueva' }),
  list: P.rows([viene('MP', 'Mariana Peña', '9.ª clase'), viene('PM', 'Paola Méndez', 'Primera clase: explícale el método', true), viene('SG', 'Sofía Guzmán', '7.ª clase')]),
  end: [P.btn('Tomar asistencia', { href: 'E-I07.dc.html' }), reportar()] });

// «Tomar asistencia» before the start: the marks can be taken, «Guardar asistencia» waits for the class and says why under it.
const antes = lista({ title: 'Asistencia', block: bloque({ kind: 'Cadillac', ey: 'Empieza a las 11:00', title: '11:00 · Cadillac', marked: 'Marcadas 1 de 3' }),
  list: marcas(CAD, [0]), end: [centro('Falta marcar a 2 clientas.'), h('div', 'display:flex;flex-direction:column;gap:6px', guardar(false), centro('Podrás guardar la asistencia cuando empiece la clase.', 'secundario')), reportar()] });

// --- After saving ------------------------------------------------------------------------------------------------------------------------
// Reopened once saved (owner, 2026-11-28): the saved marks are back, all marked, and «Guardar asistencia» is available again.
const reabierta = lista({ title: 'Asistencia', block: bloque({ ey: 'Terminó a las 08:50', title: '08:00 · Mat Pilates', marked: 'Marcadas 4 de 4' }),
  list: marcas(MAT, [0, 0, 1, 0]), end: [guardar(true), reportar()] });
// The save failed: NoticeRow under the list, «Guardar asistencia» still there to try again.
const errorAlGuardar = lista({ title: 'Asistencia', block: bloque({ ey: 'Terminó a las 08:50', title: '08:00 · Mat Pilates', marked: 'Marcadas 4 de 4' }),
  list: marcas(MAT, [0, 0, 1, 0]), end: [aviso('No pudimos guardar la asistencia.'), guardar(true), reportar()] });

// --- Without bookings --------------------------------------------------------------------------------------------------------------------
// Before the start there is nothing to take: no list and no «Tomar asistencia», only the empty state and the fault link.
const vacia = lista({ title: 'Quién viene', block: bloque({ ey: 'Empieza a las 10:00', title: '10:00 · Mat Pilates', detail: 'sáb 28 nov · Achumani · 0 de 8 lugares' }), list: sinReservas(), end: [reportar()] });
// Once started (here already over: the 07:00 class at 09:41) the screen takes attendance: «Marcadas 0 de 0» and «Guardar
// asistencia» unavailable, with no reason under it.
const vaciaEnCurso = lista({ title: 'Asistencia', block: bloque({ ey: 'Terminó a las 07:50', title: '07:00 · Mat Pilates', marked: 'Marcadas 0 de 0' }), list: sinReservas(), end: [guardar(false), reportar()] });

// --- Failed to load ------------------------------------------------------------------------------------------------------------------------
// QueryFailure alone: the code draws no header and no block over it (the tab bar stays, so Agenda is the way back).
const errorCarga = lista({ block: falla('No pudimos cargar la lista de asistencia.') }).replace('data-c="pantalla"', 'data-c="pantalla" data-sin-encabezado="1"');

module.exports = [
  board(I.quien, 'I05 · Lista de la clase · quién viene', quienViene),
  board('E-I05a.dc.html', 'I05a · Lista de la clase · no se pudo cargar', errorCarga, ['EP-A-26']),
  board('E-I07.dc.html', 'I07 · Tomar asistencia · antes de empezar', antes),
  board('E-I06a.dc.html', 'I06a · Tomar asistencia · reabierta después de guardar', reabierta, ['EP-A-27']),
  board('E-I06b.dc.html', 'I06b · Tomar asistencia · no se pudo guardar', errorAlGuardar, ['EP-A-29']),
  board('E-I09.dc.html', 'I09 · Lista de la clase · sin reservas', vacia),
  board('E-I09a.dc.html', 'I09a · Tomar asistencia · clase sin reservas, ya terminada', vaciaEnCurso, ['EP-A-28']),
];
