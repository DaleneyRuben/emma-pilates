import { randomUUID } from 'node:crypto';
import type { PrismaClient } from '../../src/generated/prisma/client';
import { recordAllowanceAdjustment } from '../../src/booking/payments/allowance-adjustments';
import { createClassesRanOutJob } from '../../src/booking/payments/classes-ran-out-job';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import {
  addCivilDays,
  boliviaDate,
  boliviaInstant,
} from '../../src/time/bolivia-time';
import {
  fixtures,
  now,
  PaymentWorld,
  plan,
  startPaymentWorld,
  today,
} from './payment-lifecycle-test-support';

type Buyer = Awaited<ReturnType<PaymentWorld['newClient']>>;

const civil = (date: Date) => date.toISOString().slice(0, 10);

// Owner, 2026-12-23 (idea 13): a Plan with no classes left never takes
// anything from the Plan bought after it.
describe('renewing after the last class', () => {
  let world: PaymentWorld;
  let prisma: PrismaClient;

  beforeAll(async () => {
    world = await startPaymentWorld();
    ({ prisma } = world);
    await prisma.founderMembership.updateMany({
      where: { deletedAt: null },
      data: { deletedAt: now },
    });
  });

  afterAll(async () => {
    await world?.stop();
  });

  const centro = fixtures.branches.find((branch) => branch.name === 'Centro')!;
  const administrator = () => world.staffPrincipal('paola.mendoza@example.com');
  const assistant = () => world.staffPrincipal('camila.rojas@example.com');
  const lastClass = fixtures.sessions
    .filter(({ startsAt }) => boliviaDate(startsAt) > today)
    .sort((one, other) => +one.startsAt - +other.startsAt)[0];
  const morningAfter = boliviaInstant(
    addCivilDays(boliviaDate(lastClass.startsAt), 1),
    9 * 60,
  );
  const renewalDay = addCivilDays(boliviaDate(morningAfter), 2);

  const byTransfer = async (buyer: Buyer, startsOn: string, at: Date) => {
    const intent = await world
      .commands(at)
      .createPurchaseIntent({ planId: plan.id, startsOn }, buyer, randomUUID());
    const receipt = await world.readyReceipt(buyer.accountId);
    await world
      .commands(at)
      .attachReceipt(
        { purchaseIntentId: intent.id, imageAssetId: receipt.id },
        buyer,
        randomUUID(),
      );
    return world
      .commands(at)
      .submitTransfer({ purchaseIntentId: intent.id }, buyer, randomUUID());
  };

  const confirm = async (paymentId: string, at: Date) => {
    await world
      .commands(at)
      .confirmTransfer({ paymentId }, await administrator());
    return paymentId;
  };

  const sale = (buyer: Buyer, startsOn: string) => ({
    clientId: buyer.clientId,
    planId: plan.id,
    branchId: centro.id,
    startsOn,
  });

  const byDeskQr = async (buyer: Buyer, startsOn: string, at: Date) => {
    const staff = await assistant();
    const receipt = await world.readyReceipt(staff.accountId);
    return world
      .commands(at)
      .recordFrontDeskTransfer(
        { ...sale(buyer, startsOn), imageAssetId: receipt.id },
        staff,
        randomUUID(),
      );
  };

  const expectFounderPrice = async (
    buyer: Buyer,
    firstId: string,
    secondId: string,
  ) => {
    const [first, second] = await Promise.all(
      [firstId, secondId].map((id) =>
        prisma.payment.findUniqueOrThrow({ where: { id } }),
      ),
    );
    expect(first.discountCentavos).toBeGreaterThan(0);
    expect(second).toMatchObject({
      state: 'CONFIRMED',
      discountCentavos: first.discountCentavos,
      amountDueCentavos: first.amountDueCentavos,
    });
    await expect(
      prisma.founderMembership.findFirstOrThrow({
        where: { clientId: buyer.clientId, deletedAt: null },
      }),
    ).resolves.toMatchObject({ status: 'ACTIVE' });
  };

  const renewals = {
    'in the app': async (buyer: Buyer, startsOn: string, at: Date) =>
      confirm((await byTransfer(buyer, startsOn, at)).id, at),
    'by QR at the desk': async (buyer: Buyer, startsOn: string, at: Date) =>
      confirm((await byDeskQr(buyer, startsOn, at)).id, at),
    'in cash': async (buyer: Buyer, startsOn: string, at: Date) => {
      const paid = await world
        .commands(at)
        .recordCashPayment(
          sale(buyer, startsOn),
          await assistant(),
          randomUUID(),
        );
      return paid.id;
    },
  };

  /** A founder's Plan whose last class is `lastClass`. */
  const spentPlan = async (name: string) => {
    const buyer = await world.newClient(name);
    const bought = await world
      .commands()
      .recordCashPayment(
        sale(buyer, civil(today)),
        await assistant(),
        randomUUID(),
      );
    const current = await prisma.subscription.update({
      where: { paymentId: bought.id },
      data: { remainingClassAllowance: 0 },
      select: { id: true, endsOn: true, paymentId: true },
    });
    await prisma.booking.create({
      data: {
        clientId: buyer.clientId,
        sessionId: lastClass.id,
        subscriptionId: current.id,
        createdByAccountId: buyer.accountId,
      },
    });
    return { buyer, current };
  };

  it.each(Object.entries(renewals))(
    'gives her every class of the new Plan %s, at the founder price',
    async (_way, renew) => {
      const { buyer, current } = await spentPlan('Se quedó sin clases');
      await createClassesRanOutJob(
        prisma,
        () => morningAfter,
        recordNotification,
      ).execute();
      await expect(
        prisma.notification.count({
          where: { accountId: buyer.accountId, type: 'classes_ran_out' },
        }),
      ).resolves.toBe(1);

      const paymentId = await renew(buyer, civil(renewalDay), morningAfter);

      await expect(
        prisma.subscription.findUniqueOrThrow({ where: { id: current.id } }),
      ).resolves.toMatchObject({
        state: 'ACTIVE',
        endsOn: addCivilDays(renewalDay, -1),
        remainingClassAllowance: 0,
      });
      await expect(
        prisma.subscription.findUniqueOrThrow({
          where: { paymentId },
          include: { allowanceAdjustments: true },
        }),
      ).resolves.toMatchObject({
        state: 'ACTIVE',
        startsOn: renewalDay,
        endsOn: addCivilDays(renewalDay, plan.durationDays - 1),
        originalClassAllowance: plan.classAllowance,
        remainingClassAllowance: plan.classAllowance,
        allowanceAdjustments: [],
      });
      await expectFounderPrice(buyer, current.paymentId!, paymentId);
    },
  );

  const giveBack = {
    'an extra class': async (buyer: Buyer, subscriptionId: string) => {
      const { accountId } = await administrator();
      await prisma.$transaction((transaction) =>
        recordAllowanceAdjustment(transaction, {
          subscriptionId,
          clientId: buyer.clientId,
          classes: 1,
          reason: 'campaign',
          author: { accountId, role: 'ADMINISTRATOR' },
          now: morningAfter,
          correlationId: randomUUID(),
        }),
      );
    },
    'a class of the Plan': async (_buyer: Buyer, subscriptionId: string) => {
      await prisma.subscription.update({
        where: { id: subscriptionId },
        data: { remainingClassAllowance: 1 },
      });
    },
  };

  // Her money is with the studio, so nothing that happens to the old Plan
  // while the receipt waits may stop the new one.
  it.each(
    Object.entries(giveBack).flatMap(([what, returnClass]) => [
      [what, 'the app', returnClass, byTransfer] as const,
      [what, 'the desk', returnClass, byDeskQr] as const,
    ]),
  )(
    'confirms on the day she bought it for when the old Plan gets back %s (QR in %s)',
    async (_what, _where, returnClass, send) => {
      const { buyer, current } = await spentPlan('Le devolvieron una clase');
      const pending = await send(buyer, civil(renewalDay), morningAfter);
      await returnClass(buyer, current.id);

      await confirm(pending.id, morningAfter);

      await expect(
        prisma.subscription.findUniqueOrThrow({
          where: { paymentId: pending.id },
        }),
      ).resolves.toMatchObject({ state: 'ACTIVE', startsOn: renewalDay });
      await expect(
        prisma.subscription.findUniqueOrThrow({ where: { id: current.id } }),
      ).resolves.toMatchObject({ endsOn: addCivilDays(renewalDay, -1) });
      await expectFounderPrice(buyer, current.paymentId!, pending.id);
    },
  );
});
