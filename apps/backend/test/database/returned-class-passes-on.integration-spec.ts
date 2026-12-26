import { randomUUID } from 'node:crypto';
import { fixtures } from './payment-lifecycle-test-support';
import {
  after,
  renewalStart,
  type ReturnedClassesWorld,
  startReturnedClassesWorld,
} from './returned-classes-test-support';

const cutOld = '2026-09-01 → 2026-09-24, 0 + 0';
const renewed = '2026-09-25 → 2026-10-24';

// Owner, 2026-12-23: her Plan was spent, its renewal waits for the review and
// she gets a class back. The new Plan starts the day she bought it for, the
// old one ends the day before, and the class passes to the new one.
describe('a class given back while the renewal is in review', () => {
  let world: ReturnedClassesWorld;
  beforeAll(async () => {
    world = await startReturnedClassesWorld();
  });
  afterAll(async () => {
    await world?.stop();
  });

  it.each([
    'campaign',
    'invite_converted',
    'courtesy',
    'class_return',
  ] as const)(
    'passes an extra class (%s) to the new plan and keeps its origin',
    async (reason) => {
      const { client, old, paymentId } = await world.spentAndRenewed(reason);
      const given = await world.giveExtra(client, old.id, reason);
      await world.confirm(paymentId);
      expect(await world.plansOf(client)).toEqual([
        cutOld,
        `${renewed}, 8 + 1`,
      ]);
      await expect(
        world.prisma.allowanceAdjustment.findMany({
          where: { clientId: client.clientId },
          select: { id: true, reason: true, deletedAt: true },
        }),
      ).resolves.toEqual([
        { id: given.id, reason: reason.toUpperCase(), deletedAt: null },
      ]);
    },
  );

  it('passes a class of the old plan as a returned one', async () => {
    const { client, old, paymentId } = await world.spentAndRenewed('Base');
    await world.giveBase(old.id);
    await world.confirm(paymentId);
    expect(await world.plansOf(client)).toEqual([cutOld, `${renewed}, 8 + 1`]);
    await expect(
      world.prisma.allowanceAdjustment.findFirstOrThrow({
        where: { clientId: client.clientId },
      }),
    ).resolves.toMatchObject({ classes: 1, reason: 'CLASS_RETURN' });
  });

  it('passes several, less the one she already used', async () => {
    const { client, old, paymentId } = await world.spentAndRenewed('Varias');
    await world.giveExtra(client, old.id, 'courtesy', 3);
    const used = await world.bookOn(client, '2026-09-23');
    await world.giveBase(old.id, 2);
    await world.confirm(paymentId);
    expect(await world.plansOf(client)).toEqual([cutOld, `${renewed}, 8 + 4`]);
    expect(await world.paidBy(used.id, old.id)).toBe('BOOKED old');
  });

  // No Plan is unlimited: the largest one is the closest there is.
  it('passes it to the largest plan on sale', async () => {
    const largest = await world.prisma.plan.findFirstOrThrow({
      where: { hiddenAt: null },
      orderBy: { classAllowance: 'desc' },
    });
    const { client, old, paymentId } = await world.spentAndRenewed('Grande', {
      planId: largest.id,
    });
    await world.giveBase(old.id);
    await world.confirm(paymentId);
    const [before, next] = await world.plansOf(client);
    expect(before).toBe(cutOld);
    expect(next).toMatch(new RegExp(`, ${largest.classAllowance} \\+ 1$`));
  });

  const ways = {
    'an extra class': (
      client: Parameters<ReturnedClassesWorld['giveExtra']>[0],
      planId: string,
    ) => world.giveExtra(client, planId, 'campaign'),
    'a class of the plan': (_client: unknown, planId: string) =>
      world.giveBase(planId),
  };

  it.each(Object.entries(ways))(
    'leaves on the old plan what she booked with %s before the new start',
    async (_what, give) => {
      const { client, old, paymentId } = await world.spentAndRenewed('Antes');
      await give(client, old.id);
      const booking = await world.bookOn(client, '2026-09-24');
      await world.confirm(paymentId);
      expect(await world.paidBy(booking.id, old.id)).toBe('BOOKED old');
      expect(await world.plansOf(client)).toEqual([
        cutOld,
        `${renewed}, 8 + 0`,
      ]);
    },
  );

  it.each(Object.entries(ways))(
    'charges to the new plan what she booked with %s from its start on',
    async (_what, give) => {
      const { client, old, paymentId } = await world.spentAndRenewed('Después');
      await give(client, old.id);
      const booking = await world.bookOn(client, '2026-09-25');
      await world.confirm(paymentId);
      expect(await world.paidBy(booking.id, old.id)).toBe('BOOKED new');
      // The class given back pays for it: the eight she bought are whole.
      expect(await world.plansOf(client)).toEqual([
        cutOld,
        `${renewed}, 8 + 0`,
      ]);

      await world.bookings(after(5)).cancel({ bookingId: booking.id }, client);
      expect(await world.plansOf(client)).toEqual([
        cutOld,
        `${renewed}, 8 + 1`,
      ]);
    },
  );

  it('follows the day it starts when the review is late', async () => {
    const { client, old, paymentId } = await world.spentAndRenewed('Tarde');
    await world.giveBase(old.id, 2);
    const early = await world.bookOn(client, '2026-09-25');
    const later = await world.bookOn(client, '2026-09-27');
    // Noon of the 26th.
    await world.confirm(paymentId, after(5 * 24));
    expect(await world.paidBy(early.id, old.id)).toBe('BOOKED old');
    expect(await world.paidBy(later.id, old.id)).toBe('BOOKED new');
    expect(await world.plansOf(client)).toEqual([
      '2026-09-01 → 2026-09-25, 0 + 0',
      '2026-09-26 → 2026-10-25, 8 + 0',
    ]);
  });

  it('counts it once when two administrators confirm together', async () => {
    const { client, old, paymentId } = await world.spentAndRenewed('Dos');
    await world.giveBase(old.id);
    await world.giveExtra(client, old.id, 'campaign');
    await Promise.all([world.confirm(paymentId), world.confirm(paymentId)]);
    expect(await world.plansOf(client)).toEqual([cutOld, `${renewed}, 8 + 2`]);
    await expect(
      world.prisma.auditRecord.count({
        where: { actionCode: 'subscription.classes_moved', targetId: old.id },
      }),
    ).resolves.toBe(1);
  });

  // A pause moves the sale behind the old Plan (booking ADR-0017), which then
  // runs to its end with the class.
  it('confirms, and loses nothing, when a pause was granted meanwhile', async () => {
    const { client, old, paymentId } = await world.spentAndRenewed('Pausa');
    await world.giveBase(old.id);
    await world.grant(client.clientId, '2026-09-23', '2026-09-30', {
      now: after(3),
    });
    await world.confirm(paymentId);
    expect(await world.plansOf(client)).toEqual([
      '2026-09-01 → 2026-10-23, 1 + 0',
      '2026-10-24 → 2026-11-22, 8 + 0',
    ]);
  });

  // Cash has no review: the class was there when she paid, so the old Plan
  // is not spent and keeps it to its end (booking ADR-0005).
  it('keeps the class on the old plan when she renews in cash after it', async () => {
    const client = await world.newClient('Efectivo');
    const old = await world.sell(
      client.clientId,
      '2026-09-01',
      '2026-10-15',
      0,
    );
    await world.giveBase(old.id);
    await world.commands(after(3)).recordCashPayment(
      {
        clientId: client.clientId,
        planId: (
          await world.prisma.plan.findFirstOrThrow({
            where: { classAllowance: 8 },
          })
        ).id,
        branchId: fixtures.branches[0].id,
        startsOn: renewalStart,
      },
      world.assistant,
      randomUUID(),
    );
    expect(await world.plansOf(client)).toEqual([
      '2026-09-01 → 2026-10-15, 1 + 0',
      '2026-10-16 → 2026-11-14, 8 + 0',
    ]);
  });

  it('writes who moved what, and nothing when nothing moved', async () => {
    const moved = await world.spentAndRenewed('Con registro');
    await world.giveBase(moved.old.id);
    await world.giveExtra(moved.client, moved.old.id, 'campaign');
    const booking = await world.bookOn(moved.client, '2026-09-26');
    await world.confirm(moved.paymentId);
    const next = await world.prisma.subscription.findFirstOrThrow({
      where: { paymentId: moved.paymentId },
    });
    await expect(
      world.prisma.auditRecord.findFirstOrThrow({
        where: {
          actionCode: 'subscription.classes_moved',
          targetId: moved.old.id,
        },
      }),
    ).resolves.toMatchObject({
      actorAccountId: world.administrator.accountId,
      correlationId: moved.paymentId,
      metadata: {
        clientId: moved.client.clientId,
        toSubscriptionId: next.id,
        classes: 2,
        bookingIds: [booking.id],
        paymentId: moved.paymentId,
      },
    });

    const spent = await world.spentAndRenewed('Sin registro');
    await world.confirm(spent.paymentId);
    await expect(
      world.prisma.auditRecord.count({
        where: {
          actionCode: 'subscription.classes_moved',
          targetId: spent.old.id,
        },
      }),
    ).resolves.toBe(0);
  });
});
