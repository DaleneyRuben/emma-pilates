// Staff tablet, batch 10 · the trainer (ET-A-8 … ET-A-10). Words and sample as the phone boards E-I01, E-I06 (00-referencia.cjs)
// and E-I10 (15-instructora-c-falla.cjs), read with `fone()`.
// I01T · trainer-agenda-screen.tsx:147 and :194 — the RootHeader on the page's edge, the next class, the week and the day in a centred
//   column of 560 (`tablet: { alignSelf: "center", maxWidth: 560 }`); the trainer's three tabs. Its two-column companion, with the
//   list of the chosen class beside it, is the reference board I01T «Mi agenda con la lista de la clase».
// I06T · trainer-roster-screen.tsx:140, :187 and :228-229 — the BackBar on the edge, the class block and the marks in the 560
//   column, and the footer («Falta marcar…», «Guardar asistencia», «Reportar una falla de equipo») in the same column; drawn at the
//   end of the content (rule 27). The roster keeps the tab bar, as on the phone board.
// I10T · report-fault-screen.tsx:86 and :262 — the BackBar with the branch on the edge, the form in the 560 column, «Enviar
//   reporte» and what it still needs at its end. A task: no tab bar.
const Z = require('./10-0-piezas.cjs');

const { Y, fone, agenda, tareaCon } = Z;
const board = Y.board('Equipo en tablet · instructora');

const [, ...dia] = fone('E-I01').kids;
const [cabezaLista, ...lista] = fone('E-I06').kids;
const asistencia = Y.raiz({ tabs: Y.TABS.trainer, on: 0, gap: 12, body: [cabezaLista, Y.columna(560, lista.map(Y.ancha), 10)] });
const [cabezaFalla, ...falla] = fone('E-I10').kids;

module.exports = [
  board('E-I01T-mi-agenda.dc.html', 'I01T · Mi agenda · hoy con próxima clase (columna de 560)', agenda(dia), ['ET-A-8']),
  board('E-I06T-tomar-asistencia.dc.html', 'I06T · Tomar asistencia · falta marcar, con «Guardar asistencia»', asistencia, ['ET-A-9']),
  board('E-I10T-reportar-una-falla.dc.html', 'I10T · Reportar una falla · por unidad, falta contar qué pasó', tareaCon(cabezaFalla, Y.columna(560, falla, 10), { gap: 12 }), ['ET-A-10']),
];
