// «Sueldos» and «Pagar sueldo» (administrator/salaries: salaries-screen.tsx, salary-format.ts, pay-salary-screen.tsx,
// pay-salary-rows.tsx, salary-sheets.tsx, use-salary-receipt.ts). Sueldos keeps the tab bar on Pagos: what is left to pay leads as
// the main card, the people to pay open their payment, «Más adelante» and «Pagado» are for reading. Paying is a task: who and the
// month on the header, «Vas a pagar» as the main card, the amount and the day with «Cambiar», the lines, the QR and the receipt,
// then «Marcar como pagado» (the one solid button, off with its reason until the receipt is up).
const Z = require('./65-admin-0-piezas.cjs');

const { X, N, P, h, tx, I, A, filas, ANA, GABRIELA, MAS_ADELANTE, PAGADO, porPagar, sueldos, cabezaSueldos, PERSONA, pagar, hojaMonto, hojaFecha, tareaPago, cabezaPago, toast2 } = Z;
const board = X.board('Administradora · sueldos');
const GR = PERSONA.gabriela;

// --- Sueldos ---------------------------------------------------------------------------------------------------------------------------
// October still to pay for Ana (her QR has a problem: said on her row) and Gabriela, as E-D01 counts them; then everyone's November.
const lista = sueldos([porPagar(2, 'Bs 4.200'), filas(null, [ANA, GABRIELA]), filas('Más adelante', MAS_ADELANTE), filas('Pagado', PAGADO)]);
const HOY_ANA = { ini: 'AM', name: 'Ana Méndez', detail: 'Pagado hoy', icon: 'check', amount: 'Bs 3.500' };
const HOY_GABRIELA = { ini: 'GR', name: 'Gabriela Rojas', detail: 'Pagado hoy', icon: 'check', amount: 'Bs 700' };
// Nothing to pay: «Todo al día» in the main card's place, then «Más adelante» and «Pagado» (both paid their October this morning).
const alDia = sueldos([A.alDia('No hay sueldos por pagar'), filas('Más adelante', MAS_ADELANTE), filas('Pagado', [HOY_ANA, HOY_GABRIELA, ...PAGADO])]);
// Back from paying Gabriela: Ana alone is left; drawn at the end of the list, where «Pagado hoy» heads «Pagado», with BrandToast.
const PAGADO_HOY = [HOY_GABRIELA, ...PAGADO];
const despues = A.Z.alFinal([filas('Más adelante', MAS_ADELANTE), filas('Pagado', PAGADO_HOY)], { tabs: A.tabs, on: 0, head: cabezaSueldos(), headH: 150, shift: 78,
  over: toast2('Pagaste Bs 700 a Gabriela', 'Le avisamos y ya lo ve en Mis pagos', 104) });

// --- Pagar sueldo ----------------------------------------------------------------------------------------------------------------------
// Gabriela Rojas's October: 14 evaluations, one a no-show (it is paid too).
const falta = pagar(GR);
const adjunto = pagar(GR, { receipt: 'ok' });
// The other roles: the assistant has no lines to open; the trainer counts her classes; the coordinator her new clients (Ana's QR has
// the problem Patricia reported, so the row says so). Lorena's and Camila's October were paid on lun 2 nov: on these two boards alone
// it is still to pay.
const asistente = pagar(PERSONA.lorena);
const instructora = pagar(PERSONA.camila);
const coordinadora = pagar(PERSONA.ana);
// No QR yet: «Sin subir» and no arrow (this board alone has Gabriela without one).
const sinQr = pagar(GR, { qr: 'Sin subir' });
// The amount sheet: the field prefilled with what she is owed; with a zero typed, «Usar este monto» is off and says why.
const monto = pagar(GR, { over: hojaMonto('700,00') });
const montoVacio = pagar(GR, { over: hojaMonto('0', true) });
// The day sheet: this month up to today; tapping a later day says it cannot be (the chosen day stays today).
const fecha = pagar(GR, { over: hojaFecha('Hoy, vie 27 nov') });
const futura = pagar(GR, { over: hojaFecha('El pago no puede tener una fecha futura.') });
// The receipt on its way: the moment the picker returns, then the photo uploading; its failure as SoftNote under the rows.
const preparando = pagar(GR, { receipt: 'preparing' });
const subiendo = pagar(GR, { receipt: 'uploading' });
const errorRecibo = pagar(GR, { notes: ['No pudimos subir el comprobante. Inténtalo de nuevo.'] });
// Paying failed: SoftNote under the rows, the receipt still attached and the button on.
const errorPago = pagar(GR, { receipt: 'ok', notes: ['No pudimos marcarlo como pagado. Inténtalo de nuevo.'] });
// The statement is no longer to pay (paid meanwhile): «Pagar sueldo» with EmptyState, no action. Loading it failed: QueryFailure.
const yaNo = tareaPago(cabezaPago(null, 'Pagar sueldo'), [A.vacio({ fig: 'side.png', size: 148, pad: '28px 8px', title: 'Este sueldo no está por pagar', text: 'Ya está pagado o todavía no se puede pagar. Míralo en Sueldos.' })]);
const errorCarga = tareaPago(cabezaPago(null, 'Pagar sueldo'), [I.falla('No pudimos cargar el sueldo.')]);

