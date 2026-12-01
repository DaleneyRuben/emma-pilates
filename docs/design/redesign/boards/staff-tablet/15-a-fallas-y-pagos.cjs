// Staff tablet, batch 10b · equipment faults and the administrator's day (ET-A-37 … ET-A-42). Words and sample as the phone boards
// E-H06, E-H07 (staff-phone/50-horario-b-fallas.cjs), E-D01, E-D02a (00-referencia.cjs), E-D04 (60-admin-b-pago.cjs, and Mariana
// Peña's pending payment composed with that module's own pieces), E-D07 and E-D09 (60-admin-c-congelar.cjs, 05-referencia-c-gestion.cjs).
// H06T · the code has NO two-column Fallas: equipment-faults/equipment-faults-screen.tsx:66 stretches the list and a row pushes «Falla»
//   as its own screen (equipment-fault-screen.tsx:53, stretched too). The board draws the owner's list and detail anyway — an open
//   redesign decision — with Reformer 4 chosen and E-H07 beside it: one board for ET-A-37 and ET-A-38, as D16T draws Facturas and its
//   invoice together (the phone sample has a detail only for Reformer 4). The coordinator's five tabs, Horario open, as on the phone.
// D01T2 · administrator/home/administrator-home-screen.tsx:62 and :232 stretch Hoy (`screen: { paddingHorizontal: spacing.lg }`): the
//   main card, the tiles and «Facturas por subir» between the margins. The inventory says «mosaicos en una sola fila», but the code lays
//   the four tiles in TWO `styles.grid` rows of two (:168-207), so the board keeps two rows; the reference D01T is the owner's two columns.
// D02T, D04T · pending-payments-screen.tsx:45 and review-payment-screen.tsx:54 only stretch; a row pushes «Revisar pago». The boards
//   draw the reference D02aT's list and detail: D02T with Mariana Peña's payment chosen (ET-A-40), D04T with Sofía Guzmán's, the one
//   with discount and invoice of E-D04 (ET-A-41). The list keeps the main card; the panel's amount turns into a white card (rule 19).
// D07T · freezes-screen.tsx:22 only stretches and a row pushes «Revisar congelamiento» (whose own 560 column is D09T). The board draws
//   the list with Valeria Quiroga's request chosen and E-D09 beside it — an open decision (ET-A-42).
const Q = require('./15-0-piezas.cjs');
const A = require('../staff-phone/60-admin-0-piezas.cjs');

const { Y, P, fone, leer, marcar, enPanel, blanca, raizDividida } = Q;
const board = Y.board('Equipo en tablet · fallas, Hoy y pagos de la administradora');
const admin = P.TABS.admin;

// --- Fallas de equipos con la falla al lado -----------------------------------------------------------------------------------------
const [cabezaFallas, sucursal, selector, fallas] = fone('E-H06').kids;
const [cabezaFalla, ...falla] = fone('E-H07').kids;
const conFalla = raizDividida(Y.TABS.coordinator, 2, [cabezaFallas, sucursal, selector, marcar(fallas, 2)], [enPanel(cabezaFalla), ...falla], { over: Y.tabCount(4), coord: true });

// --- Hoy (estirado) -----------------------------------------------------------------------------------------------------------------
const [cabezaHoy, porConfirmar, mosaicos, facturas] = fone('E-D01').kids;
const hoy = Y.raiz({ tabs: admin, on: 0, gap: 14, body: [cabezaHoy, Y.ancha(porConfirmar), mosaicos, facturas] });

// --- Pagos pendientes con el pago al lado -----------------------------------------------------------------------------------------------
const [cabezaPagos, total, titulo, pagos] = fone('E-D02a').kids;
// In the panel the receipt's preview is shorter, so «Rechazar» ends the content above the tab bar (rule 27).
const revision = (kids) => { const [head, monto, ...rest] = kids; return [enPanel(head), blanca(monto), ...rest.map((k) => k.replace(A.papel(), A.papel(100, 84)))]; };
const mariana = leer(A.revisar(A.pendiente(A.PAGO.mariana))).kids;
const pagosCon = (n, kids) => raizDividida(admin, 0, [cabezaPagos, total, titulo, marcar(pagos, n)], revision(kids));

// --- Congelamientos con el pedido al lado ---------------------------------------------------------------------------------------------
const [cabezaCong, nota, porRevisar, pedidos, decididas, lista] = fone('E-D07').kids;
const [cabezaPedido, ...pedido] = fone('E-D09').kids;
const congelamientos = raizDividida(admin, 0, [cabezaCong, nota, porRevisar, marcar(pedidos, 1), decididas, lista], [enPanel(cabezaPedido), ...pedido.map(Y.ancha)]);

module.exports = [
  board('E-H06T-fallas-con-falla.dc.html', 'H06T · Fallas de equipos · abiertas, con la falla del Reformer 4 al lado (H06 + H07)', conFalla, ['ET-A-37', 'ET-A-38']),
  board('E-D01T2-hoy-estirado.dc.html', 'D01T2 · Hoy · administradora, estirado (mosaicos en dos filas, como el código)', hoy, ['ET-A-39']),
  board('E-D02T-pagos-pendientes.dc.html', 'D02T · Pagos pendientes · con pagos, el de Mariana al lado', pagosCon(1, mariana), ['ET-A-40']),
  board('E-D04T-revisar-pago.dc.html', 'D04T · Revisar pago · con descuento y factura (Sofía elegida en Pagos pendientes)', pagosCon(2, fone('E-D04').kids), ['ET-A-41']),
  board('E-D07T-congelamientos.dc.html', 'D07T · Congelamientos · con un pedido, el de Valeria al lado', congelamientos, ['ET-A-42']),
];
