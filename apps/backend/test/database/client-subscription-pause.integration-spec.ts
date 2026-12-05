import { clientSubscriptionPauseReads } from '../../src/booking/client/client-subscription-pause-reads';
import { createPrismaObservation } from '../../src/booking/payments/observation/prisma-observation';
import { createPrismaRegularization } from '../../src/booking/payments/observation/prisma-regularization';
import { createPrismaVoidPayment } from '../../src/booking/payments/prisma-void-payment';
import {
  auditActorOf,
  type AuditActor,
} from '../../src/system-identity/authentication/audit-actor';
import {
  now,
  PaymentWorld,
  startPaymentWorld,
} from './payment-lifecycle-test-support';

// Booking ADR-0015 (follow-up 331, C2–C8): what Mi plan reads of a hold and
// of a voided sale.
describe('the hold and the void on Mi plan (PostgreSQL)', () => {
  let world: PaymentWorld;
  let actor: AuditActor;
  const reason = 'El banco no muestra la transferencia.';

  beforeAll(async () => {
    world = await startPaymentWorld();
    actor = auditActorOf(
      await world.staffPrincipal('paola.mendoza@example.com'),
    );
  });

  afterAll(async () => {
    await world?.stop();
  });

  const reads = () => clientSubscriptionPauseReads(world.prisma);
  const subscriptionOf = (paymentId: string) =>
    world.prisma.subscription
      .findFirstOrThrow({ where: { paymentId }, select: { id: true } })
      .then(({ id }) => id);

  it('follows her receipt from waiting to review to refused to lifted', async () => {
    const { paymentId, client } = await world.confirmedTransfer('Valeria');
    const subscriptionId = await subscriptionOf(paymentId);
    await expect(reads().readPause(subscriptionId)).resolves.toBeNull();

    await createPrismaObservation(world.prisma).observe({
      paymentId,
      reason,
      actor,
      now,
    });
    const payment = await world.prisma.payment.findUniqueOrThrow({
      where: { id: paymentId },
      select: { amountDueCentavos: true },
    });
    await expect(reads().readPause(subscriptionId)).resolves.toEqual({
      paymentId,
      reason,
      observedAt: now.toISOString(),
      amountDueCentavos: payment.amountDueCentavos,
      regularization: 'awaiting_receipt',
    });

    const regularization = createPrismaRegularization(world.prisma);
    const first = await world.readyReceipt(client.accountId);
    await regularization.submit({
      paymentId,
      imageAssetId: first.id,
      principal: client,
      now,
    });
    await expect(reads().readPause(subscriptionId)).resolves.toMatchObject({
      regularization: 'in_review',
    });

    await regularization.reject({
      paymentId,
      reason: 'El monto no coincide.',
      actor,
      now,
    });
    await expect(reads().readPause(subscriptionId)).resolves.toMatchObject({
      regularization: 'rejected',
      rejectionReason: 'El monto no coincide.',
    });

    const second = await world.readyReceipt(client.accountId);
    await regularization.submit({
      paymentId,
      imageAssetId: second.id,
      principal: client,
      now: new Date(now.getTime() + 60_000),
    });
    await regularization.approve({ paymentId, actor, now });
    await expect(reads().readPause(subscriptionId)).resolves.toBeNull();
    await expect(reads().readVoidedOn(subscriptionId)).resolves.toBeNull();
  });

  it('names the day a sale was voided', async () => {
    const { paymentId } = await world.confirmedTransfer('Mariana');
    const subscriptionId = await subscriptionOf(paymentId);
    await createPrismaVoidPayment(world.prisma).voidPayment({
      paymentId,
      reason: 'La transferencia nunca llegó',
      actor,
      now,
    });

    await expect(reads().readVoidedOn(subscriptionId)).resolves.toBe(
      '2026-09-21',
    );
    await expect(reads().readPause(subscriptionId)).resolves.toBeNull();
  });
});
