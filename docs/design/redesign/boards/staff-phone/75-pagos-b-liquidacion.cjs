// A statement opened from «Historial» (profile/pay-statement-screen.tsx, pay-statement-card.tsx PaymentStrip, pay-ledger.ts
// totalStateLine, pay-groups.ts, pay-group-rows.tsx, statement-gate.tsx). Its header is the way back to «Mis pagos», the capsule
// («Periodo en curso» while it runs, «Liquidación» after) and the period; the total and its state are the main card; the strip says
// where the money stands; the proportions bar and one row per concept follow, with the hint only for classes or evaluations.
// It stays over the role's tab bar (not a task route). Groups are [label, note, amount, value] with the code's notes: «36 × Bs 65»
// when every line pays the same, «2 clientas nuevas», the line's own detail for a lone line («Sueldo mensual»), none for «Base».
const Y = require('./75-pagos-0-piezas.cjs');
const { M, board, liquidacion, marco, soloVolver, FRANJA, CLASES, A, I, S, P } = Y;

const P1 = Y.dias('dom 1 nov – mar 17 nov');
const ANDREA = [['Clases dictadas', '17 × Bs 65', 'Bs 1.105', 1105], ['Canceladas por mínimo', '2 × Bs 25', 'Bs 50', 50], ['Comisiones de primer plan', '2 clientas nuevas', 'Bs 76,50', 76.5]];
const andrea = (o) => liquidacion('trainer', { back: 'E-M01a.dc.html', period: P1, amount: 'Bs 1.231,50', groups: ANDREA, hint: CLASES, href: 'E-M07a.dc.html', ...o });

// Daniela's October, paid with its receipt: the strip carries the thumbnail, «Ver comprobante» and the arrow.
const pagada = liquidacion('trainer', { back: M.pagos, period: 'Octubre 2026', amount: 'Bs 2.340', state: 'Aprobada · pagada el lun 2 nov', strip: FRANJA.paid('lun 2 nov', '#'),
  groups: [['Clases dictadas', '36 × Bs 65', 'Bs 2.340', 2340]], hint: CLASES, href: M.dia });
// Ana's November, running: «Periodo en curso», the coordinator's approval day (seven days after it ends), no hint.
const enCurso = liquidacion('coordinator', { back: M.ana, eyebrow: 'Periodo en curso', period: 'Noviembre 2026', amount: 'Bs 3.050', state: 'En curso · se aprueba desde el mar 8 dic', strip: FRANJA.open(),
  groups: [['Base', null, 'Bs 3.000', 3000], ['Clientas nuevas', '1 clienta nueva', 'Bs 50', 50]], href: '#' });
// Andrea's days of November, closed and not approved yet; then paid, by an amount other than the total.
const cerrada = andrea({ state: 'Cerrada · por aprobar', strip: FRANJA.closed() });
const otroMonto = andrea({ back: 'E-M01d.dc.html', state: 'Aprobada · pagada el mié 18 nov · te pagamos Bs 1.250', strip: FRANJA.paid('mié 18 nov') });
// Gabriela's October, approved and unpaid: one concept, «Evaluaciones», and the hint that names them.
const porPagar = liquidacion('nutritionist', { back: M.gabriela, period: 'Octubre 2026', amount: 'Bs 700', state: 'Aprobada · por pagar', strip: FRANJA.unpaid(),
  groups: [['Evaluaciones', '14 × Bs 50', 'Bs 700', 700]], hint: 'Toca un grupo para ver cada evaluación con su fecha.', href: '#' });
// Ana's October as E-D31 pays it: base, two new clients and the renewal bonus; no hint.
const coordinadora = liquidacion('coordinator', { back: M.ana, period: 'Octubre 2026', amount: 'Bs 3.500', state: 'Aprobada · por pagar', strip: FRANJA.unpaid(),
  groups: [['Base', null, 'Bs 3.000', 3000], ['Clientas nuevas', '2 clientas nuevas', 'Bs 100', 100], ['Bono', 'Bono de renovación', 'Bs 400', 400]], href: '#' });
// Lorena's October: a month's salary is one concept, «Base», with its line's detail; no hint. Her bar stays on Perfil.
const asistente = liquidacion('assistant', { back: M.lorena, period: 'Octubre 2026', amount: 'Bs 2.800', state: 'Aprobada · pagada el lun 2 nov', strip: FRANJA.paid('lun 2 nov', '#'),
  groups: [['Base', 'Sueldo mensual', 'Bs 2.800', 2800]], href: '#' });
// A kind of line this app does not know still counts, as «Otros» with its line's detail, so the rows add up to the total.
const otros = liquidacion('assistant', { back: M.lorena, eyebrow: 'Periodo en curso', period: 'Noviembre 2026', amount: 'Bs 2.920', state: 'En curso · se aprueba desde el mar 1 dic', strip: FRANJA.open(),
  groups: [['Base', 'Sueldo mensual', 'Bs 2.800', 2800], ['Otros', 'Horas extra', 'Bs 120', 120]], href: '#' });

// StatementGate: only the way back over the failure, or over the gone statement (StateScreen on the ground, its one action).
const ida = marco('trainer', { deco: 'none', body: [soloVolver('Mis pagos', M.pagos),
  S.empty({ fig: 'side.png', title: 'Esta liquidación ya no está', text: 'Puede que administración la haya vuelto a calcular.', action: P.btn('Volver a Mis pagos', { href: M.pagos }) })] });
const error = marco('trainer', { deco: 'none', body: [soloVolver('Mis pagos', M.pagos), I.falla('No pudimos cargar la liquidación.')] });

const DA = 'dato de este tablero:';
const AND = `${DA} administración liquidó a Andrea Suárez del dom 1 nov al mar 17 nov`;
module.exports = [
  board(M.liq, 'M06 · Liquidación · pagada con comprobante: franja con miniatura y flecha (octubre de Daniela)', pagada, ['EP-C-147']),
  board('E-M06a.dc.html', 'M06a · Liquidación · periodo en curso, con su día de aprobación (noviembre de Ana Méndez)', enCurso, ['EP-C-144']),
  board('E-M06b.dc.html', `M06b · Liquidación · cerrada, sin aprobar (${AND})`, cerrada, ['EP-C-145']),
  board('E-M06c.dc.html', 'M06c · Liquidación · aprobada, sin pagar · nutricionista: «Evaluaciones» y su pista (octubre de Gabriela Rojas)', porPagar, ['EP-C-146', 'EP-C-149']),
  board('E-M06d.dc.html', `M06d · Liquidación · pagada por un monto distinto del total (${AND}; le pagaron Bs 1.250 el mié 18 nov)`, otroMonto, ['EP-C-148']),
  board('E-M06e.dc.html', 'M06e · Liquidación · coordinadora: base, clientas nuevas y bono, sin pista (octubre de Ana Méndez)', coordinadora, ['EP-C-150']),
  board('E-M06f.dc.html', 'M06f · Liquidación · asistente: sueldo mensual, un solo concepto sin pista (octubre de Lorena Choque)', asistente, ['EP-C-151']),
  board('E-M06g.dc.html', `M06g · Liquidación · concepto de un tipo que la app no conoce: «Otros» (${DA} Lorena tiene Bs 120 de horas extra en noviembre)`, otros, ['EP-C-152']),
  board('E-M06h.dc.html', `M06h · Liquidación · ya no está (${DA} administración volvió a calcular la liquidación que Daniela abrió)`, ida, ['EP-C-156']),
  board('E-M06i.dc.html', 'M06i · Liquidación · no se pudo cargar (Daniela)', error, ['EP-C-164']),
];
