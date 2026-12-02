// Client tablet, part 2 · Evaluación nutricional without appointments and without the offer, Notificaciones empty, Invita a una amiga
// without a paid plan, and the two states that replace a form (Cerrar mi cuenta, Envíanos tu opinión).
// 13Ta (CT-A-24) · evaluation-availability-screen.tsx:267: nothing booked and no offer card: the offer comes with the slots
//   (`planOfferLine(availability)`), so it is missing only while they failed or load (or from an older backend). With no slots there is
//   no Nutritionist apart either, so neither the 300 pt column nor the equal halves: one stack across the page — «Reserva tu
//   evaluación», the slots' failure with «Reintentar» in its place, «Anteriores». The phone board C13a3's state.
// 19Tb (CT-A-27) · notifications-screen.tsx:170: with no notifications the denied notice and EmptyState `plain` are drawn outside the
//   640 column, across the page; no «Marcar leídas». Copy as the phone board C19b (permission off).
// 16Th (CT-A-28) · referrals-screen.tsx:84-122: `TabletColumns` (equal halves) — the inactive code card and «Cómo funciona» on the left;
//   the right half is empty (no paid plan and nobody invited: no «Tus invitadas»). As the phone board C16h.
// 24Tb (CT-A-29) · close-account-screen.tsx:116: StateScreen `centred` replaces the two-column form, across the page (no column).
// 25Tb (CT-A-30) · feedback-screen.tsx:126: `Thanks` (StateScreen `centred`) replaces the 560 form; it is not inside that column.
// Both are task routes over Perfil: back «Perfil», no tab bar; the phone boards' state card (55-cuenta-0-piezas `estado`).
const Z = require('./30-0-piezas.cjs');
const E = require('../client-phone/40-evaluaciones-0-piezas.cjs');
const I = require('../client-phone/45-invita-0-piezas.cjs');
const A = require('../client-phone/55-cuenta-0-piezas.cjs');
const { P, S, screen, W, H, tabs, M } = Z;
const { tarea, mitades, ancha, BG } = M;

const L = { inicio: '02T-inicio.dc.html', perfil: '18T-perfil.dc.html' };
// «Evaluación nutricional» and «Invita a una amiga» open over Inicio: back control, the tab bar on Inicio, the top-right blob only.
const pantalla = (title, body, bg = BG) => screen({ w: W, h: H, tabs, on: 0, deco: 'none', bg, gap: 14, body: [P.title(title, { back: 'Inicio', href: L.inicio }), body] });

const evaluacion = pantalla('Evaluación nutricional', [...E.reserva(E.falloHorarios(), { sole: false }), ...E.anteriores()]);

const DENIED = 'Las notificaciones están desactivadas en este dispositivo. Actívalas para enterarte a tiempo de cambios y recordatorios.';
const avisos = screen({ w: W, h: H, tabs, on: 0, deco: 'none', gap: 14, body: [P.title('Notificaciones', { back: 'Inicio', href: L.inicio }), P.note('bell', DENIED, { action: 'Abrir Ajustes' }),
  S.empty({ fig: 'side.png', title: 'No tienes notificaciones.', text: 'Aquí te avisaremos sobre tus clases, pagos y evaluaciones.', action: P.btn('Volver al inicio', { href: L.inicio }) })] });

const invita = pantalla('Invita a una amiga', mitades([ancha(I.inactivo), ...I.como()], []));
// 16Th2 · the same with friends she invited before: «Tus invitadas» fills the right half (C16h2, CP-D-30).
const invitaCon = pantalla('Invita a una amiga', mitades([ancha(I.inactivo), ...I.como()], I.invitadas(['carla', 'paola'])));

const cerrar = tarea({ title: 'Cerrar mi cuenta', back: 'Perfil', href: L.perfil, body: A.estado({ icon: 'hourglass', title: 'Tienes un pago en revisión', note: 'Podrás cerrar tu cuenta cuando el estudio confirme o rechace tu transferencia.', action: 'Volver al perfil', href: L.perfil }) });
const gracias = tarea({ title: 'Envíanos tu opinión', back: 'Perfil', href: L.perfil, body: A.estado({ icon: 'check', title: '¡Gracias por tu comentario!', note: 'Lo recibió el equipo de Emma Pilates Studio y lo vamos a revisar.', action: 'Volver al perfil', href: L.perfil }) });

const board = M.board('Clientas en tablet · evaluación, avisos y cuenta');
module.exports = [
  board('13Ta-evaluacion-error-en-horarios.dc.html', '13Ta · Evaluación nutricional · sin citas y sin la tarjeta de oferta (no se pudieron cargar los horarios)', evaluacion, { covers: ['CT-A-24'] }),
  board('19Tb-notificaciones-vacio.dc.html', '19Tb · Notificaciones vacío (permiso apagado)', avisos, { covers: ['CT-A-27'] }),
  board('16Th-invita-sin-plan-activo.dc.html', '16Th · Invita a una amiga · sin plan pagado activo', invita, { covers: ['CT-A-28'] }),
  board('16Th2-invita-inactivo-con-invitadas.dc.html', '16Th2 · Invita a una amiga · sin plan pagado, con amigas ya invitadas', invitaCon),
  board('24Tb-cerrar-cuenta-pago-en-revision.dc.html', '24Tb · Cerrar mi cuenta · pago en revisión', cerrar, { covers: ['CT-A-29'] }),
  board('25Tb-comentario-enviado.dc.html', '25Tb · Envíanos tu opinión · comentario enviado', gracias, { covers: ['CT-A-30'] }),
];
