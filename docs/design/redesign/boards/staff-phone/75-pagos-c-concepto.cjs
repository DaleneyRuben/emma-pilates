// One concept of a statement by day (profile/pay-group-screen.tsx, pay-line-days.ts, pay-groups.ts groupSummary). The header is the
// way back to «Liquidación», the period's capsule, the concept and its sum («36 clases × Bs 65 = Bs 2.340.»; «… en total.» when the
// lines pay different amounts or are not counted by unit). Each day is a white strip with its count and sum, then its classes as
// the staff class row: the hour, the class, «Sucursal · N clientas» (with «, N extra») and the amount where the places go. A line
// that names no class (a commission, or a line drafted before lines carried their class) is an undated row; identical class
// lines join into one row with their count.
const Y = require('./75-pagos-0-piezas.cjs');
const { M, board, concepto, dia, sinFecha } = Y;

const P1 = Y.dias('dom 1 nov – mar 17 nov');
// Daniela's October: her first two days of classes at Achumani (as her Friday on I01), every class at Bs 65.
const porDia = concepto('trainer', { period: 'Octubre 2026', label: 'Clases dictadas', sum: '36 clases × Bs 65 = Bs 2.340.', body: [
  ...dia('jueves 1 oct', '2 · Bs 130', [['08:00', 'Mat Pilates', 'Achumani · 5 clientas', 'Bs 65'], ['18:00', 'Mat Pilates', 'Achumani · 6 clientas', 'Bs 65']]),
  ...dia('viernes 2 oct', '4 · Bs 260', [['08:00', 'Mat Pilates', 'Achumani · 4 clientas', 'Bs 65'], ['09:00', 'Reformer Pilates', 'Achumani · 8 clientas', 'Bs 65'],
    ['11:00', 'Cadillac', 'Achumani · 3 clientas', 'Bs 65'], ['18:00', 'Mat Pilates', 'Achumani · 5 clientas', 'Bs 65']])] });
// Andrea's two classes cancelled for their minimum, drafted without their class: one row with its count.
const sinClase = concepto('trainer', { back: 'E-M06b.dc.html', period: P1, label: 'Canceladas por mínimo', sum: '2 clases × Bs 25 = Bs 50. Se te pagan aunque no se llegue al mínimo.',
  body: [sinFecha([['Mínimo no alcanzado', '2 × Bs 25', 'Bs 50']])] });
// Andrea's commissions: one row per client (never joined), the plan and the share as its note; the sum has no units.
const comisiones = concepto('trainer', { back: 'E-M06b.dc.html', period: P1, label: 'Comisiones de primer plan', sum: 'Bs 76,50 en total.',
  body: [sinFecha([['Carla Mendoza', 'Paquete de 4 clases · 10 % de Bs 289', 'Bs 28,90'], ['Natalia Cruz', 'Paquete de 8 clases · 10 % de Bs 476', 'Bs 47,60']])] });
// Camila's November at Norte with students beyond those the class pays for: the line adds «, N extra» and its amount grows.
const extra = concepto('trainer', { back: '#', period: 'Noviembre 2026', label: 'Clases dictadas', sum: '22 clases · Bs 1.470 en total.', body: [
  ...dia('lunes 2 nov', '2 · Bs 150', [['08:00', 'Reformer Pilates', 'Norte · 6 clientas, 2 extra', 'Bs 85'], ['19:00', 'Mat Pilates', 'Norte · 4 clientas', 'Bs 65']]),
  ...dia('martes 3 nov', '2 · Bs 140', [['08:00', 'Mat Pilates', 'Norte · 5 clientas, 1 extra', 'Bs 75'], ['18:00', 'Cadillac', 'Norte · 3 clientas', 'Bs 65']])] });

const DA = 'dato de este tablero:';
const AND = 'administración liquidó a Andrea Suárez del dom 1 nov al mar 17 nov';
module.exports = [
  board(M.dia, 'M07 · Liquidación · un concepto por día (clases de octubre de Daniela)', porDia),
  board('E-M07a.dc.html', `M07a · Liquidación · un concepto: líneas sin fecha unidas en una fila (${DA} ${AND}, con líneas que no dicen su clase)`, sinClase, ['EP-C-153']),
  board('E-M07b.dc.html', `M07b · Liquidación · un concepto: comisiones, una fila por clienta (${DA} ${AND})`, comisiones, ['EP-C-154']),
  board('E-M07c.dc.html', `M07c · Liquidación · un concepto: clase con clientas extra (${DA} la tarifa de Camila Rojas paga 4 clientas por clase y Bs 10 por cada extra)`, extra, ['EP-C-155']),
];
