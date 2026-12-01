// Staff tablet, batch 10 · Horario for each role and the invoices to upload (ET-A-31 … ET-A-35). Words and sample as the phone boards
// E-H01 (05-referencia-c-gestion.cjs), E-H02 and E-H03 (50-horario-a-dias.cjs), E-D16 and E-D19 (65-admin-a-facturas.cjs).
// Horario · the code has NO two-column Horario: schedule/schedule-screen.tsx:63 stretches the phone layout and its rows open nothing
//   (schedule-class-card.tsx:19). The reference H01T draws the owner's list and detail anyway; these boards follow it for each role
//   (rules 31 and 32): the week, the day's classes with the chosen one filled and what the role does on the left, that class's
//   CapacitySummary and facts (assistant-session-detail-screen.tsx:215-240) on the right — an open redesign decision.
//   H01T2 · the assistant (ET-A-31) with the full 09:00 Reformer Pilates chosen (H01T itself shows 11:00 Cadillac).
//   H02T · the administrator (ET-A-32, role-tabs.tsx:296): «Cancelar una clase» on top, the branch line (she sees both branches) with
//   the week, the read-only note in the place of the assistant's button.
//   H03T · the coordinator (ET-A-33, role-tabs.tsx:337): the same plus «Fallas de equipos · 2 abiertas», her five tabs.
// D16T · the code has NO two-column Facturas either: invoices/invoices-screen.tsx:45 and :121 stretch the list and a row pushes
//   «Factura del pago» (:94; invoice-screen.tsx:67, stretched too). The board draws the list with Valeria Quiroga's payment chosen and
//   its invoice to issue on the right (one board for ET-A-34 and ET-A-35, as C02T draws search and file together).
const Z = require('./10-0-piezas.cjs');
const H = require('../staff-phone/50-horario-0-piezas.cjs');

const { Y, P, fone, dentro, titulo2, elegir, delDia, claseAlLado } = Z;
const board = Y.board('Equipo en tablet · horario y facturas');
const F = { horario: 'E-H01T2-horario-clase-completa.dc.html', admin: 'E-H02T-horario-administradora.dc.html', coord: 'E-H03T-horario-coordinadora.dc.html' };

// --- Horario ---------------------------------------------------------------------------------------------------------------------------
const lado = (on) => claseAlLado(on);
const asistente = Y.raiz({ tabs: Y.TABS.assistant, on: 2, deco: 'none', body: Y.dividida(
  [Y.head('Asistente · Achumani', 'Horario'), H.semana(), P.sec('4 clases hoy'), delDia(1, F.horario), Y.hueco(), H.reservar()], lado(1)) });
// The branch line and the week share one white card; in the 344 pt panel its sides and gaps narrow so each day keeps 44 pt.
const semanaCon = () => H.semanaCon().replace('padding:4px 8px 10px', 'padding:4px 4px 10px').replace('grid-template-columns:repeat(7,minmax(0,1fr));gap:4px', 'grid-template-columns:repeat(7,minmax(0,1fr));gap:2px');
const lectura = (role, href) => Y.dividida([Y.head(role === 'admin' ? 'Administradora' : 'Coordinadora', 'Horario'), H.soloLectura(role), semanaCon(), P.sec('4 clases hoy'), delDia(2, href), H.lectura()], lado(2));
const admin = Y.raiz({ tabs: P.TABS.admin, on: 2, deco: 'none', body: lectura('admin', F.admin) });
const coord = Y.barraCoord(Y.raiz({ tabs: Y.TABS.coordinator, on: 2, deco: 'none', over: Y.tabCount(4), body: lectura('coord', F.coord) }));

// --- Facturas ----------------------------------------------------------------------------------------------------------------------------
const [cabeza, pestanas, lista, nota] = fone('E-D16').kids;
let n = 0;
const elegida = lista.slice(0, lista.indexOf('>') + 1) + dentro(lista).map((k) => (k.startsWith('<a ') && (n += 1) === 1 ? elegir(k) : k)).join('') + '</div>';
const facturas = Y.raiz({ tabs: P.TABS.admin, on: 0, deco: 'none', body: Y.dividida([cabeza, pestanas, elegida, nota], [titulo2('Factura del pago'), ...fone('E-D19').kids.slice(1).map(Y.ancha)]) });

module.exports = [
  board(F.horario, 'H01T2 · Horario · asistente, día con clases, la clase completa elegida al lado', asistente, ['ET-A-31']),
  board(F.admin, 'H02T · Horario · administradora, con «Cancelar una clase» y la clase elegida al lado', admin, ['ET-A-32']),
  board(F.coord, 'H03T · Horario · coordinadora, con «Fallas de equipos» y la clase elegida al lado', coord, ['ET-A-33']),
  board('E-D16T-facturas-con-factura.dc.html', 'D16T · Facturas por subir con la factura del pago elegido al lado, por emitir (D16 + D19)', facturas, ['ET-A-34', 'ET-A-35']),
];
