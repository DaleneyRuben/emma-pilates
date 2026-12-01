// Staff tablet, batch 10b · the administrator's tasks (ET-A-44 … ET-A-53). Words and sample as the phone boards E-D12a, E-D14
// (60-admin-d-cancelar.cjs), E-D31, E-D32, E-D32c (65-admin-d-sueldos.cjs), E-D35, E-D36 (65-admin-e-qr.cjs), E-D23, E-D25
// (65-admin-c-ver-como.cjs), E-F18 and E-F19 (70-perfil-e-comentarios.cjs), read with `fone()`.
// D12aT · administrator/cancel-class-screen.tsx:59 stretches the phone layout: the filters, the next class and the day's list between the
//   margins (ET-A-44). A task: back control «Horario», no tab bar.
// D14T · cancel-session-screen.tsx:54 is its own stretched screen; the board draws it beside the list it was chosen from (D12a with the
//   18:00 Mat Pilates filled) — the owner's list and detail, an open decision (ET-A-45). Both are tasks: no tab bar.
// D31T, D32T · salaries/salaries-screen.tsx:69 and pay-salary-screen.tsx:244 only stretch; a row pushes «Pagar sueldo». The boards draw
//   Sueldos with the chosen person's payment beside it: Ana Méndez (E-D32c, the first «Por pagar» row, ET-A-46) and Gabriela Rojas
//   (E-D32, «Falta el comprobante», ET-A-47) — an open decision. Sueldos keeps its main card; the panel's «Vas a pagar» turns white.
// D35T, D36T · salary-lines-screen.tsx:15 and salary-payout-qr-screen.tsx:42 are pushed from «Pagar sueldo», stretched. The boards keep
//   «Pagar sueldo» as the list with «Evaluaciones» (ET-A-48) or «QR de cobro» (ET-A-49) chosen and that screen beside it, as M07T
//   does under a statement — an open decision. Tasks: no tab bar.
// D23T · impersonation/view-as-screen.tsx:173-178: the note, the team and the footnote in a centred column (`maxWidth: 600`, 560 of
//   text inside the scroller's padding); the back control on the page's edge (ET-A-50).
// D25T · navigation.tsx:120-133 and impersonation-frame.tsx: the strip runs the screen's whole width over Daniela's whole navigation
//   (her «Mi agenda» in its 560 column, her three tabs); on the tablet it clears a 24 pt status bar instead of the phone's notch (ET-A-51).
// F18T · comments/comments-screen.tsx:48 and comment-screen.tsx:119 only stretch; a row pushes «Comentario». The board draws the list
//   with Isabel Arce's comment chosen and E-F19 beside it: one board for ET-A-52 and ET-A-53 (E-F19 is that first comment), as D16T.
const Q = require('./15-0-piezas.cjs');
const V = require('../staff-phone/65-admin-0-piezas.cjs');

const { Y, P, fone, marcar, enPanel, blanca, raizDividida, tareaDividida, enColumna, abrir } = Q;
const board = Y.board('Equipo en tablet · tareas de la administradora');
const admin = P.TABS.admin;

// --- Cancelar una clase -----------------------------------------------------------------------------------------------------------------
const elegirClase = fone('E-D12a').kids;
const [cabezaCancelar, ...cancelar] = fone('E-D14').kids;
const [cabeza12, filtros, proxima, dia, lista12] = elegirClase;
// In the 344 pt panel the filters' sides and the days' gaps narrow so each day keeps 44 pt (as H02T's week).
const filtrosAngostos = filtros.replace('padding:6px 8px 12px', 'padding:6px 4px 12px').replace('grid-template-columns:repeat(7,minmax(0,1fr));gap:4px', 'grid-template-columns:repeat(7,minmax(0,1fr));gap:2px');
const confirmacion = tareaDividida([cabeza12, filtrosAngostos, proxima, dia, marcar(lista12, 1)], [enPanel(cabezaCancelar), ...cancelar]);

