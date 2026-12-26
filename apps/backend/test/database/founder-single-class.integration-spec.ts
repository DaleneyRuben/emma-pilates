import { randomUUID } from 'node:crypto';
import { createFounderMembershipJob } from '../../src/booking/payments/founder-membership-job';
import { createPrismaVoidPayment } from '../../src/booking/payments/prisma-void-payment';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import { plan as eightClasses } from './payment-lifecycle-test-support';
import { at, startHealthPauseWorld } from './health-pause-test-support';

// The owner, 2026-12-22: only a single class bought after she became a founder
// counts in the gap (booking ADR-0008).
describe('a single class and the founder place', () => {
  let world: Awaited<ReturnType<typeof startHealthPauseWorld>>;
  let singleId: string;
  beforeAll(async () => {
    world = await startHealthPauseWorld();
    singleId = randomUUID();
    await world.prisma.plan.create({
      data: {
        id: singleId,
        name: `Clase suelta ${singleId}`,
        durationDays: 30,
        classAllowance: 1,
        priceCentavos: 8_000,
        displayOrder: 0,
      },
    });
  });
  afterAll(async () => world?.stop());

  const buyer = async (name: string) => {
    const client = await world.newClient(name);
    const branch = await world.prisma.branch.findFirstOrThrow();
    const pay = (planId: string, startsOn: string, now: Date) =>
      world
        .commands(now)
        .recordCashPayment(
          { clientId: client.clientId, planId, startsOn, branchId: branch.id },
          world.administrator,
          randomUUID(),
        );
    const place = async () => {
      const row = await world.prisma.founderMembership.findFirst({
        where: { clientId: client.clientId, deletedAt: null },
      });
      return row === null ? 'none' : row.status;
    };
    const night = (now: Date) =>
      createFounderMembershipJob(
        world.prisma,
        () => now,
        recordNotification,
      ).execute();
    const discounts = async () =>
      (
        await world.prisma.payment.findMany({
          where: { clientId: client.clientId },
          orderBy: { createdAt: 'asc' },
          select: { discountReason: true },
        })
      ).map((row) => row.discountReason);
    const lostNotices = () =>
      world.prisma.notification.count({
        where: { accountId: client.accountId, type: 'founder_membership_lost' },
      });
    const plans = () => world.plansOf(client.clientId);
    const { clientId } = client;
    return { clientId, pay, place, night, discounts, lostNotices, plans };
  };

  it('keeps it when the first plan starts more than a week after the class', async () => {
    const b = await buyer('A');
    await b.pay(singleId, '2026-08-10', at('2026-08-10'));
    await b.pay(eightClasses.id, '2026-10-01', at('2026-09-20'));
    expect(await b.discounts()).toEqual([null, 'founder']);
    await b.night(at('2026-09-21'));
    expect(await b.place()).toBe('ACTIVE');
    expect(await b.lostNotices()).toBe(0);
  });

  it('keeps it when that plan starts the day she buys it', async () => {
    const b = await buyer('B');
    await b.pay(singleId, '2026-08-10', at('2026-08-10'));
    await b.pay(eightClasses.id, '2026-09-20', at('2026-09-20'));
    await b.night(at('2026-09-21'));
    expect(await b.place()).toBe('ACTIVE');
  });

  it('keeps it with no class before the plan', async () => {
    const b = await buyer('C');
    await b.pay(eightClasses.id, '2026-10-01', at('2026-09-20'));
    await b.night(at('2026-09-21'));
    expect(await b.place()).toBe('ACTIVE');
  });

  it('keeps it when that plan is paid by transfer', async () => {
    const client = await world.newClient('E');
    const branch = await world.prisma.branch.findFirstOrThrow();
    await world.commands(at('2026-08-10')).recordCashPayment(
      {
        clientId: client.clientId,
        planId: singleId,
        startsOn: '2026-08-10',
        branchId: branch.id,
      },
      world.administrator,
      randomUUID(),
    );
    const receipt = await world.readyReceipt(world.assistant.accountId);
    const { id: paymentId } = await world
      .commands(at('2026-09-22'))
      .recordFrontDeskTransfer(
        {
          clientId: client.clientId,
          planId: eightClasses.id,
          startsOn: '2026-10-01',
          branchId: branch.id,
          imageAssetId: receipt.id,
        },
        world.assistant,
        randomUUID(),
      );
    await world
      .commands(at('2026-09-22'))
      .confirmTransfer({ paymentId }, world.administrator);
    const place = async () =>
      (
        await world.prisma.founderMembership.findFirst({
          where: { clientId: client.clientId },
        })
      )?.status;
    expect(await place()).toBe('ACTIVE');
    await createFounderMembershipJob(
      world.prisma,
      () => at('2026-09-23'),
      recordNotification,
    ).execute();
    expect(await place()).toBe('ACTIVE');
  });

  it('keeps it when she buys the plan while the class still runs', async () => {
    const b = await buyer('F');
    await b.pay(singleId, '2026-08-10', at('2026-08-10'));
    await b.pay(eightClasses.id, '2026-09-20', at('2026-09-07'));
    await b.night(at('2026-09-08'));
    expect(await b.place()).toBe('ACTIVE');
  });

  it('loses it when she renews late, class or no class before', async () => {
    const b = await buyer('Tarde');
    await b.pay(singleId, '2026-06-01', at('2026-06-01'));
    await b.pay(eightClasses.id, '2026-07-10', at('2026-07-10'));
    // The plan ends on 8 August.
    await b.night(at('2026-08-15'));
    expect(await b.place()).toBe('ACTIVE');
    await b.night(at('2026-08-20'));
    expect(await b.place()).toBe('LOST');
  });

  it('frees the place when her first plan is voided and only the class remains', async () => {
    const b = await buyer('Plan anulado');
    await b.pay(singleId, '2026-08-10', at('2026-08-10'));
    const plan = await b.pay(eightClasses.id, '2026-09-20', at('2026-09-20'));
    await createPrismaVoidPayment(world.prisma).voidPayment({
      paymentId: plan.id,
      reason: 'Error',
      actor: {
        accountId: world.administrator.accountId,
        role: 'ADMINISTRATOR',
        impersonationId: null,
      },
      now: at('2026-09-21'),
    });
    expect(await b.place()).toBe('none');
    await b.pay(eightClasses.id, '2026-09-22', at('2026-09-22'));
    expect(await b.place()).toBe('ACTIVE');
  });

  it('lets a founder fill the time between two plans with a single class', async () => {
    const b = await buyer('D');
    await b.pay(eightClasses.id, '2026-08-01', at('2026-08-01'));
    const [first] = await b.plans();
    const end = new Date(`${first.slice(13, 23)}T13:00:00.000Z`);
    const later = (days: number) => new Date(end.getTime() + days * 86_400_000);
    const civil = (date: Date) => date.toISOString().slice(0, 10);
    // The class covers days 6 to 35 after the end, then a plan on day 40.
    await b.pay(singleId, civil(later(6)), later(6));
    await b.night(later(20));
    expect(await b.place()).toBe('ACTIVE');
    await b.pay(eightClasses.id, civil(later(40)), later(40));
    await b.night(later(41));
    expect(await b.place()).toBe('ACTIVE');
    expect(await b.discounts()).toEqual(['founder', null, 'founder']);
  });

  // The owner, 2026-12-24: an Evaluation is no Plan, and its Payment carries
  // the class count of the Plan it was paid under.
  describe('and a paid Evaluation', () => {
    const payEvaluation = (clientId: string, day: string) =>
      world.prisma.payment.create({
        data: {
          clientId,
          planId: eightClasses.id,
          planNameSnapshot: eightClasses.name,
          durationDaysSnapshot: eightClasses.durationDays,
          classAllowanceSnapshot: eightClasses.classAllowance,
          planPriceCentavos: 7_000,
          creditAppliedCentavos: 0,
          amountDueCentavos: 7_000,
          startsOn: new Date(day),
          method: 'TRANSFER',
          kind: 'EVALUATION',
          state: 'CONFIRMED',
          submittedByAccountId: world.administrator.accountId,
          submittedAt: at(day),
          decidedByAccountId: world.administrator.accountId,
          decidedAt: at(day),
          createdAt: at(day),
        },
      });

    it('leaves her the place when her first plan was voided', async () => {
      const b = await buyer('Evaluación y plan anulado');
      const first = await b.pay(
        eightClasses.id,
        '2026-08-10',
        at('2026-08-10'),
      );
      await payEvaluation(b.clientId, '2026-08-12');
      await createPrismaVoidPayment(world.prisma).voidPayment({
        paymentId: first.id,
        reason: 'Error',
        actor: {
          accountId: world.administrator.accountId,
          role: 'ADMINISTRATOR',
          impersonationId: null,
        },
        now: at('2026-08-13'),
      });
      expect(await b.place()).toBe('none');
      await b.pay(eightClasses.id, '2026-08-14', at('2026-08-14'));
      expect(await b.place()).toBe('ACTIVE');
      expect(await b.discounts()).toEqual(['founder', null, 'founder']);
    });

    it('neither gives her the place nor takes it from her first plan', async () => {
      const b = await buyer('Solo evaluación');
      await payEvaluation(b.clientId, '2026-08-10');
      await b.night(at('2026-08-11'));
      expect(await b.place()).toBe('none');
      await b.pay(eightClasses.id, '2026-08-20', at('2026-08-20'));
      expect(await b.place()).toBe('ACTIVE');
    });

    it('does not fill the days between two plans', async () => {
      const b = await buyer('Evaluación en medio');
      await b.pay(eightClasses.id, '2026-06-01', at('2026-06-01'));
      // The plan ends on 30 June.
      await payEvaluation(b.clientId, '2026-07-02');
      await b.night(at('2026-07-20'));
      expect(await b.place()).toBe('LOST');
    });
  });
});
