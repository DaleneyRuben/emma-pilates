// «Mis reservas» · Próximas in its states (bookings-screen.tsx, booking-card.tsx `useBookingAction`, next-booking-hero.tsx,
// free-places.ts): loading, error, empty, inside the cancellation window, window unknown, only a waitlist place, the places
// of the next class, and the refusals of cancelling and of leaving the waitlist.
const K = require('./25-mis-reservas-0-piezas.cjs');
const { P, S, L, R, h, page, next, nextRef, bk, linked, waitRow, after, bookMore, std } = K;
const board = K.board('Mis reservas · próximas');

// --- Cargando, error y vacío --------------------------------------------
const cargando = page(h('div', { style: 'display:flex;flex-direction:column;gap:10px', role: 'status', 'aria-label': 'Cargando reservas', 'data-c': 'cargando' }, S.boneHero(212), S.bone(96, 18, 8, 'margin-top:6px'), S.boneList(2)));
const error = page(S.error({ icon: 'alert', text: 'No pudimos cargar tus reservas.', retry: 'Reintentar', retryKind: 'solid' }));
const vacio = page(S.empty({ fig: 'side.png', title: 'Aún no tienes reservas', text: 'Cuando reserves una clase, aparecerá aquí.', action: P.btn('Reservar una clase', { href: L.reservar }) }));

// --- Dentro de la ventana de cancelación --------------------------------
// Inside the window a booking offers «Reprogramar» instead of «Cancelar reserva», and its detail is the time range and what is left.
// The window is 2 h 30 and it is 09:41: both of today's bookings start before 12:11.
const inWindow = (range) => `${range} · faltan menos de 2 h 30`;
const hoy = () => next({ day: 'hoy', hour: '11:00', name: 'Reformer Pilates', lines: [['clock', inWindow('11:00 – 11:50')]], action: 'Reprogramar', href: L.reprogramar });
const luego = linked(bk('Hoy · 12:00', 'Mat Pilates', '', { sub: inWindow('12:00 – 12:50') }), 'Reprogramar', L.reprogramar);
const ventana = page([hoy(), after([luego, R.mie])], { failure: 'Ya no se puede cancelar: falta menos que la ventana de cancelación.' });

// --- Plazo de cancelación aún desconocido -------------------------------
// Until the studio's rule arrives a booking offers neither action: the main card has no link and no «Cancelas gratis hasta…».
const sinPlazo = page([next({ day: 'mañana', hour: '10:00' }), after([R.mie, R.vie]), bookMore()]);

// --- Solo un lugar en lista de espera -----------------------------------
// A waitlist place is never the main card (`nextBookedClass`): the list holds the one row, with its state label and its action.
const soloEspera = page([P.rows([waitRow()]), bookMore()]);
const conEspera = page([nextRef(), after([R.mie, waitRow()])]);

// --- Lugares de la próxima clase ----------------------------------------
// The code's own words for the places left in the next class (freePlacesLabel), as a line of the main card.
const lugares = (places) => page([nextRef({ day: 'mar 1', places, note: 'Cancelas gratis hasta el mar 1 dic a las 06:30.' }), after([R.mie, R.vie]), bookMore()]);

// --- Rechazos -----------------------------------------------------------
const falloCancelar = page(std({ more: false }), { failure: 'No pudimos cancelar la reserva. Inténtalo de nuevo.' });
const falloSalir = page([nextRef(), after([waitRow()])], { failure: 'No pudimos sacarte de la lista de espera. Inténtalo de nuevo.' });

module.exports = [
  board('C05a-mis-reservas-cargando-error.dc.html', 'C05a · Mis reservas · cargando', cargando),
  board('C05a2-mis-reservas-error.dc.html', 'C05a2 · Mis reservas · error al cargar', error),
  board('C05b-mis-reservas-vacio.dc.html', 'C05b · Mis reservas · vacío', vacio),
  board('C05i-mis-reservas-dentro-de-la-ventana.dc.html', 'C05i · Mis reservas · dentro de la ventana de cancelación y error · «Próxima · hoy»', ventana, ['CP-B-43']),
  board('C05k-mis-reservas-plazo-desconocido.dc.html', 'C05k · Mis reservas · plazo de cancelación aún desconocido, sin acción · «Próxima · mañana»', sinPlazo, ['CP-B-40']),
  board('C05l-mis-reservas-solo-lista-de-espera.dc.html', 'C05l · Mis reservas · solo un lugar en lista de espera', soloEspera, ['CP-B-41']),
  board('C05l2-mis-reservas-con-lista-de-espera.dc.html', 'C05l2 · Mis reservas · una reserva y un lugar en lista de espera', conEspera),
  board('C05m-mis-reservas-ultimo-lugar.dc.html', 'C05m · Mis reservas · próxima clase con «Último lugar» · «Próxima · mar 1»', lugares('Último lugar'), ['CP-B-42', 'CP-B-43']),
  board('C05m2-mis-reservas-clase-llena.dc.html', 'C05m2 · Mis reservas · próxima clase con «Clase llena»', lugares('Clase llena'), ['CP-B-42']),
  board('C05o-mis-reservas-error-al-cancelar.dc.html', 'C05o · Mis reservas · no se pudo cancelar', falloCancelar, ['CP-B-45']),
  board('C05o2-mis-reservas-error-al-salir-de-la-lista.dc.html', 'C05o2 · Mis reservas · no se pudo salir de la lista de espera', falloSalir, ['CP-B-46']),
];
