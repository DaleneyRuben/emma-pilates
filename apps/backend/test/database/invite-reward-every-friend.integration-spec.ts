import { createPrismaOversight } from '../../src/booking/administration/prisma-oversight';
import {
  at,
  startInviteRewardWorld,
  type InviteRewardWorld,
} from './invite-reward-test-support';

// Owner, 2026-12-24 (R22): the host wins a class for every new friend who uses
// her code and buys her first Plan, with a free class or without one. The
// number of the month is only about the free classes.
describe('the class a host wins for every friend who buys', () => {
  let world: InviteRewardWorld;

  beforeAll(async () => {
    world = await startInviteRewardWorld();
  });
  afterAll(() => world?.stop());

  it('wins one for each, also from those the month left without a free class', async () => {
    const host = await world.newClient('Renata');
    const sale = await world.buys(host, '2026-09-21');
    const friends = [
      await world.friendOf(host, '2026-09-22', 'Ana'),
      await world.friendOf(host, '2026-09-23', 'Sofía'),
      await world.friendOf(host, '2026-09-24', 'Elena'),
    ];
    expect(await Promise.all(friends.map(world.hasPass))).toEqual([
      true,
      false,
      false,
    ]);

    for (const friend of friends) await world.buys(friend, '2026-09-25');
    await world.work('2026-09-25');
    await world.work('2026-09-26');

    await expect(world.prizes(host)).resolves.toEqual([sale, sale, sale]);
    await expect(world.notices(host)).resolves.toHaveLength(3);
    await expect(
      world.commands(at('2026-09-26')).readReferrals(host),
    ).resolves.toMatchObject({
      monthlyInviteLimit: 1,
      monthlyFreeClassesGiven: 1,
      monthlyInvitesLeft: 0,
      referrals: [
        { invitationStatus: 'bought', inviteReward: 'granted' },
        { invitationStatus: 'bought', inviteReward: 'granted' },
        { invitationStatus: 'bought', inviteReward: 'granted' },
      ],
    });
  });

  it('wins both when two friends buy at once, with the work running', async () => {
    const host = await world.newClient('Renata');
    const sale = await world.buys(host, '2026-09-21');
    const friends = [
      await world.friendOf(host, '2026-09-22', 'Ana'),
      await world.friendOf(host, '2026-09-23', 'Sofía'),
      await world.friendOf(host, '2026-09-24', 'Elena'),
    ];
    const results = await Promise.allSettled([
      ...friends.map((friend) => world.buys(friend, '2026-09-25')),
      world.work('2026-09-25'),
      world.work('2026-09-25'),
    ]);
    expect(results.map(({ status }) => status)).toEqual(
      results.map(() => 'fulfilled'),
    );
    await world.work('2026-09-25');
    await expect(world.prizes(host)).resolves.toEqual([sale, sale, sale]);
  });

  it.each([
    ['with a free class', '2026-09-22', true],
    ['without one', '2026-09-23', false],
  ])(
    'waits for the first Plan of a friend %s who buys a single class',
    async (_name, day, pass) => {
      const host = await world.newClient('Renata');
      const sale = await world.buys(host, '2026-09-21');
      if (!pass) await world.friendOf(host, '2026-09-22', 'Otra');
      const friend = await world.friendOf(host, day);
      await expect(world.hasPass(friend)).resolves.toBe(pass);

      await world.buys(friend, '2026-09-24', world.singleId);
      await world.work('2026-09-24');
      await expect(world.prizes(host)).resolves.toEqual([]);
      await expect(world.notices(host)).resolves.toEqual([]);

      const plan = await world.buys(friend, '2026-09-25');
      await world.work('2026-09-25');
      await expect(world.prizes(host)).resolves.toEqual([sale]);

      // The single class that stays does not hold it.
      await world.voidSale(plan, '2026-09-26');
      await world.work('2026-09-26');
      await expect(world.prizes(host)).resolves.toEqual([]);
    },
  );

  it('keeps every class for the next Plan of a host who never had one', async () => {
    const host = await world.newClient('Renata');
    for (const name of ['Ana', 'Sofía']) {
      await world.buys(
        await world.friendOf(host, '2026-09-22', name),
        '2026-09-23',
      );
    }
    await world.work('2026-09-23');
    await expect(world.prizes(host)).resolves.toEqual([]);
    await expect(world.notices(host)).resolves.toEqual([
      'La sumaremos a tu próximo plan, por invitar a una amiga.',
      'La sumaremos a tu próximo plan, por invitar a una amiga.',
    ]);

    await expect(
      world.commands(at('2026-09-23')).readReferrals(host),
    ).resolves.toMatchObject({
      referrals: [
        { invitationStatus: 'bought', inviteReward: 'owed' },
        { invitationStatus: 'bought', inviteReward: 'owed' },
      ],
    });

    const sale = await world.buys(host, '2026-09-24');
    await world.work('2026-09-24');
    await expect(world.prizes(host)).resolves.toEqual([sale, sale]);
    await expect(world.notices(host)).resolves.toHaveLength(2);
  });

  it('collects every class owed by friends who had their free one', async () => {
    const host = await world.newClient('Renata');
    await world.buys(host, '2026-08-20');
    const friends = [
      await world.friendOf(host, '2026-08-22', 'Ana'),
      await world.friendOf(host, '2026-09-10', 'Sofía'),
    ];
    expect(await Promise.all(friends.map(world.hasPass))).toEqual([true, true]);
    await world.ends(host, '2026-09-18');
    for (const friend of friends) await world.buys(friend, '2026-09-20');

    const next = await world.buys(host, '2026-09-21');
    await expect(world.prizes(host)).resolves.toEqual([next, next]);
  });

  it('counts a code the desk adds after she bought, and only once', async () => {
    const host = await world.newClient('Renata');
    const other = await world.newClient('Otra anfitriona');
    const sale = await world.buys(host, '2026-09-21');
    await world.buys(other, '2026-09-21');
    const friend = await world.newClient('Sin código');
    await world.activate(friend, '2026-09-22');
    await world.buys(friend, '2026-09-23');
    await world.moveCode(friend, host, '2026-09-24');
    await world.work('2026-09-24');
    await expect(world.prizes(host)).resolves.toEqual([sale]);

    await world.moveCode(friend, other, '2026-09-25');
    await world.work('2026-09-25');
    await expect(world.prizes(host)).resolves.toEqual([sale]);
    await expect(world.prizes(other)).resolves.toEqual([]);
  });

  it('still waits for the host when the friend closes her account', async () => {
    const host = await world.newClient('Renata');
    const friend = await world.friendOf(host, '2026-09-22');
    await world.buys(friend, '2026-09-23');
    await expect(world.notices(host)).resolves.toHaveLength(1);
    const closed = { deletedAt: at('2026-09-24') };
    await world.prisma.account.update({
      where: { id: friend.accountId },
      data: closed,
    });
    await world.prisma.client.update({
      where: { id: friend.clientId },
      data: closed,
    });

    const sale = await world.buys(host, '2026-09-25');
    await world.work('2026-09-25');
    await expect(world.prizes(host)).resolves.toEqual([sale]);
  });

  it('waits until the friend activates her account', async () => {
    const host = await world.newClient('Renata');
    const sale = await world.buys(host, '2026-09-21');
    const friend = await world.invited(host);
    await world.buys(friend, '2026-09-22');
    await world.work('2026-09-22');
    await expect(world.prizes(host)).resolves.toEqual([]);

    await world.activate(friend, '2026-09-23');
    await world.work('2026-09-23');
    await expect(world.prizes(host)).resolves.toEqual([sale]);
  });

  it('uses no free class of the month for a friend who gets none', async () => {
    const host = await world.newClient('Renata');
    await world.buys(host, '2026-09-21');
    const paidFirst = await world.invited(host, 'Pagó antes');
    await world.buys(paidFirst, '2026-09-22');
    await world.activate(paidFirst, '2026-09-22');
    await expect(
      world.commands(at('2026-09-22')).readReferrals(host),
    ).resolves.toMatchObject({
      monthlyFreeClassesGiven: 0,
      monthlyInvitesLeft: 1,
    });
    await expect(
      world.hasPass(await world.friendOf(host, '2026-09-23')),
    ).resolves.toBe(true);
  });

  it('tells the desk where the class of each friend stands', async () => {
    const host = await world.newClient('Renata');
    const friends = [
      await world.friendOf(host, '2026-09-22', 'Compró'),
      await world.friendOf(host, '2026-09-22', 'Solo una clase'),
    ];
    await world.buys(friends[0], '2026-09-23');
    await world.buys(friends[1], '2026-09-23', world.singleId);
    const listed = async () => {
      const { items } = await createPrismaOversight(world.prisma, {
        now: world.lastMoment,
      }).listReferrals({ page: 1, pageSize: 100 }, world.administrator);
      const of = (name: string) =>
        items.find(({ referredName }) => referredName === name);
      return [of('Compró'), of('Solo una clase')];
    };
    await expect(listed()).resolves.toMatchObject([
      { inviteReward: 'owed', inviteRewardGrantedAt: null },
      { inviteReward: 'none', inviteRewardGrantedAt: null },
    ]);
    await world.buys(host, '2026-09-24');
    await world.work('2026-09-24');
    await expect(listed()).resolves.toMatchObject([
      { inviteReward: 'granted', inviteRewardGrantedAt: at('2026-09-24') },
      { inviteReward: 'none' },
    ]);
  });
});
