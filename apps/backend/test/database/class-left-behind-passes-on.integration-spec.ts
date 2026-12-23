import { randomUUID } from 'node:crypto';
import { createLeftBehindClassesJob } from '../../src/booking/payments/left-behind-classes-job';
import { createPrismaCourtesyAccess } from '../../src/booking/payments/prisma-courtesy-access';
import { isolateStoreReview } from '../../src/database/store-review-isolation';
import { runInStoreReviewScope } from '../../src/database/store-review-scope';
import { fixtures } from './payment-lifecycle-test-support';
import {
  after,
  renewalStart,
  type ReturnedClassesWorld,
  startReturnedClassesWorld,
} from './returned-classes-test-support';

const cutOld = '2026-09-01 → 2026-09-24';
const renewed = '2026-09-25 → 2026-10-24';
const voided = '2026-09-25 → 2026-09-24';
const lastDay = after(3 * 24);
const newPlanStarted = after(4 * 24);

// Owner's rule of 2026-12-23, that nothing is lost: a class that comes back
// once the renewal is confirmed serves her until the old Plan ends, and what
// is left then passes to the Plan that cut it short.
describe('a class given back after the renewal was confirmed', () => {
  let world: ReturnedClassesWorld;
  beforeAll(async () => {
    world = await startReturnedClassesWorld();
  });
  afterAll(async () => {
    await world?.stop();
  });

  const sweep = (now = newPlanStarted) =>
    createLeftBehindClassesJob(world.prisma, () => now).execute();

  const confirmed = async (name: string) => {
    const sale = await world.spentAndRenewed(name);
    await world.confirm(sale.paymentId);
    return sale;
  };

  const payInCash = async (clientId: string, hours = 3) => {
    const { id: planId } = await world.prisma.plan.findFirstOrThrow({
      where: { classAllowance: 8 },
    });
    await world.commands(after(hours)).recordCashPayment(
      {
        clientId,
        planId,
        branchId: fixtures.branches[0].id,
        startsOn: renewalStart,
      },
      world.assistant,
      randomUUID(),
    );
  };

  it('stays usable on the old plan to its last day, then passes', async () => {
    const { client, old } = await confirmed('Hasta el final');
    await world.giveBase(old.id);
    await sweep(lastDay);
    expect(await world.plansOf(client)).toEqual([
      `${cutOld}, 1 + 0`,
      `${renewed}, 8 + 0`,
    ]);
    await sweep();
    expect(await world.plansOf(client)).toEqual([
      `${cutOld}, 0 + 0`,
      `${renewed}, 8 + 1`,
    ]);
  });

  it.each(['a class of the plan', 'an extra class'] as const)(
    'passes the class of a booking the studio cancelled (%s)',
    async (source) => {
      const { client, old, paymentId } = await world.spentAndRenewed(source);
      if (source === 'an extra class')
        await world.giveExtra(client, old.id, 'campaign');
      else await world.giveBase(old.id);
      const booking = await world.bookOn(client, '2026-09-24');
      await world.confirm(paymentId);
      const { sessionId } = await world.prisma.booking.findUniqueOrThrow({
        where: { id: booking.id },
      });
      await world
        .bookings(after(5))
        .cancelSession({ sessionId }, world.administrator);
      await sweep();
      expect(await world.paidBy(booking.id, old.id)).toBe('CANCELLED old');
      expect(await world.plansOf(client)).toEqual([
        `${cutOld}, 0 + 0`,
        `${renewed}, 8 + 1`,
      ]);
    },
  );

  it.each(['campaign', 'invite_converted', 'courtesy'] as const)(
    'passes a class added since (%s) and keeps its origin',
    async (reason) => {
      const { client, old } = await confirmed(reason);
      const given = await world.giveExtra(client, old.id, reason);
      await sweep();
      expect(await world.plansOf(client)).toEqual([
        `${cutOld}, 0 + 0`,
        `${renewed}, 8 + 1`,
      ]);
      await expect(
        world.prisma.allowanceAdjustment.findMany({
          where: { clientId: client.clientId },
          select: { id: true, reason: true },
        }),
      ).resolves.toEqual([{ id: given.id, reason: reason.toUpperCase() }]);
    },
  );

  it('passes only what she did not use on the old plan', async () => {
    const { client, old } = await confirmed('Usó una');
    await world.giveExtra(client, old.id, 'courtesy', 2);
    const used = await world.bookOn(client, '2026-09-23', after(5));
    await sweep();
    expect(await world.paidBy(used.id, old.id)).toBe('BOOKED old');
    expect(await world.plansOf(client)).toEqual([
      `${cutOld}, 0 + 0`,
      `${renewed}, 8 + 1`,
    ]);
  });

  it('counts it once when the job runs again or twice together', async () => {
    const { client, old } = await confirmed('Una vez');
    await world.giveBase(old.id);
    await world.giveExtra(client, old.id, 'campaign');
    await Promise.all([sweep(), sweep()]);
    await sweep();
    expect(await world.plansOf(client)).toEqual([
      `${cutOld}, 0 + 0`,
      `${renewed}, 8 + 2`,
    ]);
    await expect(
      world.prisma.auditRecord.findMany({
        where: { actionCode: 'subscription.classes_moved', targetId: old.id },
        select: { actorKind: true, actorAccountId: true },
      }),
    ).resolves.toEqual([{ actorKind: 'WORKER', actorAccountId: null }]);
  });

  it('does the same for a renewal paid in cash', async () => {
    const client = await world.newClient('Efectivo');
    const old = await world.sell(
      client.clientId,
      '2026-09-01',
      '2026-10-15',
      0,
    );
    await payInCash(client.clientId);
    await world.giveBase(old.id);
    await sweep();
    expect(await world.plansOf(client)).toEqual([
      `${cutOld}, 0 + 0`,
      `${renewed}, 8 + 1`,
    ]);
  });

  // Its days were never cut: the next one waited behind it (ADR-0005).
  it('leaves it on a plan that ran to its own end', async () => {
    const client = await world.newClient('Sin corte');
    await world.sell(client.clientId, '2026-09-01', '2026-09-24', 1);
    await world.sell(client.clientId, '2026-09-25', '2026-10-24', 8);
    await sweep();
    expect(await world.plansOf(client)).toEqual([
      `${cutOld}, 1 + 0`,
      `${renewed}, 8 + 0`,
    ]);
  });

  it('gives it back to the old plan when the renewal is voided', async () => {
    const { client, old, paymentId } = await confirmed('Anulada');
    await world.giveBase(old.id);
    await world.giveExtra(client, old.id, 'campaign');
    await sweep();
    await world.voidSale(paymentId, newPlanStarted);
    await sweep(after(5 * 24));
    expect(await world.plansOf(client)).toEqual([
      '2026-09-01 → 2026-10-15, 1 + 1',
      `${voided}, 8 + 0`,
    ]);
  });

  it('gives back both the ones passed at the confirmation and later', async () => {
    const { client, old, paymentId } = await world.spentAndRenewed('Dos veces');
    await world.giveBase(old.id);
    const booking = await world.bookOn(client, '2026-09-27');
    await world.giveExtra(client, old.id, 'campaign');
    await world.confirm(paymentId);
    await world.giveBase(old.id);
    await world.giveExtra(client, old.id, 'courtesy');
    await sweep();
    expect((await world.plansOf(client))[1]).toBe(`${renewed}, 8 + 3`);
    await world.voidSale(paymentId, newPlanStarted);
    expect(await world.paidBy(booking.id, old.id)).toBe('BOOKED old');
    expect(await world.plansOf(client)).toEqual([
      '2026-09-01 → 2026-10-15, 1 + 2',
      `${voided}, 8 + 0`,
    ]);
  });

  it('leaves it on the old plan when the sale was voided first', async () => {
    const { client, old, paymentId } = await confirmed('Anulada antes');
    await world.giveBase(old.id);
    await world.voidSale(paymentId);
    await sweep();
    expect((await world.plansOf(client))[0]).toBe(
      '2026-09-01 → 2026-10-15, 1 + 0',
    );
  });

  // A courtesy is not hers to renew: the paid Plan ends it with whatever it
  // still holds (ADR-0005).
  it('never passes the classes of a courtesy', async () => {
    const client = await world.newClient('Cortesía');
    await createPrismaCourtesyAccess(world.prisma, {
      now: () => after(1),
    }).grant(
      { clientId: client.clientId, endsOn: new Date('2026-10-15') },
      world.administrator,
      randomUUID(),
    );
    await payInCash(client.clientId);
    const before = await world.plansOf(client);
    expect(before[0]).toMatch(/→ 2026-09-24, [1-9]/);
    await sweep();
    expect(await world.plansOf(client)).toEqual(before);
  });

  const courtesyFrom = (clientId: string, startsOn: string) =>
    createPrismaCourtesyAccess(world.prisma, {
      now: () => after(1),
    }).grant(
      {
        clientId,
        startsOn: new Date(startsOn),
        endsOn: new Date('2026-10-15'),
      },
      world.administrator,
      randomUUID(),
    );

  it('passes the class of a plan from before payments were recorded', async () => {
    const { client, old } = await confirmed('Sin pago');
    await world.prisma.subscription.update({
      where: { id: old.id },
      data: { paymentId: null },
    });
    await world.giveBase(old.id);
    await sweep();
    expect(await world.plansOf(client)).toEqual([
      `${cutOld}, 0 + 0`,
      `${renewed}, 8 + 1`,
    ]);
  });

  // A courtesy would end with it: it waits for the Plan she buys next.
  it('never leaves it on a courtesy that cut her plan', async () => {
    const client = await world.newClient('Cortesía encima');
    const old = await world.sell(
      client.clientId,
      '2026-09-01',
      '2026-10-15',
      0,
    );
    await courtesyFrom(client.clientId, '2026-09-23');
    await world.giveBase(old.id);
    await sweep(after(2 * 24));
    const [paid, given] = await world.plansOf(client);
    expect(paid).toMatch(/, 1 \+ 0$/);
    expect(given).toMatch(/ \+ 0$/);
    await payInCash(client.clientId, 3 * 24);
    await sweep();
    const later = await world.plansOf(client);
    expect(later[0]).toMatch(/, 0 \+ 0$/);
    expect(later[1]).toMatch(/ \+ 0$/);
    expect(later[2]).toBe(`${renewed}, 8 + 1`);
  });

  it('follows her to the plan she has now when the renewal is over too', async () => {
    const { client, old, paymentId } = await confirmed('Tres planes');
    await world.prisma.subscription.update({
      where: { paymentId },
      data: { remainingClassAllowance: 0 },
    });
    await world.sell(client.clientId, '2026-10-25', '2026-11-23', 8);
    await world.giveBase(old.id);
    await sweep(after(36 * 24));
    expect(await world.plansOf(client)).toEqual([
      `${cutOld}, 0 + 0`,
      `${renewed}, 0 + 0`,
      '2026-10-25 → 2026-11-23, 8 + 1',
    ]);
  });

  // AFT-039: the worker works for the real studio alone.
  it('does not see the plans of a store reviewer', async () => {
    const { client, old } = await confirmed('Revisora');
    await world.giveBase(old.id);
    await world.prisma.account.update({
      where: { id: client.accountId },
      data: { storeReview: true },
    });
    const real = isolateStoreReview(world.prisma);
    await expect(
      runInStoreReviewScope('real', () =>
        createLeftBehindClassesJob(real, () => newPlanStarted).execute(),
      ),
    ).resolves.toEqual({ moved: 0 });
    expect((await world.plansOf(client))[0]).toBe(`${cutOld}, 1 + 0`);
  });
});
