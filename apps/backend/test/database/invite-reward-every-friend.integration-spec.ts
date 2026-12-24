import { randomUUID } from 'node:crypto';
import { createPrismaClientAcquisitionStore } from '../../src/booking/acquisition/prisma-acquisition-stores';
import { createPrismaOversight } from '../../src/booking/administration/prisma-oversight';
import { PrismaBookingCommands } from '../../src/booking/commands/prisma-booking-commands';
import { openGuestPassForVerifiedClient } from '../../src/booking/payments/open-verified-guest-pass';
import { createPrismaVoidPayment } from '../../src/booking/payments/prisma-void-payment';
import { createHostRewardJob } from '../../src/booking/payments/reward-hosts-without-pass';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import { auditActorOf } from '../../src/system-identity/authentication/audit-actor';
import type { AuthenticatedPrincipal } from '../../src/system-identity/authentication/resolve-authenticated-principal';
import {
  fixtures,
  plan as eightClasses,
  startPaymentWorld,
  type PaymentWorld,
} from './payment-lifecycle-test-support';

const at = (day: string) => new Date(`${day}T15:00:00.000Z`);

// Owner, 2026-12-24 (R22): the host wins a class for every new friend who uses
// her code and buys her first Plan, with a free class or without one. The
// number of the month is only about the free classes.
describe('the class a host wins for every friend who buys', () => {
  let world: PaymentWorld;
  let administrator: AuthenticatedPrincipal;
  let singleId: string;
  let clock: Date;

  beforeAll(async () => {
    world = await startPaymentWorld();
    administrator = await world.staffPrincipal('paola.mendoza@example.com');
    singleId = randomUUID();
    await world.prisma.plan.create({
      data: {
        id: singleId,
        name: `Clase suelta ${singleId}`,
        durationDays: 30,
        classAllowance: 1,
        priceCentavos: 8_000,
        displayOrder: 90,
      },
    });
    // No gift in the way of the classes these cases count.
    await world.setFounderPlaces(0);
  });
  afterAll(() => world?.stop());
  beforeEach(() => {
    clock = at('2026-09-21');
  });

  type Person = Awaited<ReturnType<PaymentWorld['newClient']>>;

  const buys = async (
    { clientId }: Person,
    day: string,
    planId = eightClasses.id,
  ) => {
    clock = at(day);
    const { id } = await world
      .commands(clock)
      .recordCashPayment(
        { clientId, planId, branchId: fixtures.branches[0].id },
        administrator,
        randomUUID(),
      );
    return id;
  };
  const useCodeOf = (friend: Person, host: Person) =>
    world.prisma.clientAcquisition.create({
      data: {
        clientId: friend.clientId,
        declaredChannel: 'FRIEND',
        channel: 'FRIEND',
        referralCode: 'RENATA',
        referrerClientId: host.clientId,
      },
    });
  const activate = async (friend: Person, day: string) => {
    clock = at(day);
    await world.prisma.account.update({
      where: { id: friend.accountId },
      data: { activatedAt: clock },
    });
    await world.prisma.$transaction((transaction) =>
      openGuestPassForVerifiedClient(transaction, {
        friendClientId: friend.clientId,
        authorAccountId: friend.accountId,
        now: clock,
      }),
    );
  };
  const invited = async (host: Person, name = 'Ana Amiga') => {
    const friend = await world.newClient(name);
    await world.prisma.account.update({
      where: { id: friend.accountId },
      data: { activatedAt: null },
    });
    await useCodeOf(friend, host);
    await world.prisma.referral.create({
      data: {
        referrerClientId: host.clientId,
        referredClientId: friend.clientId,
        createdAt: clock,
      },
    });
    return friend;
  };
  const friendOf = async (host: Person, day: string, name?: string) => {
    const friend = await invited(host, name);
    await activate(friend, day);
    return friend;
  };
  const work = (day: string) =>
    createHostRewardJob(
      world.prisma,
      () => at(day),
      recordNotification,
    ).execute();
  const voidSale = (paymentId: string, day: string) =>
    createPrismaVoidPayment(world.prisma).voidPayment({
      paymentId,
      reason: 'Error',
      actor: auditActorOf(administrator),
      now: at(day),
    });
  /** The sale behind the Plan that holds each class she won. */
  const prizes = async ({ clientId }: Person) =>
    (
      await world.prisma.allowanceAdjustment.findMany({
        where: { clientId, reason: 'INVITE_CONVERTED', deletedAt: null },
        select: { subscription: { select: { paymentId: true } } },
      })
    ).map(({ subscription }) => subscription.paymentId);
  const hasPass = async ({ clientId }: Person) =>
    (await world.prisma.guestPass.count({
      where: { friendClientId: clientId, deletedAt: null },
    })) > 0;
  const notices = async ({ accountId }: Person) =>
    (
      await world.prisma.notification.findMany({
        where: { accountId, type: 'guest_pass_reward' },
        select: { message: true },
      })
    ).map(({ message }) => message);
  /** Her Plan runs out that day. */
  const ends = ({ clientId }: Person, day: string) =>
    world.prisma.subscription.updateMany({
      where: { clientId, state: 'ACTIVE' },
      data: { endsOn: new Date(day), state: 'EXPIRED', expiredAt: at(day) },
    });

  it('wins one for each, also from those the month left without a free class', async () => {
    const host = await world.newClient('Renata');
    const sale = await buys(host, '2026-09-21');
    const friends = [
      await friendOf(host, '2026-09-22', 'Ana'),
      await friendOf(host, '2026-09-23', 'Sofía'),
      await friendOf(host, '2026-09-24', 'Elena'),
    ];
    expect(await Promise.all(friends.map(hasPass))).toEqual([
      true,
      false,
      false,
    ]);

    for (const friend of friends) await buys(friend, '2026-09-25');
    await work('2026-09-25');
    await work('2026-09-26');

    await expect(prizes(host)).resolves.toEqual([sale, sale, sale]);
    await expect(notices(host)).resolves.toHaveLength(3);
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
    const sale = await buys(host, '2026-09-21');
    const friends = [
      await friendOf(host, '2026-09-22', 'Ana'),
      await friendOf(host, '2026-09-23', 'Sofía'),
      await friendOf(host, '2026-09-24', 'Elena'),
    ];
    const results = await Promise.allSettled([
      ...friends.map((friend) => buys(friend, '2026-09-25')),
      work('2026-09-25'),
      work('2026-09-25'),
    ]);
    expect(results.map(({ status }) => status)).toEqual(
      results.map(() => 'fulfilled'),
    );
    await work('2026-09-25');
    await expect(prizes(host)).resolves.toEqual([sale, sale, sale]);
  });

  it.each([
    ['with a free class', '2026-09-22', true],
    ['without one', '2026-09-23', false],
  ])(
    'waits for the first Plan of a friend %s who buys a single class',
    async (_name, day, pass) => {
      const host = await world.newClient('Renata');
      const sale = await buys(host, '2026-09-21');
      if (!pass) await friendOf(host, '2026-09-22', 'Otra');
      const friend = await friendOf(host, day);
      await expect(hasPass(friend)).resolves.toBe(pass);

      await buys(friend, '2026-09-24', singleId);
      await work('2026-09-24');
      await expect(prizes(host)).resolves.toEqual([]);
      await expect(notices(host)).resolves.toEqual([]);

      const plan = await buys(friend, '2026-09-25');
      await work('2026-09-25');
      await expect(prizes(host)).resolves.toEqual([sale]);

      // The single class that stays does not hold it.
      await voidSale(plan, '2026-09-26');
      await work('2026-09-26');
      await expect(prizes(host)).resolves.toEqual([]);
    },
  );

  it('keeps every class for the next Plan of a host who never had one', async () => {
    const host = await world.newClient('Renata');
    for (const name of ['Ana', 'Sofía']) {
      await buys(await friendOf(host, '2026-09-22', name), '2026-09-23');
    }
    await work('2026-09-23');
    await expect(prizes(host)).resolves.toEqual([]);
    await expect(notices(host)).resolves.toEqual([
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

    const sale = await buys(host, '2026-09-24');
    await work('2026-09-24');
    await expect(prizes(host)).resolves.toEqual([sale, sale]);
    await expect(notices(host)).resolves.toHaveLength(2);
  });

  it('collects every class owed by friends who had their free one', async () => {
    const host = await world.newClient('Renata');
    await buys(host, '2026-08-20');
    const friends = [
      await friendOf(host, '2026-08-22', 'Ana'),
      await friendOf(host, '2026-09-10', 'Sofía'),
    ];
    expect(await Promise.all(friends.map(hasPass))).toEqual([true, true]);
    await ends(host, '2026-09-18');
    for (const friend of friends) await buys(friend, '2026-09-20');

    const next = await buys(host, '2026-09-21');
    await expect(prizes(host)).resolves.toEqual([next, next]);
  });

  it('counts a code the desk adds after she bought, and only once', async () => {
    const host = await world.newClient('Renata');
    const other = await world.newClient('Otra anfitriona');
    const sale = await buys(host, '2026-09-21');
    await buys(other, '2026-09-21');
    const code = async ({ clientId }: Person) => {
      const { referralCode } = await world.prisma.client.update({
        where: { id: clientId },
        data: { referralCode: randomUUID().slice(0, 8).toUpperCase() },
      });
      return referralCode;
    };
    const friend = await world.newClient('Sin código');
    await activate(friend, '2026-09-22');
    await buys(friend, '2026-09-23');
    const correct = async (referralCode: string, day: string) =>
      createPrismaClientAcquisitionStore(world.prisma).correct({
        clientId: friend.clientId,
        declaredChannel: 'friend',
        referralCode,
        actor: {
          accountId: administrator.accountId,
          role: 'administrator',
        },
        occurredAt: at(day),
      });
    await correct(await code(host), '2026-09-24');
    await work('2026-09-24');
    await expect(prizes(host)).resolves.toEqual([sale]);

    await correct(await code(other), '2026-09-25');
    await work('2026-09-25');
    await expect(prizes(host)).resolves.toEqual([sale]);
    await expect(prizes(other)).resolves.toEqual([]);
  });

  it('waits until the friend activates her account', async () => {
    const host = await world.newClient('Renata');
    const sale = await buys(host, '2026-09-21');
    const friend = await invited(host);
    await buys(friend, '2026-09-22');
    await work('2026-09-22');
    await expect(prizes(host)).resolves.toEqual([]);

    await activate(friend, '2026-09-23');
    await work('2026-09-23');
    await expect(prizes(host)).resolves.toEqual([sale]);
  });

  it('uses no free class of the month for a friend who gets none', async () => {
    const host = await world.newClient('Renata');
    await buys(host, '2026-09-21');
    const paidFirst = await invited(host, 'Pagó antes');
    await buys(paidFirst, '2026-09-22');
    await activate(paidFirst, '2026-09-22');
    await expect(
      world.commands(at('2026-09-22')).readReferrals(host),
    ).resolves.toMatchObject({
      monthlyFreeClassesGiven: 0,
      monthlyInvitesLeft: 1,
    });
    await expect(hasPass(await friendOf(host, '2026-09-23'))).resolves.toBe(
      true,
    );
  });

  describe('when the Plan that holds them is voided', () => {
    it('gives them back with the next one, with a free class or without', async () => {
      const host = await world.newClient('Renata');
      const sale = await buys(host, '2026-09-21');
      const friends = [
        await friendOf(host, '2026-09-22', 'Ana'),
        await friendOf(host, '2026-09-23', 'Sofía'),
        await friendOf(host, '2026-09-24', 'Elena'),
      ];
      // The pass is not the first of the classes on that Plan.
      for (const friend of friends.toReversed()) {
        await buys(friend, '2026-09-24');
      }
      await expect(prizes(host)).resolves.toHaveLength(3);

      await voidSale(sale, '2026-09-25');
      await work('2026-09-25');
      await expect(prizes(host)).resolves.toEqual([]);

      const next = await buys(host, '2026-09-26');
      await work('2026-09-26');
      await work('2026-09-27');
      await expect(prizes(host)).resolves.toEqual([next, next, next]);
      await expect(notices(host)).resolves.toHaveLength(3);
    });

    it.each([
      ['took that class', true, 0],
      ['only booked it', false, 1],
    ])('when she %s', async (_name, taken, back) => {
      const host = await world.newClient('Renata');
      const sale = await buys(host, '2026-09-21');
      await friendOf(host, '2026-09-22', 'Con clase gratis');
      await buys(await friendOf(host, '2026-09-23'), '2026-09-23');
      await expect(prizes(host)).resolves.toEqual([sale]);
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
      await voidSale(sale, voidedOn);
      await buys(host, '2026-09-28');
      await work('2026-09-28');
      const live = await prizes(host);
      expect(live.filter((paymentId) => paymentId !== sale)).toHaveLength(back);
      expect(live).toHaveLength(1);
    });
  });

  it('tells the desk where the class of each friend stands', async () => {
    const host = await world.newClient('Renata');
    const friends = [
      await friendOf(host, '2026-09-22', 'Compró'),
      await friendOf(host, '2026-09-22', 'Solo una clase'),
    ];
    await buys(friends[0], '2026-09-23');
    await buys(friends[1], '2026-09-23', singleId);
    const listed = async () => {
      const { items } = await createPrismaOversight(world.prisma, {
        now: () => clock,
      }).listReferrals({ page: 1, pageSize: 100 }, administrator);
      const of = (name: string) =>
        items.find(({ referredName }) => referredName === name);
      return [of('Compró'), of('Solo una clase')];
    };
    await expect(listed()).resolves.toMatchObject([
      { inviteReward: 'owed', inviteRewardGrantedAt: null },
      { inviteReward: 'none', inviteRewardGrantedAt: null },
    ]);
    await buys(host, '2026-09-24');
    await work('2026-09-24');
    await expect(listed()).resolves.toMatchObject([
      { inviteReward: 'granted', inviteRewardGrantedAt: at('2026-09-24') },
      { inviteReward: 'none' },
    ]);
  });
});
