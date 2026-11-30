// The trainer's «Mi agenda» in its other states: today all cancelled with the fold open, a day with a folded cancellation,
// another day of the week, a day and a today without classes, and the notice after saving attendance.
// Copy: apps/staff-mobile/src/trainer/trainer-agenda-screen.tsx, agenda-day.tsx, agenda-cancellations.ts, ui/class-day-cards.tsx.
const K = require('./15-instructora-0-piezas.cjs');

const { P, S, h, X, HERO, DIA, clase, cancelada, pliegue, agenda, proxima } = K;
const board = X.board('Instructora · Mi agenda');

// --- Cancelled classes ------------------------------------------------------------------------------------------------------------------
// FIX-042: cancelled classes stay in place, muted, each with its cause. When every class of the day is cancelled the heading
// says «sin clases», no class is «Próxima», and the strip counts the day as «—». Open, the rows come in a card of their own
// above the fold; with different causes the fold says only how many («4 canceladas»).
const todoCancelado = agenda({ counts: { 0: '—' }, body: [P.sec('Hoy · sin clases'),
  P.rows([cancelada('08:00', 'Mat Pilates', 'Cancelada por el estudio'), cancelada('09:00', 'Reformer Pilates', 'Cancelada por el estudio'), cancelada('11:00', 'Cadillac', 'Serie en pausa'), cancelada('18:00', 'Mat Pilates', 'Cancelada · mínimo no alcanzado')]),
  pliegue('4 canceladas', true)] });
// One cause folds with its tail: «1 cancelada por el estudio» (or «1 cancelada en pausa», «1 cancelada por mínimo»).
const unaCancelada = agenda({ day: 3, body: [P.sec('Lunes · 3 clases'), P.rows([clase('08:00', 'Mat Pilates', '2 de 8'), clase('11:00', 'Cadillac', '1 de 8'), clase('18:00', 'Mat Pilates', '0 de 8')]), pliegue('1 cancelada por el estudio', false)] });

// --- Another day ------------------------------------------------------------------------------------------------------------------------
// Another day keeps rows only (no next-class card) and its heading names the weekday.
const otroDia = agenda({ day: 1, body: [P.sec('Sábado · 2 clases'), P.rows([clase('09:00', 'Reformer Pilates', '6 de 8'), clase('10:00', 'Mat Pilates', '0 de 8', 'E-I09.dc.html')])] });

// --- Without classes ----------------------------------------------------------------------------------------------------------------------
// StateScreen in the list's flow: the calendar state on the white card. Another day adds the note and the way back to today;
// today says only that there are none.
const sinClases = (title, o = {}) => P.card(S.empty({ fig: 'side.png', title, text: o.text, action: o.action }), 'padding:0 16px 8px');
const diaSinClases = agenda({ day: 2, body: [sinClases('El domingo 29 no tienes clases', { text: 'Elige otro día de la semana o vuelve a tus clases de hoy.', action: P.btn('Ver mis clases de hoy', { kind: 'outline', href: K.I.agenda }) })] });
const hoySinClases = agenda({ counts: { 0: '—' }, body: [sinClases('Hoy no tienes clases')] });

// --- Attendance saved -----------------------------------------------------------------------------------------------------------------------
// Owner, 2026-11-28: saving the attendance returns to Mi agenda, which says so in the brand toast over the tab bar. At 09:41 the
// 08:00 class is over, so the next one is 11:00 Cadillac and the rest follow as rows.
// The toast floats 16 above the tab bar; the day's rows are spaced so it sits between two rows rather than across one.
const guardada = agenda({ gap: 12, hero: proxima({ ...HERO.cad11, pad: '20px 20px 20px' }), body: [P.sec('Hoy · 4 clases'), P.rows([DIA.m08, DIA.r09, DIA.m18])], over: K.toast('Asistencia guardada') });

module.exports = [
  board('E-I02.dc.html', 'I02 · Mi agenda · hoy todo cancelado (pliegue abierto, motivos distintos)', todoCancelado, ['EP-A-25']),
  board('E-I02a.dc.html', 'I02a · Mi agenda · una cancelada plegada («1 cancelada por el estudio»; igual «1 cancelada en pausa»)', unaCancelada, ['EP-A-25']),
  board('E-I03.dc.html', 'I03 · Mi agenda · otro día de la semana', otroDia),
  board('E-I04.dc.html', 'I04 · Mi agenda · día sin clases', diaSinClases),
  board('E-I04a.dc.html', 'I04a · Mi agenda · hoy sin clases', hoySinClases, ['EP-A-23']),
  board('E-I08.dc.html', 'I08 · Mi agenda · aviso «Asistencia guardada»', guardada, ['EP-A-24']),
];
