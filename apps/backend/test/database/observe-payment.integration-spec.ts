import { randomUUID } from 'node:crypto';
import { createPrismaObservation } from '../../src/booking/payments/observation/prisma-observation';
import type { NewNotification } from '../../src/notifications/prisma-notification-store';
import type { AuditActor } from '../../src/system-identity/authentication/audit-actor';
import {
  fixtures,
  now,
  PaymentWorld,
  plan,
  startPaymentWorld,
} from './payment-lifecycle-test-support';

// Booking ADR-0015: observing a confirmed Plan transfer records who, when and
// why, audits it, and tells the Client, without touching the Payment.
describe('observe a payment (PostgreSQL)', () => {
  let world: PaymentWorld;
  let actor: AuditActor;
  const pushed: NewNotification[] = [];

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

  const observation = () =>
    createPrismaObservation(world.prisma, {
      recordNotification: async (transaction, notification) => {
        pushed.push(notification);
        await transaction.notification.create({
          data: {
            accountId: notification.accountId,
            category: 'SUBSCRIPTION_PAYMENT',
            type: notification.type,
            businessEventKey: notification.businessEventKey,
            title: notification.title,
            message: notification.message,
            destinationType: notification.destination?.type ?? null,
            destinationId: notification.destination?.id ?? null,
            createdAt: notification.occurredAt,
          },
        });
      },
    });

  const reason = 'El banco no muestra la transferencia.';

  it('observes a confirmed Plan transfer, audits it and tells the Client', async () => {
    const { paymentId, client } = await world.confirmedTransfer('Valeria');

    const observed = await observation().observe({
      paymentId,
      reason,
      actor,
      now,
    });

    expect(observed).toMatchObject({ paymentId, reason, observedAt: now });
    const row = await world.prisma.paymentObservation.findUniqueOrThrow({
      where: { id: observed.observationId },
    });
    expect(row).toMatchObject({
      paymentId,
      observedByAccountId: actor.accountId,
      reason,
      endedAt: null,
    });
    // The Payment stays confirmed and keeps counting as revenue.
    await expect(
      world.prisma.payment.findUniqueOrThrow({
        where: { id: paymentId },
        select: { state: true },
      }),
    ).resolves.toEqual({ state: 'CONFIRMED' });
    await expect(
      world.prisma.auditRecord.findFirst({
        where: { actionCode: 'payment.observed', targetId: paymentId },
        select: { actorAccountId: true, metadata: true },
      }),
    ).resolves.toMatchObject({
      actorAccountId: actor.accountId,
      metadata: { reason, observationId: observed.observationId },
    });
    expect(pushed.at(-1)).toMatchObject({
      accountId: client.accountId,
      type: 'payment_observed',
      title: 'Revisa tu pago',
      message:
        'No pudimos confirmar tu pago del plan Paquete de 8 clases. Tu plan queda en pausa hasta que lo regularices.',
      destination: { type: 'payment', id: paymentId },
    });
  });

  it('refuses a second live Observation', async () => {
    const { paymentId } = await world.confirmedTransfer('Mariana');
    await observation().observe({ paymentId, reason, actor, now });

    await expect(
      observation().observe({ paymentId, reason, actor, now }),
    ).rejects.toMatchObject({ code: 'payment_already_observed' });
  });

  it('refuses a missing Payment, a pending transfer and a cash sale', async () => {
    await expect(
      observation().observe({ paymentId: randomUUID(), reason, actor, now }),
    ).rejects.toMatchObject({ code: 'payment_not_found' });

    const client = await world.newClient('Pendiente');
    const receipt = await world.readyReceipt(client.accountId);
    const intent = await world
      .commands()
      .createPurchaseIntent({ planId: plan.id }, client, randomUUID());
    await world
      .commands()
      .attachReceipt(
        { purchaseIntentId: intent.id, imageAssetId: receipt.id },
        client,
        randomUUID(),
      );
    const pending = await world
      .commands()
      .submitTransfer({ purchaseIntentId: intent.id }, client, randomUUID());
    await expect(
      observation().observe({ paymentId: pending.id, reason, actor, now }),
    ).rejects.toMatchObject({ code: 'payment_not_observable' });

    const buyer = await world.newClient('Efectivo');
    const cash = await world.commands().recordCashPayment(
      {
        clientId: buyer.clientId,
        planId: plan.id,
        branchId: fixtures.branches[0].id,
      },
      await world.staffPrincipal('camila.rojas@example.com'),
      randomUUID(),
    );
    await expect(
      observation().observe({ paymentId: cash.id, reason, actor, now }),
    ).rejects.toMatchObject({ code: 'payment_not_observable' });
  });
});
