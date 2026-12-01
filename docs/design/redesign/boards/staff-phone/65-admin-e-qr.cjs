// What «Pagar sueldo» opens (administrator/salaries: salary-lines-screen.tsx, salary-payout-qr-screen.tsx): the statement's lines
// and the person's QR to scan from the bank's app. Both are tasks (no tab bar) with her name on the header. The QR sits on a white
// card as a neutral block with the QR icon (never a code that could be scanned); «Avisar un problema» is an outline button (the
// screen has no solid one) and opens the sheet whose action is the solid «Avisar a Gabriela».
const Z = require('./65-admin-0-piezas.cjs');

const { X, N, P, S, h, tx, I, A, raya, linea, EVALUACIONES, tareaPago, cabezaPago, cabezaQr, qrGrande, hojaProblema, pie } = Z;
const board = X.board('Administradora · detalle y QR del sueldo');

// Gabriela's October lines, in the statement's order: the day and the client, «· no vino» where she missed it; each pays Bs 50.
const lineas = tareaPago(cabezaPago('Gabriela Rojas', 'Evaluaciones', 'Pagar sueldo', N.pagar), [P.card(EVALUACIONES.map(([d, c], i) => [i > 0 && raya(14), linea(`${d} · ${c}`, 'Bs 50')]), 'overflow:hidden', { 'data-c': 'lista' })]);

// Her QR as it shows: the photo in its white box, the line on how to use it, «Avisar un problema».
const qr = (over) => tareaPago(cabezaQr(), [qrGrande(), pie(P.btn('Avisar un problema', { kind: 'outline', href: 'E-D36a.dc.html' }))], over);
// The sheet: «Problema» (optional) with its example, the line on what she receives; sending failed, that line says so instead.
const hoja = qr(hojaProblema());
const errorHoja = qr(hojaProblema({ value: 'no se puede leer', failure: 'No pudimos avisar el problema. Inténtalo de nuevo.' }));
// Reported now (09:41): the note takes the QR's place, no footer, and BrandToast with who is told.
const avisado = tareaPago(cabezaQr(), [P.note('alert', S.esc('Avisaste que tiene un problema: «no se puede leer»'))], A.toast('Le avisamos a Gabriela para que suba uno nuevo.', 24));
// She has not uploaded one (this board alone): the note in its place, no footer. Loading it failed: QueryFailure.
const sinQr = tareaPago(cabezaQr(), [P.note('alert', S.esc('Gabriela todavía no subió su QR de cobro.'))]);
const errorCarga = tareaPago(cabezaQr(), [I.falla('No pudimos cargar el QR.')]);

module.exports = [
  board(N.lineas, 'D35 · Detalle del sueldo · evaluaciones de Gabriela', lineas, ['EP-C-76']),
  board(N.qr, 'D36 · QR de cobro del personal · QR visible', qr(), ['EP-C-77']),
  board('E-D36a.dc.html', 'D36a · QR de cobro del personal · avisar un problema', hoja, ['EP-C-78']),
  board('E-D36b.dc.html', 'D36b · QR de cobro del personal · no se pudo avisar', errorHoja, ['EP-C-79']),
  board('E-D36c.dc.html', 'D36c · QR de cobro del personal · problema avisado', avisado, ['EP-C-80']),
  board('E-D36d.dc.html', 'D36d · QR de cobro del personal · sin QR (dato de este tablero: Gabriela no subió su QR)', sinQr, ['EP-C-81']),
  board('E-D36e.dc.html', 'D36e · QR de cobro del personal · no se pudo cargar', errorCarga, ['EP-C-167']),
];
