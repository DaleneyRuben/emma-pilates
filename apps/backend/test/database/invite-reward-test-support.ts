import { randomUUID } from 'node:crypto';
import { createPrismaClientAcquisitionStore } from '../../src/booking/acquisition/prisma-acquisition-stores';
import { openGuestPassForVerifiedClient } from '../../src/booking/payments/open-verified-guest-pass';
import { createPrismaVoidPayment } from '../../src/booking/payments/prisma-void-payment';
import { createHostRewardJob } from '../../src/booking/payments/reward-hosts-without-pass';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import { auditActorOf } from '../../src/system-identity/authentication/audit-actor';
import {
  fixtures,
  plan as eightClasses,
  startPaymentWorld,
  type PaymentWorld,
} from './payment-lifecycle-test-support';

export const at = (day: string) => new Date(`${day}T15:00:00.000Z`);

type Person = Awaited<ReturnType<PaymentWorld['newClient']>>;

/** Hosts, their friends and the desk, for the class an invitation wins. */
export const startInviteRewardWorld = async () => {
  const world = await startPaymentWorld();
  const administrator = await world.staffPrincipal('paola.mendoza@example.com');
  const singleId = randomUUID();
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
  // No founder's discount in the way of these sales.
  await world.setFounderPlaces(0);
  let clock = at('2026-09-21');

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
  /** The desk corrects whose code she used; with no host, nobody's. */
  const moveCode = async (friend: Person, host: Person | null, day: string) => {
    const code =
      host === null
        ? null
        : await world.prisma.client.update({
            where: { id: host.clientId },
            data: { referralCode: randomUUID().slice(0, 8).toUpperCase() },
          });
    await createPrismaClientAcquisitionStore(world.prisma).correct({
      clientId: friend.clientId,
      declaredChannel: host === null ? 'instagram' : 'friend',
      referralCode: code?.referralCode ?? null,
      actor: { accountId: administrator.accountId, role: 'administrator' },
      occurredAt: at(day),
    });
  };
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

  return {
    ...world,
    administrator,
    singleId,
    lastMoment: () => clock,
    buys,
    moveCode,
    activate,
    invited,
    friendOf,
    work,
    voidSale,
    prizes,
    hasPass,
    notices,
    ends,
  };
};

export type InviteRewardWorld = Awaited<
  ReturnType<typeof startInviteRewardWorld>
>;
