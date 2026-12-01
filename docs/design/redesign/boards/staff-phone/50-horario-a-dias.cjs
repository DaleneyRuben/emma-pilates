// «Horario» for each role and day (schedule/schedule-screen.tsx, schedule-class-card.tsx, ui/class-day-cards.tsx): the administrator's
// and the coordinator's read-only week, another day, a day with cancellations folded or open, a day all cancelled and a day without
// classes. The tab root keeps its bar; the header stays fixed when the board is drawn scrolled.
const Z = require('./50-horario-0-piezas.cjs');

const { X, P, h, horario, alFinal, soloLectura, semanaCon, semana, proxima, clase, DO, HOY, dia, cancelada, pliegue, lectura, reservar, sinClases } = Z;
const board = X.board('Horario');

// --- Today at Achumani, read-only ---------------------------------------------------------------------------------------------------
// The administrator: «Cancelar una clase» on top, the branch line (she sees both branches), the week, the next class, the day and the
// read-only note in the place of the assistant's button. Drawn scrolled to its end so the note shows above the bar.
const admin = alFinal({ role: 'admin', shift: 0, body: [soloLectura('admin'), semanaCon(), proxima(), ...dia('4 clases hoy', HOY), lectura()] });
// The coordinator as it opens: her rows add «Fallas de equipos · 2 abiertas» (E-D01's two); the day goes on below the edge.
const coord = horario({ role: 'coord', body: [soloLectura('coord'), semanaCon(), proxima(), ...dia('4 clases hoy', HOY), lectura()] });

// --- Another day ----------------------------------------------------------------------------------------------------------------------
// Saturday at Achumani (E-R01d): no «Próxima» card, the heading with the full date and the count.
const SA = 'Andrea Suárez · 50 min';
const sabado = horario({ role: 'asistente', body: [semana(28), ...dia('Sábado 28 de noviembre · 4 clases', [clase('08:00', 'Reformer Pilates', `${SA} · 2 en espera`, 'Completa'), clase('09:00', 'Reformer Pilates', DO, '6 de 8'), clase('10:00', 'Mat Pilates', DO, '0 de 8'), clase('11:00', 'Mat Pilates', SA, '6 de 8')]), reservar()] });

// --- Cancellations ------------------------------------------------------------------------------------------------------------------
// Norte today, seen by the assistant with two branches: both classes were given (no «Próxima»), the minimum cancelled 09:00 and it
// folds under them as «1 cancelada por mínimo · Ver» (the tail follows the cause: «2 canceladas por mínimo» with two).
const CR = 'Camila Rojas · 50 min';
const norte = horario({ role: 'dos', body: [semanaCon('Norte'), ...dia('2 clases hoy', [clase('07:00', 'Reformer Pilates', CR, '6 de 8'), clase('08:00', 'Mat Pilates', CR, '5 de 8')]), pliegue('1 cancelada por mínimo', false), reservar()] });
// Sunday at Norte, seen by the coordinator: every class cancelled, so the title says so and heads the fold. Folded as it opens.
const TODAS = 'Todas las clases del dom 29 nov se cancelaron';
// Opened, the rows come in their own card under the title and the fold says «Ocultar»: drawn scrolled to its end, so the fold shows.
const domingo = (open) => (open ? alFinal : horario)({ role: 'coord', shift: open ? 18 : undefined, body: [soloLectura('coord'), semanaCon('Norte', 29), P.sec(TODAS),
  open && P.rows([cancelada('09:00', 'Reformer Pilates', 'Cancelada por el estudio'), cancelada('10:00', 'Mat Pilates', 'Cancelada por el estudio'), cancelada('11:00', 'Cadillac', 'Serie en pausa')]),
  pliegue('3 canceladas', open), lectura()].filter(Boolean) });

// --- Without classes ------------------------------------------------------------------------------------------------------------------
// Sunday at Achumani: StateScreen in the list's place; the assistant keeps «Reservar para una clienta».
const vacioAsistente = horario({ role: 'asistente', body: [semana(29), sinClases(), reservar()] });
// The coordinator: her rows on top, the branch, the week, the state and the read-only note instead of the button.
const vacioCoord = horario({ role: 'coord', gap: 8, body: [soloLectura('coord'), semanaCon('Achumani', 29), sinClases(true), lectura()] });

module.exports = [
  board('E-H01a.dc.html', 'H01a · Horario · otro día elegido', sabado, ['EP-B-56']),
  board('E-H01b.dc.html', 'H01b · Horario · clases del día y una cancelada por mínimo plegada (Norte)', norte, ['EP-B-57']),
  board('E-H02.dc.html', 'H02 · Horario · administradora (solo lectura), al final', admin),
  board('E-H03.dc.html', 'H03 · Horario · coordinadora (solo lectura), con fallas abiertas', coord),
  board('E-H04.dc.html', 'H04 · Horario · día todo cancelado (otro día, plegado)', domingo(false), ['EP-B-59']),
  board('E-H04a.dc.html', 'H04a · Horario · canceladas a la vista, causas distintas («3 canceladas» · Ocultar)', domingo(true), ['EP-B-58']),
  board('E-H05.dc.html', 'H05 · Horario · día sin clases', vacioAsistente),
  board('E-H05a.dc.html', 'H05a · Horario · día sin clases, solo lectura (coordinadora)', vacioCoord, ['EP-B-60']),
];
