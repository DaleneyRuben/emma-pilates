import { randomUUID } from 'node:crypto';
import { lookUpInviteCode } from '../../src/booking/acquisition/invite-code-lookup';
import { clientSubscriptionFreezeReads } from '../../src/booking/client/client-subscription-freeze-reads';
import { readInactiveInvite } from '../../src/booking/client/prisma-inactive-invite';
import { openGuestPassForVerifiedClient } from '../../src/booking/payments/open-verified-guest-pass';
import { createWaitingGuestPassJob } from '../../src/booking/payments/open-waiting-guest-passes';
import { createPrismaStudioSettings } from '../../src/booking/studio-settings/prisma-studio-settings';
import {
  fixtures,
  now,
  plan,
  startPaymentWorld,
  type PaymentWorld,
} from './payment-lifecycle-test-support';

const at = (day: string) => new Date(`${day}T15:00:00.000Z`);
const today = '2026-09-21';
const later = '2026-09-28';

// Owner, 2026-12-24 (R22): nobody is promised a free class the host cannot
// give, and the Administrator changes how many friends a month.
describe('the friends a host may invite in a month', () => {
  let world: PaymentWorld;
  beforeEach(async () => {
    world = await startPaymentWorld();
  });
  afterEach(() => world?.stop());

  const setLimit = async (invitesPerHostPerMonth: number, when = now) => {
    const administrator = await world.staffPrincipal(
      'paola.mendoza@example.com',
    );
    const settings = createPrismaStudioSettings(world.prisma, {
      now: () => when,
    });
    const current = await settings.read(administrator);
    return settings.update(
      {
        expectedVersion: current.version,
        values: {
          minimumBookings: current.minimumBookings,
          taxRatePercent: current.taxRatePercent,
          renewalTargetMonths1To6Percent:
            current.renewalTargetMonths1To6Percent,
          renewalTargetMonths7To12Percent:
            current.renewalTargetMonths7To12Percent,
          renewalTargetFromMonth13Percent:
            current.renewalTargetFromMonth13Percent,
          openingDate: current.openingDate,
          invitesPerHostPerMonth,
        },
      },
      administrator,
    );
  };
  const host = async (startsOn = today) => {
    const client = await world.newClient('Renata Anfitriona');
    await world.commands().recordCashPayment(
      {
        clientId: client.clientId,
        planId: plan.id,
        branchId: fixtures.branches[0].id,
        startsOn,
      },
      await world.staffPrincipal('camila.rojas@example.com'),
      randomUUID(),
    );
    return client;
  };
  const register = async (hostId: string) => {
    const client = await world.newClient('Ana Amiga');
    await world.prisma.clientAcquisition.create({
      data: {
        clientId: client.clientId,
        declaredChannel: 'FRIEND',
        channel: 'FRIEND',
        referralCode: 'RENATA',
        referrerClientId: hostId,
      },
    });
    return client;
  };
  const verify = async (
    client: Awaited<ReturnType<typeof register>>,
    when: Date,
  ) => {
    await world.prisma.$transaction(async (transaction) => {
      await transaction.account.update({
        where: { id: client.accountId },
        data: { activatedAt: when },
      });
      await openGuestPassForVerifiedClient(transaction, {
        friendClientId: client.clientId,
        authorAccountId: client.accountId,
        now: when,
      });
    });
    return client;
  };
  const friend = async (hostId: string, when: Date) =>
    verify(await register(hostId), when);
  const passes = (hostClientId: string) =>
    world.prisma.guestPass.count({ where: { hostClientId, deletedAt: null } });
  const hasPass = async (friendClientId: string) =>
    (await world.prisma.guestPass.count({
      where: { friendClientId, deletedAt: null },
    })) > 0;
  const told = (one: Awaited<ReturnType<typeof host>>, when = now) =>
    world.commands(when).readReferrals(one);
  // As her Inicio reads it (booking.module.ts).
  const reasonOf = (clientId: string) =>
    clientSubscriptionFreezeReads(world.prisma).readInviteWithoutClass(
      clientId,
    );
  const promised = async (hostId: string, when = now) => {
    const { referralCode } = await world.prisma.client.update({
      where: { id: hostId },
      data: { referralCode: 'RENATA' },
    });
    const found = await lookUpInviteCode(world.prisma, referralCode, when);
    expect(found.status).toBe('valid');
    return found.freeClass;
  };

  it('tells the host, the invite page and the second friend that the month is used', async () => {
    const renata = await host();
    await expect(told(renata)).resolves.toMatchObject({
      codeActive: true,
      monthlyInviteLimit: 1,
      monthlyInvitesLeft: 1,
    });
    expect(await told(renata)).not.toHaveProperty('nextInviteOn');
    await expect(promised(renata.clientId)).resolves.toBe(true);

    const ana = await friend(renata.clientId, at('2026-09-22'));
    const sofia = await friend(renata.clientId, at('2026-09-23'));

    await expect(told(renata, at('2026-09-24'))).resolves.toMatchObject({
      codeActive: true,
      monthlyInviteLimit: 1,
      monthlyFreeClassesGiven: 1,
      monthlyInvitesLeft: 0,
      nextInviteOn: '2026-10-01',
    });
    await expect(promised(renata.clientId, at('2026-09-24'))).resolves.toBe(
      false,
    );
    await expect(reasonOf(sofia.clientId)).resolves.toEqual({
      hostFirstName: 'Renata',
      reason: 'monthly_limit',
      registeredOn: '2026-09-23',
    });
    // What the apps on 1.6.0 read keeps its meaning: the host has a Plan.
    await expect(
      readInactiveInvite(world.prisma, sofia.clientId, at('2026-09-24')),
    ).resolves.toBeNull();
    await expect(reasonOf(ana.clientId)).resolves.toBeNull();

    // The next month starts again, by the day in La Paz.
    const lastEvening = new Date('2026-10-01T03:30:00.000Z');
    await expect(promised(renata.clientId, lastEvening)).resolves.toBe(false);
    const october = new Date('2026-10-01T04:30:00.000Z');
    await expect(promised(renata.clientId, october)).resolves.toBe(true);
    await expect(told(renata, october)).resolves.toMatchObject({
      monthlyInvitesLeft: 1,
    });
  });

  it('counts a friend whose class still waits for the host’s Plan', async () => {
    const renata = await host('2026-10-05');
    const ana = await friend(renata.clientId, at('2026-09-22'));
    const sofia = await friend(renata.clientId, at('2026-09-23'));

    await expect(told(renata, at('2026-09-24'))).resolves.toMatchObject({
      monthlyFreeClassesGiven: 1,
      monthlyInvitesLeft: 0,
      nextInviteOn: '2026-10-01',
    });
    await expect(promised(renata.clientId, at('2026-09-24'))).resolves.toBe(
      false,
    );
    await expect(reasonOf(ana.clientId)).resolves.toBeNull();
    await expect(reasonOf(sofia.clientId)).resolves.toMatchObject({
      reason: 'monthly_limit',
    });
  });

  it('says nothing about the month to a friend of a host with no Plan', async () => {
    const renata = await world.newClient('Sin plan');
    const ana = await friend(renata.clientId, at('2026-09-22'));
    await expect(reasonOf(ana.clientId)).resolves.toBeNull();
    await expect(
      readInactiveInvite(world.prisma, ana.clientId, at('2026-09-22')),
    ).resolves.toEqual({ hostFirstName: 'Sin' });
  });

  it('gives no such reason when the code was added after the month was used', async () => {
    const renata = await host();
    const zoe = await world.newClient('Zoe Sin Código');
    await world.prisma.account.update({
      where: { id: zoe.accountId },
      data: { activatedAt: at('2026-09-22') },
    });
    await friend(renata.clientId, at('2026-09-24'));
    // The desk corrects how she met the studio; the month was free that day.
    await world.prisma.clientAcquisition.create({
      data: {
        clientId: zoe.clientId,
        declaredChannel: 'FRIEND',
        channel: 'FRIEND',
        referralCode: 'RENATA',
        referrerClientId: renata.clientId,
      },
    });
    await expect(reasonOf(zoe.clientId)).resolves.toBeNull();
  });

  it('opens as many passes as the number says when friends verify at once', async () => {
    await setLimit(2);
    const renata = await host();
    const friends = await Promise.all(
      [1, 2, 3].map(() => register(renata.clientId)),
    );
    await Promise.all(
      friends.map((one, index) =>
        verify(one, new Date(at('2026-09-22').getTime() - index)),
      ),
    );

    await expect(passes(renata.clientId)).resolves.toBe(2);
    const reasons = await Promise.all(
      friends.map((one) => reasonOf(one.clientId)),
    );
    expect(reasons.filter((reason) => reason !== null)).toHaveLength(1);
  });

  it('takes nothing back when the number goes down', async () => {
    await setLimit(2);
    const running = await host();
    await friend(running.clientId, at('2026-09-22'));
    await friend(running.clientId, at('2026-09-23'));
    const starting = await host(later);
    const waiting = [
      await friend(starting.clientId, at('2026-09-22')),
      await friend(starting.clientId, at('2026-09-23')),
    ];
    await setLimit(1, at('2026-09-24'));

    await expect(passes(running.clientId)).resolves.toBe(2);
    await expect(told(running, at('2026-09-25'))).resolves.toMatchObject({
      monthlyInviteLimit: 1,
      monthlyFreeClassesGiven: 2,
      monthlyInvitesLeft: 0,
    });
    const late = await friend(running.clientId, at('2026-09-25'));
    await expect(hasPass(late.clientId)).resolves.toBe(false);
    // Both classes promised before the change open on the first day.
    await createWaitingGuestPassJob(world.prisma, () => at(later)).execute();
    for (const { clientId } of waiting) {
      await expect(hasPass(clientId)).resolves.toBe(true);
    }
  });

  it('gives nothing to who registered without a class when it goes up', async () => {
    const running = await host();
    await friend(running.clientId, at('2026-09-22'));
    const refused = await friend(running.clientId, at('2026-09-23'));
    const starting = await host(later);
    const waits = await friend(starting.clientId, at('2026-09-22'));
    const passed = await friend(starting.clientId, at('2026-09-23'));
    await setLimit(2, at('2026-09-24'));

    await expect(told(running, at('2026-09-25'))).resolves.toMatchObject({
      monthlyInviteLimit: 2,
      monthlyInvitesLeft: 1,
    });
    // On the first day a new friend verifies before the hourly job runs.
    const fresh = await friend(starting.clientId, at(later));
    await expect(hasPass(fresh.clientId)).resolves.toBe(true);
    await createWaitingGuestPassJob(world.prisma, () => at(later)).execute();
    await expect(hasPass(waits.clientId)).resolves.toBe(true);
    for (const { clientId } of [refused, passed]) {
      await expect(hasPass(clientId)).resolves.toBe(false);
      await expect(reasonOf(clientId)).resolves.toMatchObject({
        reason: 'monthly_limit',
      });
    }
  });
});