module.exports = [
  board(N.sueldos, 'D31 · Sueldos del personal · por pagar, más adelante y pagado', lista),
  board('E-D31a.dc.html', 'D31a · Sueldos del personal · todo al día (dato de este tablero: Ana y Gabriela cobraron hoy)', alDia, ['EP-C-61']),
  board(N.pagar, 'D32 · Pagar sueldo · falta el comprobante', falta),
  board(N.adjunto, 'D33 · Pagar sueldo · comprobante adjunto', adjunto),
  board('E-D32a.dc.html', 'D32a · Pagar sueldo · asistente (dato de este tablero: octubre de Lorena sin pagar)', asistente, ['EP-C-62']),
  board('E-D32b.dc.html', 'D32b · Pagar sueldo · instructora (dato de este tablero: octubre de Camila sin pagar)', instructora, ['EP-C-63']),
  board('E-D32c.dc.html', 'D32c · Pagar sueldo · coordinadora, con su QR con problema', coordinadora, ['EP-C-64', 'EP-C-65']),
  board('E-D32d.dc.html', 'D32d · Pagar sueldo · sin QR (dato de este tablero: Gabriela no subió su QR)', sinQr, ['EP-C-66']),
  board('E-D32e.dc.html', 'D32e · Pagar sueldo · hoja del monto', monto, ['EP-C-67']),
  board('E-D32f.dc.html', 'D32f · Pagar sueldo · monto en cero', montoVacio, ['EP-C-68']),
  board('E-D32g.dc.html', 'D32g · Pagar sueldo · hoja de la fecha', fecha, ['EP-C-69']),
  board('E-D32h.dc.html', 'D32h · Pagar sueldo · fecha futura', futura, ['EP-C-70']),
  board('E-D32i.dc.html', 'D32i · Pagar sueldo · preparando la foto', preparando, ['EP-C-71']),
  board('E-D32j.dc.html', 'D32j · Pagar sueldo · subiendo el comprobante', subiendo, ['EP-C-72']),
  board('E-D32k.dc.html', 'D32k · Pagar sueldo · no se pudo subir el comprobante', errorRecibo, ['EP-C-73']),
  board('E-D32l.dc.html', 'D32l · Pagar sueldo · no se pudo marcar como pagado', errorPago, ['EP-C-74']),
  board('E-D32l2.dc.html', 'D32l2 · Pagar sueldo · fecha futura', pagar(GR, { receipt: 'ok', notes: ['El pago no puede tener una fecha futura.'] }), ['EP-C-74']),
  board('E-D32l3.dc.html', 'D32l3 · Pagar sueldo · monto o fecha por revisar', pagar(GR, { receipt: 'ok', notes: ['Revisa el monto y la fecha del pago.'] }), ['EP-C-74']),
  board('E-D32l4.dc.html', 'D32l4 · Pagar sueldo · su mes sigue abierto', pagar(GR, { receipt: 'ok', notes: ['Este sueldo todavía no se puede pagar: su mes sigue abierto.'] }), ['EP-C-74']),
  board('E-D32l5.dc.html', 'D32l5 · Pagar sueldo · ya estaba pagado', pagar(GR, { receipt: 'ok', notes: ['Este sueldo ya estaba pagado. Vuelve a Sueldos para verlo.'] }), ['EP-C-74']),
  board('E-D32m.dc.html', 'D32m · Pagar sueldo · ya no está por pagar', yaNo, ['EP-C-75']),
  board('E-D32n.dc.html', 'D32n · Pagar sueldo · no se pudo cargar', errorCarga, ['EP-C-166']),
  board(N.pagado, 'D34 · Sueldos del personal · después de pagar (al final de la lista)', despues),
];
