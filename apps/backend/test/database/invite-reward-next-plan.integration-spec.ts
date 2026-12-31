import { createPrismaOversight } from '../../src/booking/administration/prisma-oversight';
import {
  at,
  startInviteRewardWorld,
  type InviteRewardWorld,
} from './invite-reward-test-support';

describe('the class a host won', () => {
  let world: InviteRewardWorld;
  beforeAll(async () => {
    world = await startInviteRewardWorld();
  });
  afterAll(() => world?.stop());

  /** The host wins on her Plan, pays the next one, and the first is voided. */
  const voidedWithNextPaid = async (freeClass: boolean) => {
    const host = await world.newClient('Lucía');
    const first = await world.buys(host, '2026-09-21');
    const guest = await world.friendOf(host, '2026-09-22', 'Ana');
    const buyer = freeClass
      ? guest
      : await world.friendOf(host, '2026-09-22', 'Sofía');
    await expect(world.hasPass(buyer)).resolves.toBe(freeClass);
    await world.buys(buyer, '2026-09-23');
    await world.work('2026-09-23');
    await expect(world.prizes(host)).resolves.toEqual([first]);
    const next = await world.buys(host, '2026-09-24');
    await expect(world.prizes(host)).resolves.toEqual([first]);
    await world.voidSale(first, '2026-09-25');
    for (const day of ['2026-09-25', '2026-09-26', '2026-10-25'])
      await world.work(day);
    return { host, next };
  };

  it('moves to the Plan she already paid when her friend had a free class', async () => {
    const { host, next } = await voidedWithNextPaid(true);
    await expect(world.prizes(host)).resolves.toEqual([next]);
  });

  it('moves to it when her friend had no free class', async () => {
    const { host, next } = await voidedWithNextPaid(false);
    await expect(world.prizes(host)).resolves.toEqual([next]);
  });

  const rowOf = async (friendClientId: string) => {
    const { items } = await createPrismaOversight(world.prisma, {
      now: () => at('2026-10-20'),
    }).listReferrals({ page: 1, pageSize: 100 }, world.administrator);
    const referral = await world.prisma.referral.findUniqueOrThrow({
      where: { referredClientId: friendClientId },
    });
    return items.find(({ referralId }) => referralId === referral.id);
  };

  it('a single class is not «compró»', async () => {
    const host = await world.newClient('Lucía');
    await world.buys(host, '2026-09-21');
    const friend = await world.friendOf(host, '2026-09-22', 'Caro');
    await world.buys(friend, '2026-09-23', world.singleId);
    await world.work('2026-09-23');
    // The class she wins does follow the rule.
    await expect(world.prizes(host)).resolves.toEqual([]);
    await expect(rowOf(friend.clientId)).resolves.toMatchObject({
      inviteReward: 'none',
      firstPurchaseAt: null,
    });
  });

  it('a Plan bought after the single class gives the date', async () => {
    const host = await world.newClient('Lucía');
    await world.buys(host, '2026-09-21');
    const friend = await world.friendOf(host, '2026-09-22', 'Eva');
    await world.buys(friend, '2026-09-23', world.singleId);
    await world.buys(friend, '2026-09-28');
    await expect(rowOf(friend.clientId)).resolves.toMatchObject({
      inviteReward: 'granted',
      firstPurchaseAt: at('2026-09-28'),
    });
  });

  it('a Plan is «compró»', async () => {
    const host = await world.newClient('Lucía');
    await world.buys(host, '2026-09-21');
    const friend = await world.friendOf(host, '2026-09-22', 'Dani');
    await world.buys(friend, '2026-09-23');
    await expect(rowOf(friend.clientId)).resolves.toMatchObject({
      inviteReward: 'granted',
      firstPurchaseAt: at('2026-09-23'),
    });
  });
});
