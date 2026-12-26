import { PrismaBookingCommands } from '../../src/booking/commands/prisma-booking-commands';
import { moveRewardedPasses } from '../../src/booking/payments/moved-classes';
import {
  at,
  startInviteRewardWorld,
  type InviteRewardWorld,
} from './invite-reward-test-support';

// Owner, 2026-12-24 (R22, booking ADR-0021): a class she won is hers. It comes
// back with her next Plan when the one that held it is voided.
describe('the class a host won and the Plan that holds it', () => {
  let world: InviteRewardWorld;

  beforeAll(async () => {
    world = await startInviteRewardWorld();
  });
  afterAll(() => world?.stop());

  describe('when the Plan that holds them is voided', () => {
    it('gives them back with the next one, with a free class or without', async () => {
      const host = await world.newClient('Renata');
      const sale = await world.buys(host, '2026-09-21');
      const friends = [
        await world.friendOf(host, '2026-09-22', 'Ana'),
        await world.friendOf(host, '2026-09-23', 'Sofía'),
        await world.friendOf(host, '2026-09-24', 'Elena'),
      ];
      // The pass is not the first of the classes on that Plan.
      for (const friend of friends.toReversed()) {
        await world.buys(friend, '2026-09-24');
      }
      await expect(world.prizes(host)).resolves.toHaveLength(3);

      await world.voidSale(sale, '2026-09-25');
      await world.work('2026-09-25');
      await expect(world.prizes(host)).resolves.toEqual([]);

      const next = await world.buys(host, '2026-09-26');
      await world.work('2026-09-26');
      await world.work('2026-09-27');
      await expect(world.prizes(host)).resolves.toEqual([next, next, next]);
      await expect(world.notices(host)).resolves.toHaveLength(3);
    });

    it.each([
      ['to another host', true],
      ['to nobody', false],
    ])(
      'gives it back to who won it when the desk moved the code %s',
      async (_name, toAnother) => {
        const host = await world.newClient('Renata');
        const other = await world.newClient('Otra anfitriona');
        await world.buys(other, '2026-09-21');
        const sale = await world.buys(host, '2026-09-21');
        await world.friendOf(host, '2026-09-22', 'Con clase gratis');
        const friend = await world.friendOf(host, '2026-09-23');
        await world.buys(friend, '2026-09-23');
        await world.moveCode(friend, toAnother ? other : null, '2026-09-24');
        await world.voidSale(sale, '2026-09-25');
        await world.work('2026-09-25');
        await expect(world.prizes(other)).resolves.toEqual([]);

        // Both hosts read what the hourly work will do.
        const rewardIn = async (one: typeof host) =>
          (
            await world.commands(at('2026-09-25')).readReferrals(one)
          ).referrals.find(
            ({ referredClientId }) => referredClientId === friend.clientId,
          )?.inviteReward;
        await expect(rewardIn(host)).resolves.toBe('owed');

        const next = await world.buys(host, '2026-09-26');
        await world.work('2026-09-26');
        await world.work('2026-09-27');
        await expect(world.prizes(host)).resolves.toEqual([next]);
        await expect(world.prizes(other)).resolves.toEqual([]);
      },
    );

    it.each(['her own sale first', 'the sale of the host first'])(
      'goes to the new host when the friend’s sale was voided too: %s',
      async (order) => {
        const host = await world.newClient('Renata');
        const other = await world.newClient('Otra anfitriona');
        const others = await world.buys(other, '2026-09-21');
        const sale = await world.buys(host, '2026-09-21');
        await world.friendOf(host, '2026-09-22', 'Con clase gratis');
        const friend = await world.friendOf(host, '2026-09-23');
        const bought = await world.buys(friend, '2026-09-23');
        const [first, second] =
          order === 'her own sale first' ? [bought, sale] : [sale, bought];
        await world.voidSale(first, '2026-09-24');
        await world.voidSale(second, '2026-09-25');
        await world.moveCode(friend, other, '2026-09-25');
        await world.buys(friend, '2026-09-26');
        await world.buys(host, '2026-09-26');
        await world.work('2026-09-26');
        await expect(world.prizes(other)).resolves.toEqual([others]);
        await expect(world.prizes(host)).resolves.toEqual([]);
      },
    );

    it.each([
      ['took that class', true, 0],
      ['only booked it', false, 1],
    ])('when she %s', async (_name, taken, back) => {
      const host = await world.newClient('Renata');
      const sale = await world.buys(host, '2026-09-21');
      await world.friendOf(host, '2026-09-22', 'Con clase gratis');
      await world.buys(await world.friendOf(host, '2026-09-23'), '2026-09-23');
      await expect(world.prizes(host)).resolves.toEqual([sale]);
      await world.prisma.subscription.updateMany({
        where: { paymentId: sale },
        data: { remainingClassAllowance: 0 },
      });
      const session = await world.prisma.session.findFirstOrThrow({
        where: {
          state: 'SCHEDULED',
          startsAt: { gt: at('2026-09-24'), lt: at('2026-09-26') },
          bookings: { none: {} },
        },
      });
      await new PrismaBookingCommands(world.prisma, () =>
        at('2026-09-23'),
      ).create({ sessionId: session.id }, host);
      // The database stamps it with the real day, months after this one.
      await world.prisma.booking.updateMany({
        where: { clientId: host.clientId },
        data: { createdAt: at('2026-09-23') },
      });

      const voidedOn = taken ? '2026-09-27' : '2026-09-24';
      await world.voidSale(sale, voidedOn);
      await world.buys(host, '2026-09-28');
      await world.work('2026-09-28');
      const live = await world.prizes(host);
      expect(live.filter((paymentId) => paymentId !== sale)).toHaveLength(back);
      expect(live).toHaveLength(1);
    });
  });

  it('leaves the pass of one friend when the class of another changes Plan', async () => {
    const host = await world.newClient('Renata');
    await world.buys(host, '2026-08-20');
    const withPass = await world.friendOf(
      host,
      '2026-08-22',
      'Con clase gratis',
    );
    await world.ends(host, '2026-09-18');
    await world.buys(withPass, '2026-09-20');
    // Her next Plan collects that class and wins another with no pass.
    await world.buys(host, '2026-09-21');
    const passless = await world.invited(host, 'Pagó antes');
    await world.buys(passless, '2026-09-22');
    await world.activate(passless, '2026-09-22');
    await world.work('2026-09-22');
    const classes = await world.prisma.allowanceAdjustment.findMany({
      where: { clientId: host.clientId, reason: 'INVITE_CONVERTED' },
      orderBy: { createdAt: 'asc' },
    });
    expect(classes).toHaveLength(2);
    const from = classes[1].subscriptionId;
    const rewardedOn = async () =>
      (
        await world.prisma.guestPass.findFirstOrThrow({
          where: { friendClientId: withPass.clientId },
        })
      ).rewardSubscriptionId;
    const { id: to } = await world.prisma.subscription.findFirstOrThrow({
      where: { clientId: host.clientId, id: { not: from } },
    });
    const move = (grant: (typeof classes)[number]) =>
      world.prisma.$transaction((transaction) =>
        moveRewardedPasses(transaction, { from, to, grants: [grant] }),
      );
    await move(classes[1]);
    await expect(rewardedOn()).resolves.toBe(from);
    await move(classes[0]);
    await expect(rewardedOn()).resolves.toBe(to);
  });
});
