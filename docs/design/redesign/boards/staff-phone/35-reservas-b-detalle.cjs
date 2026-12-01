// «Detalle de clase» for a client (assistant-session-detail-screen.tsx, capacity-summary.tsx): the class as the main card with its
// free places, the trainer, branch and time, then the foot the code pins (drawn at the end of the content, rule 27) in each state.
// The banner's tail is the classes she can still book; with none it reads «0 clases disponibles», as the code builds it.
const Z = require('./35-reservas-0-piezas.cjs');

const { X, P, para, detalle, centro, aviso, DESCUENTA, HOY18, SAB08, LUCIA24 } = Z;
const board = X.board('Reservas · detalle de clase');

// Lucía can book today's 18:00: what it takes from her plan and «Reservar para Lucía».
const puede = detalle({ who: LUCIA24(), cls: HOY18, foot: [centro(DESCUENTA), P.btn('Reservar para Lucía', { href: Z.N.reservas })] });
// Saturday's 08:00 Reformer is full: «Completa», two waiting, the promise and «Anotarla en la lista de espera».
const llena = detalle({ who: LUCIA24(), cls: SAB08, foot: [centro('Si se libera un lugar, le avisamos a Lucía.'), P.btn('Anotarla en la lista de espera', { href: '#' })] });
// Natalia Cruz has no classes to book (reached from her empty «Reservas»): the button waits, says why, and offers «Registrar pago».
const sinClases = detalle({ who: para('NC', 'Natalia Cruz', { detail: '0 clases disponibles' }), cls: HOY18, foot: [P.btn('Reservar para Natalia', { kind: 'off' }), centro('La clienta no tiene clases disponibles en su plan.'), P.link('Registrar pago')] });
// Sofía Guzmán has used this week's classes: the API's refusal in NoticeRow above the line and the button, which stay.
const rechazo = detalle({ who: para('SG', 'Sofía Guzmán', { detail: '6 clases disponibles' }), cls: HOY18, foot: [aviso('Ya usaste tus clases de esta semana.'), centro(DESCUENTA), P.btn('Reservar para Sofía', { href: '#' })] });
// Lucía already holds Monday's 09:00: the foot is one line, no button.
const yaReservada = detalle({ who: LUCIA24(), cls: { when: 'Lunes 30 de noviembre · 09:00', type: 'Mat Pilates', free: 4, range: '09:00 – 09:50' }, foot: [centro('La clienta ya tiene esta clase reservada.')] });
// She joined Saturday's waitlist: three waiting now, one line, no button.
const enEspera = detalle({ who: LUCIA24(), cls: { ...SAB08, waiting: 3 }, foot: [centro('La clienta ya está en la lista de espera.')] });
// Another refusal in the same place: Carolina Vega's freeze (lun 30 nov – sáb 5 dic, E-C09) covers Tuesday. The other texts of
// that notice (bookingProblems and the fallback) take this same drawing.
const otroRechazo = detalle({ who: para('CV', 'Carolina Vega', { detail: '5 clases disponibles' }), cls: { when: 'Martes 1 de diciembre · 09:00', type: 'Mat Pilates', free: 6, range: '09:00 – 09:50' },
  foot: [aviso('Tu plan está congelado hasta el sáb 5 dic.'), centro(DESCUENTA), P.btn('Reservar para Carolina', { href: '#' })] });

module.exports = [
  board('E-R03.dc.html', 'R03 · Detalle de clase · puede reservar', puede),
  board('E-R03a.dc.html', 'R03a · Detalle de clase · ya tiene esta clase reservada', yaReservada, ['EP-B-35']),
  board('E-R04.dc.html', 'R04 · Detalle de clase · llena, lista de espera', llena),
  board('E-R04a.dc.html', 'R04a · Detalle de clase · ya está en la lista de espera', enEspera, ['EP-B-36']),
  board('E-R05.dc.html', 'R05 · Detalle de clase · sin clases disponibles', sinClases),
  board('E-R06.dc.html', 'R06 · Detalle de clase · la API no deja reservar', rechazo),
  board('E-R06a.dc.html', 'R06a · Detalle de clase · otro rechazo (plan congelado)', otroRechazo, ['EP-B-37']),
];
