// Detalle de clase: the boards that already existed (C04–C04r), redrawn. The foot follows session-detail-screen.tsx and its footers
// (own-booking-footer.tsx, booking-off-footer.tsx, frozen-booking-footer.tsx, weekly-cap-footer.tsx, footer-notice.tsx).
const K = require('./21-detalle-0-piezas.cjs');
const { P, S, h, detalle, reservar, apagado, espera, reservada, estado, aviso, tabs, screen } = K;
const board = K.board('Detalle de clase');

// --- Cargando y error: the header says «Clase» until the class is known ---
const cargando = screen({ tabs, on: 1, gap: 10, body: [P.title('Clase', { back: 'Reservar', href: K.L.reservar }), h('div', { style: 'display:flex;flex-direction:column;gap:10px', role: 'status', 'aria-label': 'Cargando clase' }, S.boneHero(176), S.boneList(3))] });
const error = screen({ tabs, on: 1, gap: 10, body: [P.title('Clase', { back: 'Reservar', href: K.L.reservar }), S.error({ icon: 'alert', text: 'No pudimos cargar la clase.', retry: 'Reintentar', retryKind: 'solid' })] });

const puede = detalle({ foot: reservar() });
const llena = detalle({ full: true, foot: espera() });
// Without a plan, with none left, or with a payment pending the week's count is unknown, so its notice is absent.
const sinPlan = detalle({ week: null, foot: [estado('lock', 'Necesitas un plan activo'), P.btn('Ver planes')] });
const sinClases = detalle({ week: null, foot: apagado('No te quedan clases en tu plan.', 'Comprar un plan') });
const enRevision = detalle({ week: null, foot: apagado('Tu pago está en revisión. Podrás reservar cuando el estudio lo confirme.', 'Ver estado del pago') });
const rechazado = (o = {}) => detalle({ week: null, foot: apagado('No pudimos confirmar tu pago.', o.busy ? 'Preparando…' : 'Subir otro comprobante', { error: o.error }) });
const enLista = (over) => detalle({ full: true, foot: estado('check', 'Ya estás en la lista de espera.'), over });
// The code keeps «Te avisamos si se libera un lugar» in the facts although the waitlist already closed (audit row 22): the code wins.
const listaCerrada = detalle({ day: 'Viernes 27 de noviembre', full: true, foot: estado(null, 'Falta poco para la clase, así que la lista de espera ya cerró.') });
const comprobando = detalle({ week: null, foot: apagado() });
// A frozen day: the class on a white card, no cancellation row, no week notice (FrozenBookingFooter).
const congelado = detalle({ quiet: true, cancel: null, week: null, foot: [estado(null, 'Tu plan está congelado del mar 1 al jue 3 dic.'), ...apagado('Podrás reservar desde el vie 4 dic.', 'Elegir otro día', { label: 'No disponible durante el congelamiento', href: K.L.reservar })] });
const errorAlReservar = detalle({ foot: [aviso('Ya tienes una reserva a esa hora.'), ...reservar()] });
const yaReservada = detalle({ places: '4 de 12 libres', week: 'Te quedan 2 clases esta semana', foot: reservada() });
const otraReserva = detalle({ foot: apagado('Ya tienes Reformer Pilates a las 11:00 ese día. Cancélala antes si prefieres esta.', 'Ver esa reserva', { href: K.L.reservas }) });
const semanaUsada = detalle({ week: null, foot: [aviso('Ya usaste tus clases de esta semana.'), ...apagado('Podrás reservar de nuevo desde el lun 7 dic.')] });
// After joining the waitlist the app offers the notifications sheet over the detail (after a booking it shows over Mis reservas: audit row 25).
const permiso = enLista(S.sheet({ icon: 'bell', center: true, title: 'No te pierdas ninguna clase', text: 'Te avisamos antes de cada clase y cuando haya novedades sobre tus reservas, tu plan o tus pagos.', actions: [P.btn('Activar notificaciones'), P.link('Ahora no', { href: 'C04g-detalle-en-lista-de-espera.dc.html' })] }));

module.exports = [
  board('C04-detalle-clase.dc.html', 'C04 · Detalle de clase · puede reservar', puede),
  board('C04a-detalle-cargando-error.dc.html', 'C04a · Detalle · cargando', cargando),
  board('C04a2-detalle-error.dc.html', 'C04a2 · Detalle · error al cargar', error),
  board('C04b-detalle-clase-llena.dc.html', 'C04b · Detalle · clase llena, lista de espera', llena),
  board('C04c-detalle-sin-plan.dc.html', 'C04c · Detalle · sin plan', sinPlan),
  board('C04d-detalle-sin-clases.dc.html', 'C04d · Detalle · sin clases en el plan', sinClases),
  board('C04e-detalle-pago-en-revision.dc.html', 'C04e · Detalle · pago en revisión', enRevision),
  board('C04f-detalle-pago-rechazado.dc.html', 'C04f · Detalle · pago rechazado', rechazado()),
  board('C04g-detalle-en-lista-de-espera.dc.html', 'C04g · Detalle · ya en la lista de espera', enLista()),
  board('C04h-detalle-lista-cerrada.dc.html', 'C04h · Detalle · lista de espera cerrada', listaCerrada),
  board('C04i-detalle-comprobando-pago.dc.html', 'C04i · Detalle · comprobando el pago', comprobando),
  board('C04j-detalle-dia-congelado.dc.html', 'C04j · Detalle · plan congelado ese día', congelado),
  board('C04k-detalle-error-al-reservar.dc.html', 'C04k · Detalle · error al reservar', errorAlReservar),
  board('C04n-detalle-permiso-notificaciones.dc.html', 'C04n · Detalle · hoja de notificaciones tras unirse a la lista de espera', permiso, ['CP-B-32']),
  board('C04p-detalle-ya-reservada.dc.html', 'C04p · Detalle · ya reservaste esta clase', yaReservada),
  board('C04q-detalle-otra-reserva-a-esa-hora.dc.html', 'C04q · Detalle · otra reserva a esa hora', otraReserva),
  board('C04r-detalle-clases-de-la-semana-usadas.dc.html', 'C04r · Detalle · ya usaste tus clases de la semana', semanaUsada),
];
Object.assign(module.exports, { rechazado });
