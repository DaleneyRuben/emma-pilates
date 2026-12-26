import { randomUUID } from 'node:crypto';
import type { PrismaClient } from '../../src/generated/prisma/client';
import { recordAllowanceAdjustment } from '../../src/booking/payments/allowance-adjustments';
import { isOutOfClasses } from '../../src/booking/payments/classes-ran-out';
import { createClassesRanOutJob } from '../../src/booking/payments/classes-ran-out-job';
import { createRenewalRemindersJob } from '../../src/booking/payments/renewal-reminders-job';
import { createPrismaCourtesyAccess } from '../../src/booking/payments/prisma-courtesy-access';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import {
  addCivilDays,
  boliviaDate,
  boliviaInstant,
} from '../../src/time/bolivia-time';
import {
  fixtures,
  PaymentWorld,
  plan,
  startPaymentWorld,
  today,
} from './payment-lifecycle-test-support';

type Buyer = Awaited<ReturnType<PaymentWorld['newClient']>>;

const [lastClass, laterClass] = fixtures.sessions
  .filter(({ startsAt }) => boliviaDate(startsAt) > today)
  .sort((one, other) => +one.startsAt - +other.startsAt)
  .filter(
    ({ startsAt }, index, all) =>
      index === 0 ||
      +boliviaDate(startsAt) > +addCivilDays(boliviaDate(all[0].startsAt), 1),
  );
const classDay = boliviaDate(lastClass.startsAt);
const at = (days: number, hour: number) =>
  boliviaInstant(addCivilDays(classDay, days), hour * 60);
const morningAfter = at(1, 9);

