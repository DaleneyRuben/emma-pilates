// «Estado del pago» (apps/client-mobile/src/payments/payment-status-screen.tsx, payment-status-view.tsx, use-resend-receipt.ts;
// packages/mobile-core/src/ui/status-layout.tsx): the boards that existed (C11, C11b, C11c, C11n), redrawn, and inventory rows 28–33
// (CP-C-28…33). A task route with no tab bar and no back control: the result leads home by its own actions (MOB-074). An outcome
// page: the icon on a disc, the title as the screen's header, the sentence, the plan's facts and the next step.
// What sends her forward is the solid button; «Volver al inicio» is solid only while the payment is in review, where it is the one action.
const K = require('./30-planes-0-piezas.cjs');
const { P, S, L, C, SOMBRA, RADIO, h, any, alerta, cargando, fallo, tarea, screen, BG } = K;
const board = K.board('Estado del pago');

const insignia = (ic) => h('span', { style: `width:56px;height:56px;border-radius:28px;background:${C.blanco};box-shadow:${SOMBRA.tarjeta};display:inline-flex;align-items:center;justify-content:center;margin-top:8px` }, any(ic, 28));
// estado({ icon, title, note, facts, error, actions, over })
const estado = (o) => screen({ deco: 'none', bg: BG, gap: 12, over: o.over, body: [insignia(o.icon), P.title(o.title), P.card(S.para(o.note), 'padding:14px 16px', { 'data-c': 'resultado' }), S.facts(o.facts), o.error && alerta(o.error),
  h('div', 'display:flex;flex-direction:column;gap:8px;margin-top:4px', o.actions)] });
const PLAN = ['Plan', 'Trimestral 36 clases'];
const inicio = (text) => P.link(text, { href: L.inicio });

const revision = (over) => estado({ over, icon: 'hourglass', title: 'Tu pago está en revisión', note: 'Nuestro equipo está revisando tu comprobante. Suele tomar unos minutos en horario de atención. Te avisaremos apenas esté listo.',
  facts: [PLAN, ['Monto', 'Bs 1.862']], actions: P.btn('Volver al inicio', { href: L.inicio }) });
// C11n: the notifications offer opens over the result right after the receipt is sent (payment-screen.tsx, paymentPermissionCopy).
const permiso = revision(S.sheet({ icon: 'bell', center: true, title: 'Te avisamos cuando aprobemos tu pago', text: 'Activa las notificaciones y te escribimos apenas el estudio revise tu comprobante.',
  actions: [P.btn('Activar notificaciones'), P.link('Ahora no', { href: L.revision })] }));
const confirmado = (ends) => estado({ icon: 'check', title: '¡Pago confirmado!', note: 'Tu plan ya está activo. Nos vemos pronto en el estudio.', facts: ends ? [PLAN, ['Vence', ends]] : [PLAN],
  actions: [P.btn('Reservar una clase', { href: L.reservar }), inicio('Ir al inicio')] });
// rechazado({ reason, busy, error }) — the staff's reason opens the sentence when she left one. While the new payment starts the
// button only changes its words to «Preparando…» (PaymentLayout passes no busy state) and «Volver al inicio» stays active.
const rechazado = (o = {}) => estado({ icon: 'alert', title: 'No pudimos confirmar tu pago', note: `${o.reason ? `${o.reason} ` : ''}Sube uno nuevo para activar tu plan.`, facts: [PLAN, ['Monto esperado', 'Bs 1.862']], error: o.error,
  actions: [P.btn(o.busy ? 'Preparando…' : 'Subir otro comprobante', { href: o.busy ? undefined : L.pago }), inicio('Volver al inicio')] });
const MOTIVO = 'El monto del comprobante no coincide con el plan.';

// --- Cargando y pago no encontrado --------------------------------------
// While it loads the code draws no top bar: the shape of the result, and the root says it has no header yet.
const cargandoPago = screen({ deco: 'none', bg: BG, gap: 12, body: cargando('Cargando pago', [S.bone(56, 56, 28, 'margin-top:8px'), S.bone(250, 30, 10), S.bone('100%', 96, 20), S.bone('100%', 92, 20), S.bone('100%', 52, RADIO.boton)]) }).replace('data-c="pantalla"', 'data-c="pantalla" data-sin-encabezado="1"');
const noEncontrado = tarea({ title: 'Tu pago', back: 'Inicio', href: L.inicio, body: fallo('No encontramos tu pago.') });

module.exports = [
  board('C11-pago-en-revision.dc.html', 'C11 · Estado del pago · en revisión', revision()),
  board('C11n-pago-en-revision-permiso.dc.html', 'C11n · Pago en revisión · permiso de notificaciones', permiso),
  board('C11a-estado-del-pago-cargando.dc.html', 'C11a · Estado del pago · cargando', cargandoPago, ['CP-C-28']),
  board('C11a2-estado-del-pago-no-encontrado.dc.html', 'C11a2 · Estado del pago · pago no encontrado o error al cargar', noEncontrado, ['CP-C-29']),
  board('C11b-pago-confirmado.dc.html', 'C11b · Estado del pago · confirmado', confirmado('mié 24 feb')),
  board('C11b2-pago-confirmado-sin-vencimiento.dc.html', 'C11b2 · Estado del pago · confirmado, sin la fila «Vence»', confirmado(), ['CP-C-30']),
  board('C11c-pago-rechazado.dc.html', 'C11c · Estado del pago · rechazado', rechazado({ reason: MOTIVO })),
  board('C11c2-pago-rechazado-sin-motivo.dc.html', 'C11c2 · Estado del pago · rechazado sin motivo', rechazado(), ['CP-C-31']),
  board('C11c3-pago-rechazado-preparando.dc.html', 'C11c3 · Estado del pago · rechazado, preparando el nuevo pago', rechazado({ reason: MOTIVO, busy: true }), ['CP-C-32']),
  board('C11c4-pago-rechazado-error.dc.html', 'C11c4 · Estado del pago · rechazado, no se pudo iniciar el nuevo pago', rechazado({ reason: MOTIVO, error: 'No pudimos iniciar un nuevo pago. Inténtalo de nuevo.' }), ['CP-C-33']),
];
