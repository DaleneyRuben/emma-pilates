import { PaymentRuleError } from '../../src/booking/payments/payment-errors';
import { createFreezeReads } from '../../src/booking/payments/prisma-freeze-reads';
import { startHealthPauseWorld, today } from './health-pause-test-support';

export const codeOf = (work: Promise<unknown>): Promise<string> =>
  work.then(
    () => 'resolved',
    (error: unknown) =>
      error instanceof PaymentRuleError ? error.code : String(error),
  );

/** The health pause's world, with a Freeze asked for and approved as in life. */
export const startFreezeMovesWorld = async () => {
  const world = await startHealthPauseWorld();
  type Buyer = Awaited<ReturnType<typeof world.newClient>>;
  type Plan = Awaited<ReturnType<typeof world.sell>>;
  const ask = (
    client: Buyer,
    plan: Plan,
    startsOn: string,
    endsOn: string,
    now = today,
  ) =>
    world
      .commands(now)
      .requestFreeze(
        { subscriptionId: plan.id, startsOn, endsOn, reason: 'Viaje' },
        client,
      );
  const approve = (freezeId: string, now = today) =>
    world
      .commands(now)
      .decideFreeze({ freezeId, decision: 'approved' }, world.administrator);
  const datesOf = async (client: Buyer) =>
    (await world.plansOf(client.clientId)).map((plan) => plan.slice(0, 23));
  const movesOf = async (freezeId: string) =>
    (
      await world.prisma.freezeMove.findMany({
        where: { freezeId },
        orderBy: { createdAt: 'asc' },
        select: { days: true },
      })
    ).map((move) => move.days);
  const review = (freezeId: string) =>
    createFreezeReads(world.prisma, () => today).readFreezeReview(
      { freezeId },
      world.coordinator,
    );

  return { ...world, ask, approve, datesOf, movesOf, review };
};

export type FreezeMovesWorld = Awaited<
  ReturnType<typeof startFreezeMovesWorld>
>;
