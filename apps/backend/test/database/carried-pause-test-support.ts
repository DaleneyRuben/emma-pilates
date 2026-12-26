import { randomUUID } from 'node:crypto';
import { createPrismaVoidPayment } from '../../src/booking/payments/prisma-void-payment';
import { createStudioClosures } from '../../src/booking/studio-closures/studio-closures';
import { createNotificationsRecorder } from '../../src/notifications/prisma-notification-store';
import { startFreezeMovesWorld } from './freeze-moves-test-support';
import { dates, today } from './health-pause-test-support';
import { plan as eightClasses } from './payment-lifecycle-test-support';

/** One Client whose spent Plan is renewed, closed over, paused and voided. */
export const startCarriedPauseWorld = async () => {
  const world = await startFreezeMovesWorld();
  const { prisma, administrator } = world;
  const { branchId } = await prisma.session.findFirstOrThrow({
    select: { branchId: true },
  });
  // One step after another: a closure of the same instant as a cut would
  // count as older than it.
  let clock = today;
  const tick = () => (clock = new Date(clock.getTime() + 1_000));

  const spend = (subscriptionId: string) =>
    prisma.subscription.update({
      where: { id: subscriptionId },
      data: { remainingClassAllowance: 0 },
    });

  /** Sold in cash over whatever she has, which has no classes left. */
  const renew = async (clientId: string, startsOn: string) => {
    await prisma.subscription.updateMany({
      where: { clientId },
      data: { remainingClassAllowance: 0 },
    });
    const { id } = await world
      .commands(tick())
      .recordCashPayment(
        { clientId, planId: eightClasses.id, branchId, startsOn },
        administrator,
        randomUUID(),
      );
    return id;
  };

  const voidSale = (paymentId: string) =>
    createPrismaVoidPayment(prisma).voidPayment({
      paymentId,
      reason: 'Error',
      actor: {
        accountId: administrator.accountId,
        role: 'ADMINISTRATOR',
        impersonationId: null,
      },
      now: tick(),
    });

  const close = (startsOn: string, endsOn: string) =>
    createStudioClosures(prisma, {
      now: tick,
      recordNotifications: createNotificationsRecorder(null),
      cancelEvaluation: () => Promise.reject(new Error('no evaluations')),
    }).close(
      {
        branchId,
        ...dates(startsOn, endsOn),
        reason: 'blockades',
        customReason: null,
        addsDays: true,
        requestKey: randomUUID(),
      },
      administrator,
    );

  /** A closure counts for every Client, so each case starts with none. */
  const forgetClosures = async () => {
    await prisma.studioClosureMove.deleteMany();
    await prisma.studioClosure.deleteMany();
  };

  const livePauses = async (clientId: string) =>
    (
      await prisma.healthPause.findMany({
        where: { clientId, deletedAt: null },
        orderBy: { startsOn: 'asc' },
      })
    ).map((pause) => ({
      id: pause.id,
      version: pause.version,
      subscriptionId: pause.subscriptionId,
      dates: [pause.startsOn, pause.endsOn]
        .map((date) => date.toISOString().slice(0, 10))
        .join(' → '),
    }));

  /** Every pause that begins from today on is taken off. */
  const removePauses = async (clientId: string) => {
    for (const { id, version } of await livePauses(clientId)) {
      await world.pauses(tick()).end({ id, version }, administrator);
    }
  };

  const changePause = async (
    pause: { id: string; version: number },
    startsOn: string,
    endsOn: string,
  ) =>
    world.pauses(tick()).change(
      {
        id: pause.id,
        version: pause.version,
        ...dates(startsOn, endsOn),
      },
      administrator,
    );

  return {
    ...world,
    branchId,
    tick,
    spend,
    renew,
    voidSale,
    close,
    forgetClosures,
    livePauses,
    removePauses,
    changePause,
  };
};

export type CarriedPauseWorld = Awaited<
  ReturnType<typeof startCarriedPauseWorld>
>;
