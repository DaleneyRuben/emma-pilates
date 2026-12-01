// «Mis pagos» for each role and each summary the code can lead with (profile/staff-pay-screen.tsx, pay-ledger.ts paySummary and
// statusLine, pay-summary-card.tsx, pay-history.tsx, other-payments.tsx, receipt-viewer.tsx). The summary leads in this order: what
// is owed, the open period, a closed period, the last payment. On 27 Nov every person has an open November, so the closed periods
// and the last payment need data of their own: those boards say so in their title. A period other than a whole month is named by
// its days («dom 1 nov – mar 17 nov»): administration can draft any period, and the monthly draft then leaves that person alone.
const Y = require('./75-pagos-0-piezas.cjs');
const { M, board, pagos, resumen, mes, otro, vacio, sinVer, visorRecibo, P } = Y;

// --- the people as they are today --------------------------------------------------------------------------------------------------
const ANA_OTROS = [otro('Bs 150,50', 'jue 15 oct', '#')];
// Ana (E-D31): October approved and unpaid, November running, her QR flagged.
const ana = pagos('coordinator', { summary: resumen('Por cobrar', 'Bs 3.500', 'Liquidación de octubre 2026, ya aprobada. Falta el pago.'),
  history: [mes('Noviembre 2026', 'En curso · puede cambiar', 'Bs 3.050', 'E-M06a.dc.html'), mes('Octubre 2026', 'Aprobada · por pagar', 'Bs 3.500', 'E-M06e.dc.html'), mes('Septiembre 2026', 'Pagado el jue 1 oct', 'Bs 3.050')],
  others: ANA_OTROS, qr: 'Tiene un problema', qrHref: M.qrMal });
// Gabriela (E-D31): October approved and unpaid, November running.
const gabriela = pagos('nutritionist', { summary: resumen('Por cobrar', 'Bs 700', 'Liquidación de octubre 2026, ya aprobada. Falta el pago.'),
  history: [mes('Noviembre 2026', 'En curso · puede cambiar', 'Bs 550'), mes('Octubre 2026', 'Aprobada · por pagar', 'Bs 700', 'E-M06c.dc.html')] });
// Lorena from Perfil («Historial de pagos»): a month's salary counts no work, so the note is the bare sentence.
const lorena = pagos('assistant', { summary: resumen('En curso · Noviembre 2026', 'Bs 2.800', 'Puede cambiar hasta que administración lo apruebe.'),
  history: [mes('Noviembre 2026', 'En curso · puede cambiar', 'Bs 2.800'), mes('Octubre 2026', 'Pagado el lun 2 nov', 'Bs 2.800', 'E-M06f.dc.html'), mes('Septiembre 2026', 'Pagado el jue 1 oct', 'Bs 2.800')] });

// --- empty: no statement and no payment --------------------------------------------------------------------------------------------
// The trainer's sentence names her classes and offers her agenda; the coordinator has neither. A newcomer has no QR yet.
const nuevaInstructora = pagos('trainer', { summary: vacio('Aquí verás cada mes lo que te corresponde por tus clases y lo que se te pagó.', P.btn('Ver mi agenda', { href: M.agenda })), qr: 'Sin subir', qrHref: M.sinQr });
const nuevaCoordinadora = pagos('coordinator', { summary: vacio('Aquí verás cada mes lo que te corresponde y lo que se te pagó.'), qr: 'Sin subir', qrHref: M.sinQr });

// --- a closed period: still to approve, or waiting for its approval day -------------------------------------------------------------
const OCT_ANDREA = mes('Octubre 2026', 'Pagado el lun 2 nov', 'Bs 1.625');
const SEP_ANDREA = mes('Septiembre 2026', 'Pagado el jue 1 oct', 'Bs 1.560');
const P1 = 'dom 1 nov – mar 17 nov';
const porAprobar = pagos('trainer', { summary: resumen(`Por aprobar · ${P1}`, 'Bs 1.231,50', 'Ya cerró. Falta que administración la apruebe.'),
  history: [mes(P1, 'Cerrada · por aprobar', 'Bs 1.231,50', 'E-M06b.dc.html'), OCT_ANDREA, SEP_ANDREA] });
// Only the coordinator's period waits after it ends (seven days for her renewal bonus).
const P2 = 'dom 1 nov – mar 24 nov';
const esperaDia = pagos('coordinator', { summary: resumen(`Por aprobar · ${P2}`, 'Bs 3.050', 'Ya cerró. Administración la aprueba desde el mié 2 dic.'),
  history: [mes(P2, 'Cerrada · se aprueba desde el mié 2 dic', 'Bs 3.050'), mes('Octubre 2026', 'Pagado el jue 26 nov', 'Bs 3.500'), mes('Septiembre 2026', 'Pagado el jue 1 oct', 'Bs 3.050')],
  others: ANA_OTROS, qr: 'Tiene un problema', qrHref: M.qrMal });

// --- what is owed: two statements ------------------------------------------------------------------------------------------------
const dosPorCobrar = pagos('coordinator', { summary: resumen('Por cobrar', 'Bs 6.550', '2 liquidaciones aprobadas. Falta el pago.'),
  history: [mes('Noviembre 2026', 'En curso · puede cambiar', 'Bs 3.050', 'E-M06a.dc.html'), mes('Octubre 2026', 'Aprobada · por pagar', 'Bs 3.500', 'E-M06e.dc.html'), mes('Septiembre 2026', 'Aprobada · por pagar', 'Bs 3.050')],
  others: ANA_OTROS, qr: 'Tiene un problema', qrHref: M.qrMal });

