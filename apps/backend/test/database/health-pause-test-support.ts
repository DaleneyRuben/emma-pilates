import { randomUUID } from 'node:crypto';
import { createHealthPauses } from '../../src/booking/health-pause/health-pauses';
import { HealthPauseError } from '../../src/booking/health-pause/health-pause-errors';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import {
  fixtures,
  plan as eightClasses,
  startPaymentWorld,
} from './payment-lifecycle-test-support';

export const day = (value: string) => new Date(`${value}T00:00:00.000Z`);
/** 09:00 in La Paz. */
export const at = (value: string) => new Date(`${value}T13:00:00.000Z`);
export const dates = (startsOn: string, endsOn: string) => ({
  startsOn: day(startsOn),
  endsOn: day(endsOn),
});

/** Noon of 21 September 2026 in La Paz: the day every spec stands on. */
export const today = new Date('2026-09-21T16:00:00.000Z');

export const pauseCodeOf = async (work: Promise<unknown>): Promise<string> => {
  try {
    await work;
    return 'resolved';
  } catch (error) {
    return error instanceof HealthPauseError ? error.code : String(error);
  }
};

const civil = (date: Date) => date.toISOString().slice(0, 10);

export const startHealthPauseWorld = async () => {
  const world = await startPaymentWorld();
  const { prisma } = world;
  const administrator = await world.staffPrincipal('paola.mendoza@example.com');
  const assistant = await world.staffPrincipal('camila.rojas@example.com');
  const coordinatorAccount = await prisma.account.findFirstOrThrow({
    where: { staffMember: { role: 'COORDINATOR' } },
    select: { email: true },
  });
  const coordinator = await world.staffPrincipal(coordinatorAccount.email);
  const source = await prisma.session.findFirstOrThrow({
    select: { branchId: true, classTypeId: true, trainerStaffMemberId: true },
  });

  const pauses = (now: Date = today) =>
    createHealthPauses(prisma, { now: () => now, recordNotification });

  /** A confirmed cash sale and its plan, with these dates and classes. */
  const sell = async (
    clientId: string,
    startsOn: string,
    endsOn: string,
    classesLeft = 5,
  ) => {
    const paymentId = randomUUID();
    const snapshot = {
      planId: eightClasses.id,
      planNameSnapshot: eightClasses.name,
      durationDaysSnapshot: 90,
    };
    // A confirmed payment and its plan are checked together at the commit.
    const [, plan] = await prisma.$transaction([
      prisma.payment.create({
        data: {
          id: paymentId,
          ...snapshot,
          clientId,
          classAllowanceSnapshot: eightClasses.classAllowance,
          planPriceCentavos: eightClasses.priceCentavos,
          creditAppliedCentavos: 0,
          amountDueCentavos: eightClasses.priceCentavos,
          startsOn: day(startsOn),
          method: 'CASH',
          state: 'CONFIRMED',
          collectedAtBranchId: fixtures.branches[0].id,
          submittedByAccountId: administrator.accountId,
          submittedAt: at(startsOn),
          decidedByAccountId: administrator.accountId,
          decidedAt: at(startsOn),
          createdAt: at(startsOn),
        },
      }),
      prisma.subscription.create({
        data: {
          ...snapshot,
          clientId,
          paymentId,
          originalClassAllowance: eightClasses.classAllowance,
          remainingClassAllowance: classesLeft,
          startsOn: day(startsOn),
          endsOn: day(endsOn),
          activatedAt: at(startsOn),
        },
      }),
    ]);
    return plan;
  };

  // The fixture schedule fills the studio's day, so these take its small
  // hours, ten minutes each.
  const taken = new Map<string, number>();
  const session = (date: string, capacity = 8) => {
    const slot = taken.get(date) ?? 0;
    taken.set(date, slot + 1);
    const startsAt = new Date(
      new Date(`${date}T04:00:00.000Z`).getTime() + slot * 10 * 60_000,
    );
    return prisma.session.create({
      data: {
        ...source,
        startsAt,
        endsAt: new Date(startsAt.getTime() + 10 * 60_000),
        capacity,
      },
      select: { id: true },
    });
  };

  /** A class she booked on that day, already taken off `classesLeft`. */
  const book = async (
    plan: { id: string; clientId: string },
    date: string,
    shape: {
      attendance?: 'ATTENDED' | 'NO_SHOW';
      cancelledAt?: Date;
      sessionId?: string;
    } = {},
  ) => {
    const { cancelledAt, attendance } = shape;
    const sessionId = shape.sessionId ?? (await session(date)).id;
    const booking = await prisma.booking.create({
      data: {
        sessionId,
        clientId: plan.clientId,
        subscriptionId: plan.id,
        createdByAccountId: administrator.accountId,
        createdAt: new Date('2026-08-01T12:00:00.000Z'),
        ...(cancelledAt === undefined
          ? {}
          : {
              state: 'CANCELLED',
              cancelledAt,
              cancelledByAccountId: administrator.accountId,
              cancellationCause: 'CLIENT_REQUEST',
            }),
      },
    });
    if (attendance !== undefined) {
      await prisma.attendanceRecord.create({
        data: {
          bookingId: booking.id,
          outcome: attendance,
          recordedByAccountId: administrator.accountId,
          recordedAt: at(date),
        },
      });
    }
    return booking;
  };

  const freeze = (
    plan: { id: string; clientId: string },
    state: 'REQUESTED' | 'APPROVED',
    startsOn: string,
    endsOn: string,
  ) =>
    prisma.freeze.create({
      data: {
        subscriptionId: plan.id,
        clientId: plan.clientId,
        startsOn: day(startsOn),
        endsOn: day(endsOn),
        reason: 'Viaje',
        state,
        createdAt: at('2026-09-01'),
        ...(state === 'APPROVED'
          ? {
              decidedByAccountId: administrator.accountId,
              decidedAt: at('2026-09-02'),
            }
          : {}),
      },
    });

  const grant = (
    clientId: string,
    startsOn: string,
    endsOn: string,
    options: { now?: Date; note?: string; key?: string } = {},
  ) =>
    pauses(options.now).grant(
      {
        clientId,
        ...dates(startsOn, endsOn),
        note: options.note ?? null,
        requestKey: options.key ?? randomUUID(),
      },
      administrator,
    );

  /** A transfer she sent today for her next plan; confirming it says its start. */
  const sendTransfer = async (
    client: Awaited<ReturnType<typeof world.newClient>>,
    sentAt = today,
  ) => {
    const buyer = world.commands(sentAt);
    const { id: purchaseIntentId } = await buyer.createPurchaseIntent(
      { planId: eightClasses.id },
      client,
      randomUUID(),
    );
    const receipt = await world.readyReceipt(client.accountId);
    await buyer.attachReceipt(
      { purchaseIntentId, imageAssetId: receipt.id },
      client,
      randomUUID(),
    );
    const { id: paymentId } = await buyer.submitTransfer(
      { purchaseIntentId },
      client,
      randomUUID(),
    );
    return async (now: Date) => {
      await world.commands(now).confirmTransfer({ paymentId }, administrator);
      const plan = await prisma.subscription.findFirstOrThrow({
        where: { paymentId },
        select: { startsOn: true },
      });
      return civil(plan.startsOn);
    };
  };

  /** Every plan as «start → end, classes left, state», oldest first. */
  const plansOf = async (clientId: string) =>
    (
      await prisma.subscription.findMany({
        where: { clientId },
        // Two plans sold in the same millisecond keep their order too.
        orderBy: [{ createdAt: 'asc' }, { startsOn: 'asc' }],
      })
    ).map(
      (plan) =>
        `${civil(plan.startsOn)} → ${civil(plan.endsOn)}, ${plan.remainingClassAllowance}, ${plan.state}`,
    );

  const noticesOf = async (accountId: string) =>
    (
      await prisma.notification.findMany({
        where: { accountId, businessEventKey: { startsWith: 'plan-pause:' } },
        orderBy: [{ createdAt: 'asc' }, { businessEventKey: 'asc' }],
      })
    ).map((notice) => notice.message);

  return {
    ...world,
    administrator,
    assistant,
    coordinator,
    pauses,
    sell,
    session,
    book,
    freeze,
    grant,
    sendTransfer,
    plansOf,
    noticesOf,
  };
};

export type HealthPauseWorld = Awaited<
  ReturnType<typeof startHealthPauseWorld>
>;
