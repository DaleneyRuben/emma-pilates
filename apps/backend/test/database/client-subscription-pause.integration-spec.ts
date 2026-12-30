import { randomUUID } from 'node:crypto';
import { createCatalogRepository } from '../../src/booking/catalog/prisma-catalog-repository';
import {
  loadClientSubscription,
  toSubscriptionSummary,
} from '../../src/booking/client/client-subscription';
import { clientSubscriptionPauseReads } from '../../src/booking/client/client-subscription-pause-reads';
import { createPrismaObservation } from '../../src/booking/payments/observation/prisma-observation';
import { createPrismaRegularization } from '../../src/booking/payments/observation/prisma-regularization';
import { createPrismaVoidPayment } from '../../src/booking/payments/prisma-void-payment';
import {
  auditActorOf,
  type AuditActor,
} from '../../src/system-identity/authentication/audit-actor';
import type { AuthenticatedPrincipal } from '../../src/system-identity/authentication/resolve-authenticated-principal';
import { boliviaDate } from '../../src/time/bolivia-time';
import {
  now,
  PaymentWorld,
  plan,
  startPaymentWorld,
} from './payment-lifecycle-test-support';

// Booking ADR-0015 (follow-up 331, C2–C8): what Mi plan reads of a hold and
// of a voided sale.
describe('the hold and the void on Mi plan (PostgreSQL)', () => {
  let world: PaymentWorld;
  let actor: AuditActor;
  let administrator: AuthenticatedPrincipal;
  const reason = 'El banco no muestra la transferencia.';

  beforeAll(async () => {
    world = await startPaymentWorld();
    administrator = await world.staffPrincipal('paola.mendoza@example.com');
    actor = auditActorOf(administrator);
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

  type Client = Awaited<ReturnType<PaymentWorld['newClient']>>;
  const after = (days: number) => new Date(now.getTime() + days * 86_400_000);
  const myPlan = (client: Client, today: Date) => {
    const catalog = createCatalogRepository(world.prisma);
    return loadClientSubscription({
      principal: client,
      today: boliviaDate(today),
      findActiveSubscription: async (id, on) =>
        toSubscriptionSummary(await catalog.findActiveSubscription(id, on)),
      findLatestSubscription: async (id) =>
        toSubscriptionSummary(await catalog.findLatestSubscription(id)),
      findFutureSubscription: async (id, on) =>
        toSubscriptionSummary(await catalog.findFutureSubscription(id, on)),
      ...reads(),
    });
  };
  const transfer = async (client: Client, when: Date) => {
    const buyer = world.commands(when);
    const intent = await buyer.createPurchaseIntent(
      { planId: plan.id },
      client,
      randomUUID(),
    );
    const receipt = await world.readyReceipt(client.accountId);
    await buyer.attachReceipt(
      { purchaseIntentId: intent.id, imageAssetId: receipt.id },
      client,
      randomUUID(),
    );
    const { id } = await buyer.submitTransfer(
      { purchaseIntentId: intent.id },
      client,
      randomUUID(),
    );
    await buyer.confirmTransfer({ paymentId: id }, administrator);
    return id;
  };
  const observe = (paymentId: string, when: Date) =>
    createPrismaObservation(world.prisma).observe({
      paymentId,
      reason,
      actor,
      now: when,
    });

  it('names the observed payment of her next plan apart from the hold', async () => {
    const client = await world.newClient('Carla Próximo');
    await transfer(client, now);
    const next = await transfer(client, after(5));
    await observe(next, after(6));

    const view = await myPlan(client, after(6));

    // The Plan in force is not held: she books with it.
    expect(view.pause).toBeUndefined();
    expect(view.otherObservedPayments).toEqual([
      expect.objectContaining({
        paymentId: next,
        planName: plan.name,
        regularization: 'awaiting_receipt',
      }),
    ]);
  });

  it.each([
    ['while it ran', 1],
    ['once it was over', 45],
  ])('names the payment of an ended plan, observed %s', async (_, observed) => {
    const client = await world.newClient('Carla Terminado');
    const paymentId = await transfer(client, now);
    await observe(paymentId, after(observed));

    const view = await myPlan(client, after(45));

    expect(view.status).toBe('expired');
    expect(view.otherObservedPayments).toEqual([
      expect.objectContaining({ paymentId }),
    ]);
  });

  it('names the payment of the plan in force only as its hold', async () => {
    const client = await world.newClient('Carla En Curso');
    const paymentId = await transfer(client, now);
    await observe(paymentId, after(1));

    const view = await myPlan(client, after(1));

    expect(view.pause).toMatchObject({ paymentId });
    expect(view.otherObservedPayments).toBeUndefined();
  });
});