// --- Sueldos y pagar sueldo ----------------------------------------------------------------------------------------------------------------
const [cabezaSueldos, porPagar, filasPorPagar, masAdelante, pagado] = fone('E-D31').kids;
const pagar = (file) => { const [head, monto, ...rest] = fone(file).kids; return [enPanel(head), blanca(monto), ...rest]; };
const sueldos = (n, file) => raizDividida(admin, 0, [cabezaSueldos, porPagar, marcar(filasPorPagar, n), masAdelante, pagado], pagar(file));
// «Pagar sueldo» as the list: Gabriela's payment with one of its rows chosen, that row's screen beside it.
const [cabeza32, vas, montoFecha, filas32, pie32] = fone('E-D32').kids;
const bajoPago = (n, file) => { const [head, ...rest] = fone(file).kids; return tareaDividida([cabeza32, vas, montoFecha, marcar(filas32, n), pie32], [enPanel(head), ...rest]); };

// --- Ver la app como… y viendo como ------------------------------------------------------------------------------------------------------
const verComo = enColumna(fone('E-D23').kids, 560, 10);
// The strip on a tablet: the same strip under a 24 pt status bar (96 high instead of the phone's 112).
const FRANJA = 96;
const franja = V.franja('Daniela Ortiz', 'Instructora').replace(`min-height:${V.FRANJA}px;box-sizing:border-box;padding:52px`, `min-height:${FRANJA}px;box-sizing:border-box;padding:36px`);
const [suCabeza, ...suDia] = fone('E-D25').kids;
const viendo = Y.raiz({ tabs: Y.TABS.trainer, on: 0, gap: 12, top: FRANJA + 16, over: franja, body: [suCabeza, Y.columna(560, suDia.map(Y.ancha), 10)] });

// --- Comentarios con el comentario al lado ---------------------------------------------------------------------------------------------
const [cabezaCom, selector, resumen, comentarios] = fone('E-F18').kids;
const [cabezaUno, ...uno] = abrir('E-F19');
const conComentario = raizDividida(admin, 3, [cabezaCom, selector, resumen, marcar(comentarios, 1)], [enPanel(cabezaUno), ...uno]);

module.exports = [
  board('E-D12aT-cancelar-una-clase.dc.html', 'D12aT · Cancelar una clase · hoy, elegir clase (estirado)', Q.estirada(elegirClase), ['ET-A-44']),
  board('E-D14T-cancelar-clase.dc.html', 'D14T · Cancelar clase · motivo y confirmación, al lado de la clase elegida', confirmacion, ['ET-A-45']),
  board('E-D31T-sueldos.dc.html', 'D31T · Sueldos del personal · por pagar, más adelante y pagado, con el de Ana al lado', sueldos(1, 'E-D32c'), ['ET-A-46']),
  board('E-D32T-pagar-sueldo.dc.html', 'D32T · Pagar sueldo · falta el comprobante (Gabriela elegida en Sueldos)', sueldos(2, 'E-D32'), ['ET-A-47']),
  board('E-D35T-detalle-del-sueldo.dc.html', 'D35T · Detalle del sueldo · evaluaciones de Gabriela, al lado de Pagar sueldo', bajoPago(1, 'E-D35'), ['ET-A-48']),
  board('E-D36T-qr-de-cobro-del-personal.dc.html', 'D36T · QR de cobro del personal · QR guardado, al lado de Pagar sueldo', bajoPago(2, 'E-D36'), ['ET-A-49']),
  board('E-D23T-ver-la-app-como.dc.html', 'D23T · Ver la app como… · el equipo (columna de 560)', verComo, ['ET-A-50']),
  board('E-D25T-viendo-como.dc.html', 'D25T · Viendo como Daniela · franja a todo el ancho sobre su agenda', viendo, ['ET-A-51']),
  board('E-F18T-comentarios-con-comentario.dc.html', 'F18T · Comentarios · nuevos, con el de Isabel al lado (F18 + F19)', conComentario, ['ET-A-52', 'ET-A-53']),
];
