// Inicio without a plan and with a payment waiting or rejected (home-screen.tsx, home-plan-card.tsx, home-payment-card.tsx).
// A notice on top is the screen's one main card; the next class, when there is one, turns into a quiet white row.
const K = require('./15-inicio-0-piezas.cjs');
const { P, L, top, home, purchase, inReview, rejected, quietClass, plan, tiles, shortcutRows } = K;
const board = K.board('Inicio · sin plan y pagos');

// --- Sin plan -----------------------------------------------------------
const buy = P.btn('Comprar un plan', { href: '#' });
const sinPlan = (o = {}) => home([...top(''), o.notice, purchase(), buy, ...shortcutRows({ evaluation: o.evaluation })]);
// C02j: her friend's code gave no free class this time. Informative, so a line with an icon, never a button shape.
const inactiveInvite = P.note('gift', `${P.b('El código de Lucía todavía no está activo')}<br>Esta vez tu cuenta no incluye la clase gratis.`);

// --- Pago en revisión ---------------------------------------------------
const first = { plan: 'Paquete de 8 clases', amount: 'Bs 502' };
const renewal = { plan: 'Trimestral 36 clases', amount: 'Bs 1.200', renewal: true };
const enRevision = home([...top('1'), inReview(first), ...shortcutRows({ locked: 'Tu pago está en revisión' })]);
const renovacionEnRevision = home([...top('1'), inReview(renewal), quietClass(), P.btn('Reservar otra clase', { href: L.reservar }), plan({ leaf: false }), ...tiles], { gap: 10 });

// --- Pago rechazado -----------------------------------------------------
// «Subir otro comprobante» is the screen's solid action; booking turns secondary (home-screen.tsx, bookBlock).
const resend = (o = {}) => P.btn(o.busy ? 'Preparando…' : 'Subir otro comprobante', { icon: 'upload', href: '#' });
const rechazado = (o = {}) => home([...top('1'), rejected({ ...first, reason: 'El monto del comprobante no coincide con el plan.' }), resend(),
  o.error && P.note('alert', o.error, { danger: true }), ...shortcutRows({ locked: 'Tu pago no se confirmó' })]);
const renovacionRechazada = home([...top('1'), rejected(renewal), resend(), P.btn('Reservar una clase', { kind: 'outline', href: L.reservar }), plan({ leaf: false }), ...tiles], { gap: 10 });

module.exports = [
  board('C02b-inicio-sin-plan.dc.html', 'C02b · Inicio sin plan · accesos sin candado', sinPlan()),
  board('C02b2-inicio-sin-plan-evaluacion-reservada.dc.html', 'C02b2 · Inicio sin plan · evaluación ya reservada', sinPlan({ evaluation: 'Próxima: jue 3 dic' }), ['CP-A-33']),
  board('C02j-inicio-codigo-no-activo.dc.html', 'C02j · Inicio · el código de la amiga no está activo', sinPlan({ notice: inactiveInvite })),
  board('C02c-inicio-pago-en-revision.dc.html', 'C02c · Inicio · pago en revisión (sin plan)', enRevision),
  board('C02c2-inicio-renovacion-en-revision.dc.html', 'C02c2 · Inicio · renovación en revisión (con plan)', renovacionEnRevision),
  board('C02d-inicio-pago-rechazado.dc.html', 'C02d · Inicio · pago rechazado (sin plan)', rechazado()),
  board('C02d3-inicio-pago-rechazado-error.dc.html', 'C02d3 · Inicio · pago rechazado · no se pudo iniciar el nuevo pago', rechazado({ error: 'No pudimos iniciar un nuevo pago. Inténtalo de nuevo.' }), ['CP-A-34']),
  board('C02d2-inicio-renovacion-rechazada.dc.html', 'C02d2 · Inicio · renovación rechazada (con plan)', renovacionRechazada),
];
