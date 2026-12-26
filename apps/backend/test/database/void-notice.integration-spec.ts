import { createPrismaObservation } from '../../src/booking/payments/observation/prisma-observation';
import { createPrismaVoidPayment } from '../../src/booking/payments/prisma-void-payment';
import type { NewNotification } from '../../src/notifications/prisma-notification-store';
import type { AuditActor } from '../../src/system-identity/authentication/audit-actor';
import {
  now,
  PaymentWorld,
  startPaymentWorld,
} from './payment-lifecycle-test-support';

// Booking ADR-0015: every void tells the Client, without the reason, and
// ends an Observation the sale still had.
describe('the void notice (PostgreSQL)', () => {
  let world: PaymentWorld;
  let actor: AuditActor;
  const notices: NewNotification[] = [];

  beforeAll(async () => {
    world = await startPaymentWorld();
    const administrator = await world.staffPrincipal(
      'paola.mendoza@example.com',
    );
    actor = {
      accountId: administrator.accountId,
      role: 'ADMINISTRATOR',
      impersonationId: null,
    };
  });

  afterAll(async () => {
    await world?.stop();
  });

  const voids = () =>
    createPrismaVoidPayment(world.prisma, {
      recordNotification: (_transaction, notification) => {
        notices.push(notification);
        return Promise.resolve();
      },
    });

  it('tells the Client «Anulamos tu compra» with no reason', async () => {
    const { paymentId, client } = await world.confirmedTransfer('Lucía');

    await voids().voidPayment({
      paymentId,
      reason: 'Se vendió el plan equivocado; se rehace la venta.',
      actor,
      now,
    });

    expect(notices.at(-1)).toEqual({
      accountId: client.accountId,
      category: 'subscription_payment',
      type: 'purchase_voided',
      businessEventKey: `payment-voided:${paymentId}`,
      title: 'Compra anulada',
      message: 'Anulamos tu Paquete de 8 clases.',
      destination: { type: 'subscription', id: null },
      occurredAt: now,
    });
  });

  // Audit finding 4-26: her classes are named only when one was cancelled.
  it('says her classes go too when it cancelled one', async () => {
    const { paymentId, client } = await world.confirmedTransfer('Reservada');
    const { subscription } = await world.prisma.payment.findUniqueOrThrow({
      where: { id: paymentId },
      select: { subscription: { select: { id: true } } },
    });
    const session = await world.prisma.session.findFirstOrThrow({
      where: { state: 'SCHEDULED', startsAt: { gt: now } },
      orderBy: { startsAt: 'desc' },
    });
    await world.prisma.booking.create({
      data: {
        sessionId: session.id,
        clientId: client.clientId,
        subscriptionId: subscription!.id,
        createdByAccountId: client.accountId,
        createdAt: now,
      },
    });

    await voids().voidPayment({
      paymentId,
      reason: 'Se vendió el plan equivocado.',
      actor,
      now,
    });

    expect(notices.at(-1)).toMatchObject({
      accountId: client.accountId,
      message: 'Anulamos tu Paquete de 8 clases y tus reservas desde hoy.',
    });
  });

  it('ends a live Observation as voided', async () => {
    const { paymentId } = await world.confirmedTransfer('Valeria');
    await createPrismaObservation(world.prisma).observe({
      paymentId,
      reason: 'El banco no muestra la transferencia.',
      actor,
      now,
    });

    await voids().voidPayment({
      paymentId,
      reason: 'El dinero nunca llegó.',
      actor,
      now,
    });

    await expect(
      world.prisma.paymentObservation.findFirstOrThrow({
        where: { paymentId },
        select: { endedAt: true, endCause: true },
      }),
    ).resolves.toEqual({ endedAt: now, endCause: 'voided' });
  });
});