// Owner, 2026-12-23 (idea 13): once, the morning after the last class, unless
// there is nothing for her to renew.
describe('classes ran out (PostgreSQL)', () => {
  let world: PaymentWorld;
  let prisma: PrismaClient;

  beforeAll(async () => {
    world = await startPaymentWorld();
    ({ prisma } = world);
  });

  afterAll(async () => {
    await world?.stop();
  });

  const administrator = () => world.staffPrincipal('paola.mendoza@example.com');

  const spentPlan = async (
    terms: { classes?: number; endsOn?: Date; booked?: boolean } = {},
  ) => {
    const buyer = await world.newClient('Sin clases');
    const current = await prisma.subscription.create({
      data: {
        clientId: buyer.clientId,
        planId: plan.id,
        planNameSnapshot: plan.name,
        durationDaysSnapshot: plan.durationDays,
        originalClassAllowance: terms.classes ?? plan.classAllowance,
        remainingClassAllowance: 0,
        startsOn: addCivilDays(classDay, -10),
        endsOn: terms.endsOn ?? addCivilDays(classDay, 19),
        activatedAt: at(-10, 10),
      },
      select: { id: true },
    });
    if (terms.booked !== false) await book(buyer, current.id, lastClass.id);
    return { buyer, current };
  };

  const book = (buyer: Buyer, subscriptionId: string, sessionId: string) =>
    prisma.booking.create({
      data: {
        clientId: buyer.clientId,
        sessionId,
        subscriptionId,
        createdByAccountId: buyer.accountId,
        createdAt: at(-5, 12),
      },
      select: { id: true },
    });

  const run = (instant = morningAfter) =>
    createClassesRanOutJob(prisma, () => instant, recordNotification).execute();
  const both = (instant = morningAfter) =>
    createRenewalRemindersJob(
      prisma,
      () => instant,
      recordNotification,
    ).execute();
  const told = (buyer: Buyer) =>
    prisma.notification.findMany({
      where: {
        accountId: buyer.accountId,
        type: { in: ['classes_ran_out', 'subscription_expiring'] },
      },
      orderBy: { createdAt: 'asc' },
    });
  const types = async (buyer: Buyer) =>
    (await told(buyer)).map(({ type }) => type);

  it('tells her once, at 09:00 of the day after her last class', async () => {
    const { buyer, current } = await spentPlan();

    await run(at(0, 23));
    await run(at(1, 8));
    await expect(told(buyer)).resolves.toEqual([]);

    await run(at(1, 10));
    await run(at(2, 10));

    const notices = await told(buyer);
    expect(notices).toHaveLength(1);
    expect(notices[0]).toMatchObject({
      type: 'classes_ran_out',
      category: 'REMINDER',
      title: 'Ya no te quedan clases en tu plan',
      message: 'Renueva y elige cuándo empezar.',
      destinationType: 'subscription',
      destinationId: current.id,
      createdAt: morningAfter,
    });
  });

  it('counts from the day a late cancellation took the last one', async () => {
    const { buyer, current } = await spentPlan({ booked: false });
    const booking = await book(buyer, current.id, laterClass.id);
    await prisma.booking.update({
      where: { id: booking.id },
      data: {
        state: 'CANCELLED',
        cancelledAt: at(1, 20),
        cancelledByAccountId: buyer.accountId,
        cancellationCause: 'CLIENT_REQUEST',
      },
    });

    await run(at(1, 21));
    await expect(told(buyer)).resolves.toEqual([]);
    await run(at(2, 9));
    await expect(types(buyer)).resolves.toEqual(['classes_ran_out']);
  });

  const nothingToRenew: Record<
    string,
    () => Promise<{ buyer: Buyer; current: { id: string } }>
  > = {
    'a class of her Plan left': async () => {
      const spent = await spentPlan();
      await prisma.subscription.update({
        where: { id: spent.current.id },
        data: { remainingClassAllowance: 1 },
      });
      return spent;
    },
    'an extra class left': async () => {
      const spent = await spentPlan();
      const { accountId } = await administrator();
      await prisma.$transaction((transaction) =>
        recordAllowanceAdjustment(transaction, {
          subscriptionId: spent.current.id,
          clientId: spent.buyer.clientId,
          classes: 1,
          reason: 'campaign',
          author: { accountId, role: 'ADMINISTRATOR' },
          now: at(0, 12),
          correlationId: randomUUID(),
        }),
      );
      return spent;
    },
    'a class booked': async () => {
      const spent = await spentPlan();
      await book(spent.buyer, spent.current.id, laterClass.id);
      return spent;
    },
    'only a single class bought': () => spentPlan({ classes: 1 }),
    'a courtesy instead of a Plan': async () => {
      const buyer = await world.newClient('Cortesía');
      const access = await createPrismaCourtesyAccess(prisma, {
        now: () => at(-5, 12),
      }).grant(
        { clientId: buyer.clientId, endsOn: addCivilDays(classDay, 20) },
        await administrator(),
        randomUUID(),
      );
      const current = await prisma.subscription.findFirstOrThrow({
        where: { clientId: buyer.clientId },
        select: { id: true },
      });
      expect(access).toBeDefined();
      await prisma.subscription.update({
        where: { id: current.id },
        data: { remainingClassAllowance: 0 },
      });
      await book(buyer, current.id, lastClass.id);
      return { buyer, current };
    },
    'a pause by freeze': async () => {
      const spent = await spentPlan();
      await prisma.freeze.create({
        data: {
          clientId: spent.buyer.clientId,
          subscriptionId: spent.current.id,
          startsOn: addCivilDays(classDay, 1),
          endsOn: addCivilDays(classDay, 8),
          reason: 'Viaje',
          state: 'APPROVED',
          decidedAt: at(0, 12),
          decidedByAccountId: (await administrator()).accountId,
        },
      });
      return spent;
    },
    'a health pause': async () => {
      const spent = await spentPlan();
      await prisma.healthPause.create({
        data: {
          clientId: spent.buyer.clientId,
          subscriptionId: spent.current.id,
          startsOn: addCivilDays(classDay, 1),
          endsOn: addCivilDays(classDay, 8),
          requestKey: randomUUID(),
          grantedByAccountId: (await administrator()).accountId,
        },
      });
      return spent;
    },
    'a purchase open': async () => {
      const spent = await spentPlan();
      await world
        .commands(at(1, 7))
        .createPurchaseIntent({ planId: plan.id }, spent.buyer, randomUUID());
      return spent;
    },
    'a payment in review': async () => {
      const spent = await spentPlan();
      await submit(spent.buyer);
      return spent;
    },
    'the next Plan bought': async () => {
      const spent = await spentPlan();
      await world.commands(at(1, 7)).recordCashPayment(
        {
          clientId: spent.buyer.clientId,
          planId: plan.id,
          branchId: fixtures.branches.find(({ name }) => name === 'Centro')!.id,
          startsOn: addCivilDays(classDay, 4).toISOString().slice(0, 10),
        },
        await world.staffPrincipal('camila.rojas@example.com'),
        randomUUID(),
      );
      return spent;
    },
    'a Plan that already ended': () => spentPlan({ endsOn: classDay }),
  };

  const submit = async (buyer: Buyer) => {
    const commands = world.commands(at(1, 7));
    const intent = await commands.createPurchaseIntent(
      { planId: plan.id },
      buyer,
      randomUUID(),
    );
    const receipt = await world.readyReceipt(buyer.accountId);
    await commands.attachReceipt(
      { purchaseIntentId: intent.id, imageAssetId: receipt.id },
      buyer,
      randomUUID(),
    );
    await commands.submitTransfer(
      { purchaseIntentId: intent.id },
      buyer,
      randomUUID(),
    );
  };

  it.each(Object.entries(nothingToRenew))(
    'says nothing with %s, in the notice or on Inicio',
    async (_what, given) => {
      const { buyer, current } = await given();

      await run();

      await expect(types(buyer)).resolves.toEqual([]);
      await expect(
        isOutOfClasses(prisma, {
          subscriptionId: current.id,
          now: morningAfter,
        }),
      ).resolves.toBe(false);
    },
  );

  it('says nothing while the studio observes the payment of that Plan', async () => {
    const { client, paymentId } = await world.confirmedTransfer('Observada');
    const current = await prisma.subscription.update({
      where: { paymentId },
      data: { remainingClassAllowance: 0 },
      select: { id: true },
    });
    await book(client, current.id, lastClass.id);
    await prisma.paymentObservation.create({
      data: {
        paymentId,
        reason: 'El banco no muestra la transferencia.',
        observedAt: at(0, 12),
        observedByAccountId: (await administrator()).accountId,
      },
    });

    await run();

    await expect(types(client)).resolves.toEqual([]);
  });

  it('waits for the pause to end', async () => {
    const { buyer } = await nothingToRenew['a health pause']();

    await run(at(8, 10));
    await expect(types(buyer)).resolves.toEqual([]);
    await run(at(9, 10));
    await expect(types(buyer)).resolves.toEqual(['classes_ran_out']);
  });

  it('shows on Inicio from the moment the last class starts', async () => {
    const { current } = await spentPlan();
    const before = new Date(lastClass.startsAt.getTime() - 60_000);
    const out = (now: Date) =>
      isOutOfClasses(prisma, { subscriptionId: current.id, now });

    await expect(out(before)).resolves.toBe(false);
    await expect(out(lastClass.startsAt)).resolves.toBe(true);
  });

  // Asking her to renew twice would be one time too many.
  it('takes the place of the expiry notice, on that day and after', async () => {
    const early = await spentPlan();
    const sameDay = await spentPlan({ endsOn: addCivilDays(classDay, 4) });

    await both();
    await both(at(17, 10));

    await expect(types(early.buyer)).resolves.toEqual(['classes_ran_out']);
    await expect(types(sameDay.buyer)).resolves.toEqual(['classes_ran_out']);
  });

  it('stays quiet when the expiry notice went out first', async () => {
    const { buyer } = await spentPlan({ endsOn: addCivilDays(classDay, 3) });

    await both(at(0, 9));
    await both();

    await expect(types(buyer)).resolves.toEqual(['subscription_expiring']);
  });
});
