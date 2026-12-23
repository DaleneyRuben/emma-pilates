import { randomUUID } from 'node:crypto';
import { lookUpInviteCode } from '../../src/booking/acquisition/invite-code-lookup';
import { readInactiveInvite } from '../../src/booking/client/prisma-inactive-invite';
import { openGuestPassForVerifiedClient } from '../../src/booking/payments/open-verified-guest-pass';
import { createWaitingGuestPassJob } from '../../src/booking/payments/open-waiting-guest-passes';
import { createPrismaVoidPayment } from '../../src/booking/payments/prisma-void-payment';
import { auditActorOf } from '../../src/system-identity/authentication/audit-actor';
import {
  fixtures,
  now,
  plan,
  startPaymentWorld,
  type PaymentWorld,
} from './payment-lifecycle-test-support';

const centro = fixtures.branches.find((branch) => branch.name === 'Centro')!;
const opening = '2026-10-05';
const at = (day: string) => new Date(`${day}T15:00:00.000Z`);

// Owner, 2026-12-23 (booking ADR-0020): an invitation made before the opening
// counts. The friend's free class waits for the first day of the host's paid
// Plan, and the host earns hers when the friend buys, before or after it.
describe('an invitation by a host whose paid Plan starts later', () => {
  let world: PaymentWorld;

  beforeEach(async () => {
    world = await startPaymentWorld();
  });

  afterEach(async () => {
    await world?.stop();
  });

  const buy = async (clientId: string, when = now, startsOn = opening) =>
    world
      .commands(when)
      .recordCashPayment(
        { clientId, planId: plan.id, branchId: centro.id, startsOn },
        await world.staffPrincipal('camila.rojas@example.com'),
        randomUUID(),
      );
  const voidSale = async (paymentId: string, when = now) =>
    createPrismaVoidPayment(world.prisma).voidPayment({
      paymentId,
      reason: 'Venta registrada por error',
      actor: auditActorOf(
        await world.staffPrincipal('paola.mendoza@example.com'),
      ),
      now: when,
    });
  const host = async (paid = true) => {
    const client = await world.newClient('Renata Anfitriona');
    const payment = paid ? await buy(client.clientId) : null;
    return { ...client, paymentId: payment?.id ?? '' };
  };
  // She gives the host's code and verifies her email that day.
  const friend = async (hostId: string, day = '2026-09-22') => {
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
    await world.prisma.referral.create({
      data: {
        referrerClientId: hostId,
        referredClientId: client.clientId,
        createdAt: at(day),
      },
    });
    await world.prisma.account.update({
      where: { id: client.accountId },
      data: { activatedAt: at(day) },
    });
    await world.prisma.$transaction((transaction) =>
      openGuestPassForVerifiedClient(transaction, {
        friendClientId: client.clientId,
        authorAccountId: client.accountId,
        now: at(day),
      }),
    );
    return client;
  };
  const work = (day: string) =>
    createWaitingGuestPassJob(world.prisma, () => at(day)).execute();
  const passOf = (friendClientId: string) =>
    world.prisma.guestPass.findFirst({
      where: { friendClientId, deletedAt: null },
      select: {
        rewardedAt: true,
        courtesySubscription: { select: { startsOn: true, endsOn: true } },
      },
    });
  const prizes = (clientId: string) =>
    world.prisma.allowanceAdjustment.count({
      where: { clientId, reason: 'INVITE_CONVERTED', deletedAt: null },
    });

  it('gives the friend her class the day that Plan starts, not before, once', async () => {
    const renata = await host();
    const ana = await friend(renata.clientId);

    await expect(passOf(ana.clientId)).resolves.toBeNull();
    await expect(work('2026-10-04')).resolves.toEqual({ opened: 0 });
    await expect(work(opening)).resolves.toEqual({ opened: 1 });
    await expect(work(opening)).resolves.toEqual({ opened: 0 });
    await expect(passOf(ana.clientId)).resolves.toMatchObject({
      courtesySubscription: {
        startsOn: new Date(opening),
        endsOn: new Date('2026-11-03'),
      },
    });

    // She buys once she has it: the host's Plan gains one class, as always.
    await buy(ana.clientId, at('2026-10-08'), '2026-10-08');
    await expect(prizes(renata.clientId)).resolves.toBe(1);
  });

  it('gives her nothing when that Plan is voided before it starts', async () => {
    const renata = await host();
    const ana = await friend(renata.clientId);
    await voidSale(renata.paymentId);

    await expect(work(opening)).resolves.toEqual({ opened: 0 });
    await expect(passOf(ana.clientId)).resolves.toBeNull();
  });

  it('gives nothing by a host who had not paid when she registered', async () => {
    const renata = await host(false);
    const ana = await friend(renata.clientId);
    await buy(renata.clientId, at('2026-09-23'));
    await buy(ana.clientId, at('2026-09-24'));

    await expect(work(opening)).resolves.toEqual({ opened: 0 });
    await expect(prizes(renata.clientId)).resolves.toBe(0);
  });

  it('counts one friend a month, by the month each one registered', async () => {
    const renata = await host();
    const ana = await friend(renata.clientId, '2026-09-22');
    const sofia = await friend(renata.clientId, '2026-09-23');
    const elena = await friend(renata.clientId, '2026-10-01');

    await expect(work(opening)).resolves.toEqual({ opened: 2 });
    await expect(passOf(ana.clientId)).resolves.not.toBeNull();
    await expect(passOf(sofia.clientId)).resolves.toBeNull();
    await expect(passOf(elena.clientId)).resolves.not.toBeNull();
    // October is Elena's, though September's pass opened in October too.
    const carla = await friend(renata.clientId, '2026-10-06');
    await expect(passOf(carla.clientId)).resolves.toBeNull();
    await buy(sofia.clientId);
    await expect(prizes(renata.clientId)).resolves.toBe(0);
  });

  it('keeps the month for a friend still waiting when another registers the opening day', async () => {
    const renata = await host();
    await friend(renata.clientId, '2026-10-02');
    const late = await friend(renata.clientId, opening);

    await expect(passOf(late.clientId)).resolves.toBeNull();
    await expect(work(opening)).resolves.toEqual({ opened: 1 });
  });

  it('gives the host her class when the friend buys first, and the friend no free one', async () => {
    const renata = await host();
    const ana = await friend(renata.clientId);
    const first = await buy(ana.clientId, at('2026-09-24'));

    await expect(
      world.prisma.allowanceAdjustment.findMany({
        where: { clientId: renata.clientId, reason: 'INVITE_CONVERTED' },
        select: {
          classes: true,
          subscription: { select: { paymentId: true } },
        },
      }),
    ).resolves.toEqual([
      { classes: 1, subscription: { paymentId: renata.paymentId } },
    ]);
    await expect(work(opening)).resolves.toEqual({ opened: 0 });

    // The sale was a mistake: her class goes, and the friend's waits again.
    await voidSale(first.id, at('2026-09-25'));
    await expect(prizes(renata.clientId)).resolves.toBe(0);
    await expect(work(opening)).resolves.toEqual({ opened: 1 });
    await buy(ana.clientId, at('2026-10-08'), '2026-10-08');
    await expect(prizes(renata.clientId)).resolves.toBe(1);
  });

  it('gives the host one class for each friend, also when she buys twice', async () => {
    const renata = await host();
    const ana = await friend(renata.clientId);
    await buy(ana.clientId, at('2026-09-24'), opening);
    await buy(ana.clientId, at('2026-10-20'), '2026-11-04');

    await expect(prizes(renata.clientId)).resolves.toBe(1);
  });

  it('says her code works, to the host, on the invite page and to the friend', async () => {
    const renata = await host();
    const ana = await friend(renata.clientId);
    const { referralCode } = await world.prisma.client.update({
      where: { id: renata.clientId },
      data: { referralCode: 'RENATA' },
    });
    const invited = async () =>
      (await world.commands().readReferrals(renata)).referrals[0];

    await expect(world.commands().readReferrals(renata)).resolves.toMatchObject(
      { codeActive: true },
    );
    await expect(
      lookUpInviteCode(world.prisma, referralCode, now),
    ).resolves.toMatchObject({ freeClass: true });
    await expect(
      readInactiveInvite(world.prisma, ana.clientId, now),
    ).resolves.toBeNull();
    await expect(invited()).resolves.toMatchObject({
      invitationStatus: 'registered',
      freeClass: true,
    });
    await buy(ana.clientId, at('2026-09-24'));
    await expect(invited()).resolves.toMatchObject({
      invitationStatus: 'bought',
      freeClass: true,
    });
    const sofia = await friend(renata.clientId, '2026-09-25');
    const list = (await world.commands().readReferrals(renata)).referrals;
    expect(
      list.find(({ referredClientId }) => referredClientId === sofia.clientId),
    ).toMatchObject({ invitationStatus: 'registered', freeClass: false });
  });
});
