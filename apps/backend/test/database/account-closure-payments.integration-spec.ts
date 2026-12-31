import { randomUUID } from 'node:crypto';
import { createPrismaAccountClosure } from '../../src/booking/account-closure/prisma-account-closure';
import { createPrismaObservation } from '../../src/booking/payments/observation/prisma-observation';
import { createPrismaRegularization } from '../../src/booking/payments/observation/prisma-regularization';
import { createPrismaPaymentCommands } from '../../src/booking/payments/prisma-payment-commands';
import { createPrismaVoidPayment } from '../../src/booking/payments/prisma-void-payment';
import { auditActorOf } from '../../src/system-identity/authentication/audit-actor';
import { toPrismaBytes } from '../../src/database/prisma-bytes';
import {
  ClosureClient,
  closureNow,
  closurePassword,
  ClosureWorld,
  startClosureWorld,
} from './account-closure-test-support';

// BE-007 G3 and G5 on real PostgreSQL: a pending transfer Payment blocks
// closure, and the Credit is released and then forfeited through the ledger.
describe('closing a Client Account with Payments and Credit (PostgreSQL)', () => {
  let world: ClosureWorld;
  const closure = () =>
    createPrismaAccountClosure(world.prisma, { now: () => closureNow });
  const payments = () =>
    createPrismaPaymentCommands(world.prisma, {
      now: () => closureNow,
    });

  beforeAll(async () => {
    world = await startClosureWorld();
  });

  afterAll(async () => {
    await world?.stop();
  });

  const plan = () =>
    world.prisma.plan.findFirstOrThrow({ orderBy: { displayOrder: 'asc' } });

  // Bs 60 of Credit the way a referred purchase leaves it: a confirmed
  // Payment, its Subscription, the awarded Referral, and the award entry.
  const awardCredit = async (referrer: ClosureClient) => {
    const referred = await world.newClient('Referida', {
      subscription: false,
    });
    const chosen = await plan();
    await world.prisma.$transaction(async (transaction) => {
      const payment = await transaction.payment.create({
        data: {
          clientId: referred.clientId,
          planId: chosen.id,
          planNameSnapshot: chosen.name,
          durationDaysSnapshot: chosen.durationDays,
          classAllowanceSnapshot: chosen.classAllowance,
          planPriceCentavos: chosen.priceCentavos,
          creditAppliedCentavos: 0,
          amountDueCentavos: chosen.priceCentavos,
          startsOn: new Date('2026-09-21T00:00:00.000Z'),
          method: 'CASH',
          state: 'CONFIRMED',
          collectedAtBranchId: (await transaction.branch.findFirstOrThrow()).id,
          submittedByAccountId: world.administrator.accountId,
          submittedAt: closureNow,
          decidedByAccountId: world.administrator.accountId,
          decidedAt: closureNow,
          createdAt: closureNow,
        },
      });
      await transaction.subscription.create({
        data: {
          clientId: referred.clientId,
          planId: chosen.id,
          paymentId: payment.id,
          planNameSnapshot: chosen.name,
          durationDaysSnapshot: chosen.durationDays,
          originalClassAllowance: chosen.classAllowance,
          remainingClassAllowance: chosen.classAllowance,
          startsOn: new Date('2026-09-21T00:00:00.000Z'),
          endsOn: new Date('2026-10-21T00:00:00.000Z'),
          activatedAt: closureNow,
        },
      });
      const referral = await transaction.referral.create({
        data: {
          referrerClientId: referrer.clientId,
          referredClientId: referred.clientId,
          createdAt: closureNow,
          state: 'AWARDED',
          qualifiedPaymentId: payment.id,
          qualifiedAt: closureNow,
          awardCentavos: 6000,
          awardedAt: closureNow,
        },
      });
      await transaction.creditLedgerEntry.create({
        data: {
          clientId: referrer.clientId,
          kind: 'REFERRAL_AWARD',
          amountCentavos: 6000,
          occurredAt: new Date(closureNow.getTime() - 60 * 60 * 1_000),
          referralId: referral.id,
          actorKind: 'WORKER',
          correlationId: randomUUID(),
        },
      });
    });
  };

  const ledgerOf = async (client: ClosureClient) =>
    world.prisma.creditLedgerEntry.findMany({
      where: { clientId: client.clientId },
      orderBy: [{ occurredAt: 'asc' }, { id: 'asc' }],
      select: {
        kind: true,
        amountCentavos: true,
        actorKind: true,
        actorAccountId: true,
      },
    });

  const newReceipt = (client: ClosureClient) =>
    world.prisma.imageAsset.create({
      data: {
        ownerAccountId: client.accountId,
        purpose: 'TRANSFER_RECEIPT',
        state: 'READY',
        pendingObjectKey: `pending/${randomUUID()}`,
        declaredMediaType: 'JPEG',
        declaredByteSize: 1234,
        declaredChecksum: toPrismaBytes(Buffer.alloc(32, 1)),
        createdAt: closureNow,
        expiresAt: new Date(closureNow.getTime() + 15 * 60 * 1_000),
        finalizedAt: closureNow,
      },
      select: { id: true },
    });

  const submitTransfer = async (client: ClosureClient) => {
    const receipt = await newReceipt(client);
    const chosen = await plan();
    const intent = await payments().createPurchaseIntent(
      { planId: chosen.id },
      client.principal,
      randomUUID(),
    );
    await payments().attachReceipt(
      { purchaseIntentId: intent.id, imageAssetId: receipt.id },
      client.principal,
      randomUUID(),
    );
    return payments().submitTransfer(
      { purchaseIntentId: intent.id },
      client.principal,
      randomUUID(),
    );
  };

  it('refuses closure while a transfer Payment awaits review and changes nothing', async () => {
    const ana = await world.newClient('Ana Justiniano', {
      subscription: false,
    });
    await submitTransfer(ana);

    await expect(
      closure().close(
        { clientId: ana.clientId, password: closurePassword },
        ana.principal,
      ),
    ).rejects.toMatchObject({ code: 'closure_payment_pending', status: 409 });

    await expect(
      world.prisma.client.findUniqueOrThrow({
        where: { id: ana.clientId },
        select: { deletedAt: true },
      }),
    ).resolves.toEqual({ deletedAt: null });
    await expect(
      world.prisma.auditRecord.count({
        where: { actionCode: 'account.closed', targetId: ana.accountId },
      }),
    ).resolves.toBe(0);
  });

  // Her sale is observed and the new receipt she sent waits for a decision.
  const waitingForReview = async (name: string) => {
    const client = await world.newClient(name, { subscription: false });
    const { id: paymentId } = await submitTransfer(client);
    const actor = auditActorOf(world.administrator);
    await payments().confirmTransfer({ paymentId }, world.administrator);
    await createPrismaObservation(world.prisma).observe({
      paymentId,
      reason: 'El banco no muestra la transferencia.',
      actor,
      now: closureNow,
    });
    const receipt = await newReceipt(client);
    const { regularizationId } = await createPrismaRegularization(
      world.prisma,
    ).submit({
      paymentId,
      imageAssetId: receipt.id,
      principal: client.principal,
      now: closureNow,
    });
    return { client, paymentId, receipt, regularizationId, actor };
  };

  // Booking ADR-0015: a new receipt for an observed sale is a decision still
  // to land, like a pending transfer.
  it('refuses closure while a regularization receipt awaits review', async () => {
    const { client } = await waitingForReview('Lía Observada');

    await expect(
      closure().close(
        { clientId: client.clientId, password: closurePassword },
        client.principal,
      ),
    ).rejects.toMatchObject({ code: 'closure_payment_pending', status: 409 });
  });

  it('ends the waiting receipt with the voided sale, and she can close', async () => {
    const { client, paymentId, receipt, regularizationId, actor } =
      await waitingForReview('Lía Anulada');
    const unreadReviews = () =>
      world.prisma.notification.count({
        where: {
          businessEventKey: `payment-regularization:${regularizationId}`,
          readAt: null,
        },
      });
    expect(await unreadReviews()).toBeGreaterThan(0);

    await createPrismaVoidPayment(world.prisma).voidPayment({
      paymentId,
      reason: 'El dinero nunca llegó',
      actor,
      now: closureNow,
    });

    await expect(
      world.prisma.paymentRegularization.findUniqueOrThrow({
        where: { id: regularizationId },
        select: {
          state: true,
          rejectionReason: true,
          decidedAt: true,
          decidedByAccountId: true,
        },
      }),
    ).resolves.toEqual({
      state: 'rejected',
      rejectionReason: 'Venta anulada',
      decidedAt: closureNow,
      decidedByAccountId: actor.accountId,
    });
    const asset = await world.prisma.imageAsset.findUniqueOrThrow({
      where: { id: receipt.id },
      select: { deletionDueAt: true },
    });
    expect(asset.deletionDueAt).not.toBeNull();
    expect(await unreadReviews()).toBe(0);
    // «Compra anulada» already tells her; «Comprobante rechazado» would ask
    // for another receipt.
    await expect(
      world.prisma.notification.count({
        where: {
          accountId: client.accountId,
          type: 'payment_regularization_rejected',
        },
      }),
    ).resolves.toBe(0);
    await closure().close(
      { clientId: client.clientId, password: closurePassword },
      client.principal,
    );
    await expect(
      world.prisma.client.findUniqueOrThrow({
        where: { id: client.clientId },
        select: { deletedAt: true },
      }),
    ).resolves.toEqual({ deletedAt: closureNow });
  });

  it('releases the founder reservation when the open intent expires with the Account', async () => {
    const ana = await world.newClient('Ana Fundadora', { subscription: false });
    const chosen = await plan();
    await payments().createPurchaseIntent(
      { planId: chosen.id },
      ana.principal,
      randomUUID(),
    );
    await expect(
      world.prisma.founderMembership.findFirst({
        where: { clientId: ana.clientId, deletedAt: null },
      }),
    ).resolves.toMatchObject({ status: 'RESERVED' });

    await closure().close(
      { clientId: ana.clientId, password: closurePassword },
      ana.principal,
    );

    await expect(
      world.prisma.founderMembership.findFirst({
        where: { clientId: ana.clientId, deletedAt: null },
      }),
    ).resolves.toBeNull();
  });

  it('forfeits nothing and writes no ledger entry even when an old Credit balance remains (PAY-005)', async () => {
    const ana = await world.newClient('Ana Justiniano');
    await awardCredit(ana);

    const summary = await closure().close(
      { clientId: ana.clientId, password: closurePassword },
      ana.principal,
    );

    expect(summary.forfeitedCreditCentavos).toBe(0);
    const ledger = await ledgerOf(ana);
    expect(ledger.map(({ kind }) => kind)).toEqual(['REFERRAL_AWARD']);
  });

  it('expires an open Purchase Intent without any Credit movement', async () => {
    const ana = await world.newClient('Ana Justiniano', {
      subscription: false,
    });
    const chosen = await plan();
    const intent = await payments().createPurchaseIntent(
      { planId: chosen.id },
      ana.principal,
      randomUUID(),
    );

    const summary = await closure().close(
      { clientId: ana.clientId, password: closurePassword },
      ana.principal,
    );

    expect(summary.forfeitedCreditCentavos).toBe(0);
    await expect(
      world.prisma.purchaseIntent.findUniqueOrThrow({
        where: { id: intent.id },
        select: { state: true, expiredAt: true },
      }),
    ).resolves.toEqual({ state: 'EXPIRED', expiredAt: closureNow });
    await expect(ledgerOf(ana)).resolves.toEqual([]);
  });

  it('writes no ledger entry when there is no Credit to forfeit', async () => {
    const ana = await world.newClient('Ana Justiniano');

    const summary = await closure().close(
      { clientId: ana.clientId, password: closurePassword },
      ana.principal,
    );

    expect(summary.forfeitedCreditCentavos).toBe(0);
    await expect(ledgerOf(ana)).resolves.toEqual([]);
  });
});
