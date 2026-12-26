import { randomUUID } from 'node:crypto';
import type { PrismaClient } from '../../src/generated/prisma/client';
import { PrismaBookingCommands } from '../../src/booking/commands/prisma-booking-commands';
import { recordAllowanceAdjustment } from '../../src/booking/payments/allowance-adjustments';
import { createPrismaVoidPayment } from '../../src/booking/payments/prisma-void-payment';
import { auditActorOf } from '../../src/system-identity/authentication/audit-actor';
import type { AuthenticatedPrincipal } from '../../src/system-identity/authentication/resolve-authenticated-principal';
import {
  fixtures,
  now,
  type PaymentWorld,
  plan as eightClasses,
  startPaymentWorld,
} from './payment-lifecycle-test-support';

const day = 86_400_000;

// Owner, 2026-12-24: the gift comes with her first Plan. A single class, what
// the founder's 15 % leaves out too, neither brings it nor uses it up.
describe('the gift class and the single class', () => {
  let world: PaymentWorld;
  let prisma: PrismaClient;
  let administrator: AuthenticatedPrincipal;
  let singleId: string;

  beforeAll(async () => {
    world = await startPaymentWorld();
    ({ prisma } = world);
    administrator = await world.staffPrincipal('paola.mendoza@example.com');
    singleId = randomUUID();
    await prisma.plan.create({
      data: {
        id: singleId,
        name: `Clase suelta ${singleId}`,
        durationDays: 30,
        classAllowance: 1,
        priceCentavos: 8_000,
        displayOrder: 90,
      },
    });
    await world.setFounderPlaces(0);
  });
  afterAll(() => world?.stop());

  const buyer = async (name: string) => {
    const client = await world.newClient(name);
    const { clientId } = client;
    let clock = now.getTime();
    const tick = () => new Date((clock += 1_000));
    const moveTo = (at: Date) => (clock = at.getTime());
    const branchId = fixtures.branches[0].id;
    const cash = async (planId: string) =>
      (
        await world
          .commands(tick())
          .recordCashPayment(
            { clientId, planId, branchId },
            administrator,
            randomUUID(),
          )
      ).id;
    const transfer = async (planId: string) => {
      const receipt = await world.readyReceipt(administrator.accountId);
      const { id } = await world
        .commands(tick())
        .recordFrontDeskTransfer(
          { clientId, planId, branchId, imageAssetId: receipt.id },
          administrator,
          randomUUID(),
        );
      return id;
    };
    const confirm = (paymentId: string) =>
      world.commands(tick()).confirmTransfer({ paymentId }, administrator);
    const voidSale = (paymentId: string) =>
      createPrismaVoidPayment(prisma).voidPayment({
        paymentId,
        reason: 'Error',
        actor: auditActorOf(administrator),
        now: tick(),
      });
    /** The sale whose Subscription holds each live gift. */
    const gifts = async () =>
      (
        await prisma.allowanceAdjustment.findMany({
          where: { clientId, reason: 'GIFT_NEW_CLIENT', deletedAt: null },
          select: { classes: true, subscription: true },
        })
      ).map(({ classes, subscription }) => {
        expect(classes).toBe(1);
        return subscription.paymentId;
      });
    return {
      ...client,
      principal: client,
      cash,
      transfer,
      confirm,
      voidSale,
      gifts,
      tick,
      moveTo,
    };
  };

  it('comes with the plan she buys after a single class, at the counter', async () => {
    const one = await buyer('Suelta y plan');
    await one.cash(singleId);
    await expect(one.gifts()).resolves.toEqual([]);
    const plan = await one.cash(eightClasses.id);
    await expect(one.gifts()).resolves.toEqual([plan]);
    await prisma.subscription.updateMany({
      where: { clientId: one.clientId, state: 'ACTIVE' },
      data: { state: 'EXPIRED', expiredAt: now },
    });
    await one.cash(eightClasses.id);
    await expect(one.gifts()).resolves.toEqual([plan]);
  });

  it('comes with the plan she buys in the app after a single class', async () => {
    const one = await buyer('En la app');
    const buy = async (planId: string) => {
      const intent = await world
        .commands(one.tick())
        .createPurchaseIntent({ planId }, one.principal, randomUUID());
      const receipt = await world.readyReceipt(one.accountId);
      const purchase = { purchaseIntentId: intent.id };
      await world
        .commands(one.tick())
        .attachReceipt(
          { ...purchase, imageAssetId: receipt.id },
          one.principal,
          randomUUID(),
        );
      const { id } = await world
        .commands(one.tick())
        .submitTransfer(purchase, one.principal, randomUUID());
      await one.confirm(id);
      return id;
    };
    await buy(singleId);
    await expect(one.gifts()).resolves.toEqual([]);
    const plan = await buy(eightClasses.id);
    await expect(one.gifts()).resolves.toEqual([plan]);
  });

  it('comes with her plan also when the single class was voided', async () => {
    const one = await buyer('Suelta anulada');
    await one.voidSale(await one.cash(singleId));
    const plan = await one.cash(eightClasses.id);
    await expect(one.gifts()).resolves.toEqual([plan]);
  });

  it('stays on the plan when the single class is voided after', async () => {
    const one = await buyer('Suelta anulada después');
    const single = await one.cash(singleId);
    const plan = await one.cash(eightClasses.id);
    await one.voidSale(single);
    await expect(one.gifts()).resolves.toEqual([plan]);
  });

  it('comes again with the next plan when the first one was voided', async () => {
    const one = await buyer('Plan anulado');
    const first = await one.cash(eightClasses.id);
    await expect(one.gifts()).resolves.toEqual([first]);
    await one.voidSale(first);
    await expect(one.gifts()).resolves.toEqual([]);
    const next = await one.cash(eightClasses.id);
    await expect(one.gifts()).resolves.toEqual([next]);
  });

  // An Evaluation's Payment carries the class count of the Plan it was paid
  // under, so only its kind tells it from a Plan.
  it('comes with the next plan also when she paid an Evaluation', async () => {
    const one = await buyer('Pagó una evaluación');
    const first = await one.cash(eightClasses.id);
    await prisma.payment.create({
      data: {
        clientId: one.clientId,
        planId: eightClasses.id,
        planNameSnapshot: eightClasses.name,
        durationDaysSnapshot: eightClasses.durationDays,
        classAllowanceSnapshot: eightClasses.classAllowance,
        planPriceCentavos: 15_000,
        creditAppliedCentavos: 0,
        amountDueCentavos: 15_000,
        startsOn: now,
        method: 'TRANSFER',
        kind: 'EVALUATION',
        state: 'CONFIRMED',
        submittedByAccountId: one.accountId,
        submittedAt: now,
        decidedByAccountId: administrator.accountId,
        decidedAt: now,
        createdAt: now,
      },
    });
    await one.voidSale(first);
    const next = await one.cash(eightClasses.id);
    await expect(one.gifts()).resolves.toEqual([next]);
  });

  it('never passes to a single class when her plan is voided', async () => {
    const one = await buyer('Queda la suelta');
    await one.cash(singleId);
    const first = await one.cash(eightClasses.id);
    await one.voidSale(first);
    await expect(one.gifts()).resolves.toEqual([]);
    const next = await one.cash(eightClasses.id);
    await expect(one.gifts()).resolves.toEqual([next]);
  });

  // One sale of hers is in review at a time, whoever takes the second.
  it.each(['the single class', 'the plan'])(
    'goes to the plan when %s is in review first',
    async (first) => {
      const one = await buyer(`En revisión ${first}`);
      const [planId, nextId] =
        first === 'the plan'
          ? [eightClasses.id, singleId]
          : [singleId, eightClasses.id];
      const pending = await one.transfer(planId);
      const refused = { code: 'payment_pending_exists' };
      await expect(one.transfer(nextId)).rejects.toMatchObject(refused);
      await expect(one.cash(nextId)).rejects.toMatchObject(refused);
      await one.confirm(pending);
      const next = await one.transfer(nextId);
      await one.confirm(next);
      await expect(one.gifts()).resolves.toEqual([
        first === 'the plan' ? pending : next,
      ]);
    },
  );

  // The void cancels the class still ahead, so she never took it.
  it.each([
    ['comes again when it only held a class still ahead', false],
    ['stays used when that class was taken before the void', true],
  ])('%s', async (_, taken) => {
    const one = await buyer(`Reservó con el regalo ${taken}`);
    const first = await one.cash(eightClasses.id);
    await prisma.subscription.update({
      where: { paymentId: first },
      data: { remainingClassAllowance: 0 },
    });
    const session = await prisma.session.findFirstOrThrow({
      where: {
        state: 'SCHEDULED',
        startsAt: {
          gt: new Date(now.getTime() + day),
          lt: new Date(now.getTime() + 6 * day),
        },
        bookings: { none: {} },
      },
    });
    await new PrismaBookingCommands(prisma, one.tick).create(
      { sessionId: session.id },
      one.principal,
    );
    // The database stamps it with the real day, months after this one.
    await prisma.booking.updateMany({
      where: { clientId: one.clientId },
      data: { createdAt: now },
    });
    if (taken) one.moveTo(new Date(session.startsAt.getTime() + day));
    await one.voidSale(first);
    const next = await one.cash(eightClasses.id);
    await expect(one.gifts()).resolves.toEqual([taken ? first : next]);
    await expect(
      prisma.allowanceAdjustment.count({
        where: {
          clientId: one.clientId,
          reason: 'CONSUMPTION',
          deletedAt: null,
        },
      }),
    ).resolves.toBe(taken ? 1 : 0);
  });

  it('is given once: a plan voided after it was used leaves no second one, and the next sale goes through', async () => {
    const one = await buyer('Ya lo usó');
    const first = await one.cash(eightClasses.id);
    const { id: subscriptionId } = await prisma.subscription.findUniqueOrThrow({
      where: { paymentId: first },
    });
    await prisma.$transaction((transaction) =>
      recordAllowanceAdjustment(transaction, {
        subscriptionId,
        clientId: one.clientId,
        classes: -1,
        reason: 'consumption',
        author: { accountId: administrator.accountId, role: 'ADMINISTRATOR' },
        now,
        correlationId: randomUUID(),
      }),
    );
    await one.voidSale(first);
    await one.cash(eightClasses.id);
    await expect(one.gifts()).resolves.toEqual([first]);
  });

  it('is given once: the one a single class brought before this rule counts', async () => {
    const one = await buyer('Regla anterior');
    const single = await one.cash(singleId);
    const { id: subscriptionId } = await prisma.subscription.findUniqueOrThrow({
      where: { paymentId: single },
    });
    await prisma.$transaction((transaction) =>
      recordAllowanceAdjustment(transaction, {
        subscriptionId,
        clientId: one.clientId,
        classes: 1,
        reason: 'gift_new_client',
        author: { accountId: administrator.accountId, role: 'ADMINISTRATOR' },
        now: new Date(now.getTime() - day),
        correlationId: single,
      }),
    );
    await one.cash(eightClasses.id);
    await expect(one.gifts()).resolves.toEqual([single]);
  });

  // Last: it opens the founder places for the rest of this world.
  it('is not for a founder, with or without a single class before', async () => {
    await world.setFounderPlaces(40);
    const one = await buyer('Fundadora');
    await one.cash(singleId);
    await one.cash(eightClasses.id);
    await expect(
      prisma.founderMembership.count({
        where: { clientId: one.clientId, deletedAt: null },
      }),
    ).resolves.toBe(1);
    await expect(one.gifts()).resolves.toEqual([]);
  });
});
