// Staff tablet, batch 10 · booking and selling from a client's file (ET-A-25, ET-A-26, ET-A-27, ET-A-29). Words and sample as the
// phone boards E-R03 (35-reservas-b-detalle.cjs), E-R12 (35-reservas-c-reservas.cjs), E-P01 (40-cobros-a-registrar.cjs) and E-P06
// (40-cobros-b-hecho.cjs), read with `fone()`. All four are tasks: back control, no tab bar.
// R03T · assistant/assistant-session-detail-screen.tsx:211 — `CenteredCard maxWidth={640}`: who it is for, the class, its facts and
//   «Reservar para Lucía» in the 640 column; the back control stays on the page's edge.
// R12T · assistant/assistant-reschedule-screen.tsx:66 and :215 — stretched: one column of loose cards between the margins. Choosing
//   a class here only marks it for «Confirmar cambio» (no detail opens), so it stays one column.
// P01T · assistant/select-plan-screen.tsx:107 and :133-136 — the client banner, then the section title «Planes disponibles» and
//   `TabletGrid`: each plan its own white card (`styles.card`), two to a row, the last alone on the left.
// P06T · assistant/confirm-cash-payment-screen.tsx:191 — the outcome, the sale's facts and «Volver a Clientas» in `CenteredCard
//   maxWidth={520}`.
const Z = require('./10-0-piezas.cjs');

const { Y, P, fone, dentro, tareaCon } = Z;
const board = Y.board('Equipo en tablet · reservar y cobrar');

const columna = (file, w) => { const [head, ...body] = fone(file).kids; return tareaCon(head, Y.columna(w, body.map(Y.ancha), 12), { gap: 12 }); };
const [cabezaR12, ...reprogramar] = fone('E-R12').kids;
const [cabezaP01, cliente, planes] = fone('E-P01').kids;
const tarjetas = dentro(planes).filter((k) => k.startsWith('<a ')).map((row) => P.card(row, 'overflow:hidden;height:100%;box-sizing:border-box'));

module.exports = [
  board('E-R03T-detalle-de-clase.dc.html', 'R03T · Detalle de clase · puede reservar', columna('E-R03', 640), ['ET-A-25']),
  board('E-R12T-reprogramar-clase.dc.html', 'R12T · Reprogramar clase · lista de clases (estirado)', tareaCon(cabezaR12, reprogramar.map(Y.ancha), { gap: 12 }), ['ET-A-26']),
  board('E-P01T-elige-un-plan.dc.html', 'P01T · Elige un plan · planes disponibles en dos columnas', tareaCon(cabezaP01, [cliente, P.sec('Planes disponibles'), Y.grilla(tarjetas, 12)], { gap: 12 }), ['ET-A-27']),
  board('E-P06T-pago-registrado.dc.html', 'P06T · Pago registrado · efectivo', columna('E-P06', 520), ['ET-A-29']),
];
