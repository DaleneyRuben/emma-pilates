// The cash box: on the assistant's Caja tab the day without cash payments, the count in its other states (empty, matching, over,
// with a voided sale, opened anyway on a day without sales), the two confirmation sheets, the close failure, the summary (and
// closed meanwhile by someone else) and the load failure; from the administrator's Pagos the same screen as a task.
// Copy: apps/staff-mobile/src/cash-close/cash-close-screen.tsx, cash-close-form.tsx, cash-close-no-cash.tsx,
// cash-close-summary.tsx, cash-close-format.ts and ui/branch-chips.tsx.
const H = require('./25-hoy-y-caja-0-piezas.cjs');

const { X, K, P, S, caja, sucursales, conteo, ventas, cerrar, sinEfectivo, cerrada } = H;
const board = X.board('Asistente · caja');
// Norte holds no cash sale today: the no-cash boards are on it (an assistant of Norte, or the administrator choosing it).
const NORTE = 'Viernes 27 de noviembre · Norte';
const diferencia = (value, voided) => S.facts([['Esperado según los pagos', 'Bs 850'], voided && ['Ventas anuladas (efectivo en caja)', 'Bs 160'], ['Diferencia', value]].filter(Boolean));

// --- the count -------------------------------------------------------------------------------------------------------------------------
// Before she types: no expected amount, no difference, no note; «Cerrar caja» waits.
const vacia = caja({ body: [conteo(), ventas(), ...cerrar(true)] });
// Her count matches: «Cuadra», and no note to write.
const cuadra = caja({ body: [conteo('850'), diferencia('Cuadra'), ventas(), ...cerrar()] });
// She counts more than expected: «Sobra», and «Nota (opcional)» opens.
const sobra = caja({ body: [conteo('855,50'), diferencia('Sobra Bs 5,50'), ventas(undefined, ''), ...cerrar()] });
// A voided cash sale of the day stays in the drawer: its own line between the expected amount and the difference.
const anulada = caja({ body: [conteo('850'), diferencia('Cuadra', true), ventas(), ...cerrar()] });
// «Sí hay efectivo en la caja» on a day without cash sales: the count opens with its sentence for an empty day.
const sinVentas = caja({ where: NORTE, body: [conteo(), ventas('Todavía no hay ventas en efectivo hoy.'), ...cerrar(true)] });
// The close failed: NoticeRow under the cards; «Cerrar caja» stays on to try again.
const CONTADA = [conteo('840'), diferencia('Falta Bs 10'), ventas(undefined, 'Faltó cambio')];
// Drawn scrolled so the reminder under the button stays clear of the tab bar.
const fallo = caja({ scroll: 182, body: [...CONTADA, K.aviso('No pudimos cerrar la caja. Inténtalo de nuevo.'), ...cerrar()] });

// --- the confirmation sheets -------------------------------------------------------------------------------------------------------------
// ConfirmationSheet in the primary tone: closing is the sheet's solid answer, «Volver» goes back to the count.
const hoja = (note) => S.sheet({ title: '¿Cerrar la caja de hoy?', text: note, actions: [P.btn('Cerrar caja', { href: 'E-S07.dc.html' }), P.link('Volver')] });
const confirmar = caja({ body: [...CONTADA, ...cerrar()], over: hoja('Contaste Bs 840 en Achumani (falta efectivo). Un cierre no se puede deshacer.') });
const confirmarCero = caja({ where: NORTE, body: sinEfectivo(), over: hoja('Cerrarás la caja de Norte en Bs 0,00. Un cierre no se puede deshacer.') });

// --- closed, failed to load ----------------------------------------------------------------------------------------------------------------
const resumen = caja({ title: 'Caja', body: cerrada() });
// Someone else closed it meanwhile: the notice above the summary she now reads.
const yaCerrada = caja({ title: 'Caja', body: [K.aviso('La caja de hoy ya se cerró en esta sucursal.'), ...cerrada()] });
// The day could not be read: the title alone (no day nor branch to name) and QueryFailure.
const error = caja({ where: null, body: [K.falla('No pudimos cargar la caja de hoy.')] });

// --- from Pagos (administration) ------------------------------------------------------------------------------------------------------------
// A task: the way back to Pagos, the title with the day and branch under it, no tab bar; she holds every branch, so the branch card leads.
const adminSinEfectivo = caja({ admin: true, where: NORTE, body: [sucursales(1), ...sinEfectivo()] });
const adminConteo = caja({ admin: true, body: [sucursales(), conteo('840'), diferencia('Falta Bs 10'), ventas(undefined, ''), ...cerrar()] });
const adminResumen = caja({ admin: true, title: 'Caja', body: [sucursales(), ...cerrada({ done: 'Volver', admin: true })] });

module.exports = [
  board('E-S04.dc.html', 'S04 · Caja · sin pagos en efectivo (Norte)', caja({ where: NORTE, body: sinEfectivo() })),
  board('E-S05a.dc.html', 'S05a · Caja · conteo antes de escribir', vacia, ['EP-A-56']),
  board('E-S05b.dc.html', 'S05b · Caja · el conteo cuadra', cuadra, ['EP-A-57']),
  board('E-S05c.dc.html', 'S05c · Caja · sobra efectivo', sobra, ['EP-A-58']),
  board('E-S05d.dc.html', 'S05d · Caja · con una venta en efectivo anulada', anulada, ['EP-A-59']),
  board('E-S05e.dc.html', 'S05e · Caja · conteo en un día sin ventas en efectivo (Norte)', sinVentas, ['EP-A-60']),
  board('E-S05f.dc.html', 'S05f · Caja · no se pudo cerrar (igual «Solo puedes cerrar la caja de tus sucursales.»)', fallo, ['EP-A-62']),
  board('E-S06.dc.html', 'S06 · Caja · ¿cerrar la caja de hoy?', confirmar),
  board('E-S06a.dc.html', 'S06a · Caja · ¿cerrar la caja de hoy? en cero (Norte)', confirmarCero, ['EP-A-61']),
  board('E-S07.dc.html', 'S07 · Caja · cerrada', resumen),
  board('E-S07a.dc.html', 'S07a · Caja · otra persona la cerró mientras tanto', yaCerrada, ['EP-A-63']),
  board('E-S07b.dc.html', 'S07b · Caja · no se pudo cargar', error, ['EP-A-64']),
  board('E-S08.dc.html', 'S08 · Cerrar caja · desde Pagos (administración), sin efectivo (Norte)', adminSinEfectivo),
  board('E-S08a.dc.html', 'S08a · Cerrar caja · desde Pagos (administración), conteo', adminConteo, ['EP-A-65']),
  board('E-S08b.dc.html', 'S08b · Caja · cerrada, desde Pagos (administración)', adminResumen, ['EP-A-66']),
];