// --- the last payment ----------------------------------------------------------------------------------------------------------------
// With its receipt the card carries «Ver comprobante»; it opens the viewer (or says it could not, under the card).
const ultimo = (error) => pagos('trainer', { summary: resumen('Último pago · mié 18 nov', 'Bs 1.231,50', `Liquidación del ${P1}.`, { receipt: M.visor }), error: error && sinVer(),
  history: [mes(P1, 'Pagado el mié 18 nov', 'Bs 1.231,50', 'E-M06d.dc.html'), OCT_ANDREA, SEP_ANDREA] });
// A payment with no statement after the paid ones: the card says who recorded it, «Otros pagos» lists it, inert without a receipt.
const aMano = pagos('trainer', { summary: resumen('Último pago · jue 26 nov', 'Bs 150,50', 'Pago registrado por administración. Sin comprobante adjunto.'),
  history: [mes(P1, 'Pagado el mié 18 nov', 'Bs 1.231,50', 'E-M06d.dc.html'), OCT_ANDREA], others: [otro('Bs 150,50', 'jue 26 nov', false)] });
// No statement at all: the list is titled «Pagos».
const soloPagos = pagos('assistant', { summary: resumen('Último pago · lun 2 nov', 'Bs 2.800', 'Pago registrado por administración. Sin comprobante adjunto.'),
  others: [otro('Bs 2.800', 'lun 2 nov', false), otro('Bs 2.800', 'jue 1 oct', false)], othersTitle: 'Pagos' });

// --- the nutritionist's open period counts her evaluations ---------------------------------------------------------------------------
const nutriEnCurso = pagos('nutritionist', { summary: resumen('En curso · Noviembre 2026', 'Bs 550', '11 evaluaciones hasta hoy · puede cambiar hasta que administración lo apruebe.'),
  history: [mes('Noviembre 2026', 'En curso · puede cambiar', 'Bs 550'), mes('Octubre 2026', 'Pagado el jue 26 nov', 'Bs 700')] });

// --- a paid statement whose payment is no longer in her list (voided since): «Pagado» with no day -----------------------------------
const anulado = pagos('trainer', { summary: resumen('En curso · Noviembre 2026', 'Bs 1.950', '30 clases dictadas hasta hoy · puede cambiar hasta que administración lo apruebe.'),
  history: [mes('Noviembre 2026', 'En curso · puede cambiar', 'Bs 1.950'), mes('Octubre 2026', 'Pagado el lun 2 nov', 'Bs 2.340', M.liq), mes('Septiembre 2026', 'Pagado', 'Bs 2.210')] });

const DA = 'dato de este tablero:';
module.exports = [
  board(M.ana, 'M02 · Mis pagos · coordinadora: por cobrar, «Otros pagos» y su QR con problema al final (Ana Méndez)', ana, ['EP-C-140', 'EP-C-141']),
  board(M.gabriela, 'M03 · Mis pagos · por cobrar (nutricionista, Gabriela Rojas)', gabriela),
  board(M.nueva, `M04 · Mis pagos · vacío (instructora; ${DA} una instructora nueva, sin pagos ni QR)`, nuevaInstructora),
  board('E-M04a.dc.html', `M04a · Mis pagos · vacío (coordinadora): sin botón de agenda, con la fila del QR (${DA} una coordinadora nueva, sin pagos ni QR)`, nuevaCoordinadora, ['EP-C-142']),
  board(M.lorena, 'M05 · Mis pagos · asistente, desde Perfil: periodo abierto de un sueldo (Lorena Choque)', lorena, ['EP-C-136']),
  board('E-M01a.dc.html', `M01a · Mis pagos · periodo terminado, esperando aprobación (${DA} administración liquidó a Andrea Suárez del dom 1 nov al mar 17 nov)`, porAprobar, ['EP-C-131']),
  board('E-M01b.dc.html', `M01b · Mis pagos · periodo terminado, aún no llega el día de aprobación (${DA} la liquidación de Ana cerró el mar 24 nov y su octubre se pagó el jue 26 nov)`, esperaDia, ['EP-C-132']),
  board('E-M01c.dc.html', `M01c · Mis pagos · varias liquidaciones aprobadas sin pagar (${DA} el septiembre de Ana tampoco se pagó)`, dosPorCobrar, ['EP-C-133']),
  board('E-M01d.dc.html', `M01d · Mis pagos · último pago con comprobante: «Ver comprobante» en la tarjeta (${DA} Andrea, liquidada del dom 1 nov al mar 17 nov, cobró el mié 18 nov)`, ultimo(), ['EP-C-134']),
  board('E-M01e.dc.html', `M01e · Mis pagos · último pago sin liquidación (${DA} como M01d, más un pago a mano de Bs 150,50 el jue 26 nov)`, aMano, ['EP-C-135']),
  board('E-M01f.dc.html', `M01f · Mis pagos · periodo abierto de la nutricionista (${DA} el octubre de Gabriela se pagó el jue 26 nov)`, nutriEnCurso, ['EP-C-137']),
  board('E-M01g.dc.html', `M01g · Mis pagos · pagos sin ninguna liquidación: lista «Pagos» (${DA} a Lorena le pagaron a mano, sin liquidaciones)`, soloPagos, ['EP-C-138']),
  board('E-M01h.dc.html', `M01h · Mis pagos · fila pagada cuyo pago ya no está en la lista: «Pagado» (${DA} el pago de septiembre de Daniela se anuló después)`, anulado, ['EP-C-139']),
  board(M.visor, `M01i · Mis pagos · comprobante abierto (${DA} como M01d)`, visorRecibo('Pago del mié 18 nov', 'E-M01d.dc.html'), ['EP-C-143']),
  board('E-M01j.dc.html', `M01j · Mis pagos · no se pudo mostrar el comprobante (${DA} como M01d)`, ultimo(true), ['EP-C-143']),
];
