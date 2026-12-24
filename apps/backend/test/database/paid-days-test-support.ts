import {
  daysOf,
  openDaysIn,
} from '../../src/booking/studio-closures/closed-days';
import { readClosedDays } from '../../src/booking/studio-closures/read-closed-days';
import { startCarriedPauseWorld } from './carried-pause-test-support';

export type Pause = readonly [string, string];

/** The paid days of a renewal, whatever pauses and closures do around it. */
export const startPaidDaysWorld = async () => {
  const world = await startCarriedPauseWorld();

  /** Days of a plan she is neither away nor the studio closed. */
  const usableIn = async (plan: {
    clientId: string;
    startsOn: Date;
    endsOn: Date;
  }) => {
    const where = { clientId: plan.clientId, deletedAt: null };
    const pauses = [
      ...(await world.prisma.healthPause.findMany({ where })),
      ...(await world.prisma.freeze.findMany({
        where: { ...where, state: 'APPROVED' },
      })),
    ];
    return openDaysIn(
      plan,
      new Set([
        ...(await readClosedDays(world.prisma)),
        ...pauses.flatMap(daysOf),
      ]),
    );
  };

  /** A spent quarterly plan with its pauses, and the renewal over it. */
  const renewed = async (
    name: string,
    pauses: { freeze?: Pause; health?: Pause },
    startsOn: string,
  ) => {
    const client = await world.newClient(name);
    const { clientId } = client;
    const plan = await world.sell(clientId, '2026-09-01', '2026-11-29', 1);
    if (pauses.freeze !== undefined) {
      const { id } = await world.ask(client, plan, ...pauses.freeze);
      await world.approve(id);
    }
    if (pauses.health !== undefined) {
      await world.grant(clientId, ...pauses.health);
    }
    const sale = await world.renew(clientId, startsOn);
    const pause = (dates: Pause) =>
      world.grant(clientId, ...dates, { now: world.tick() });
    const read = () =>
      world.prisma.subscription.findUniqueOrThrow({
        where: { paymentId: sale },
      });
    const usable = async () => usableIn(await read());
    return { client, plan, sale, pause, usable, read };
  };

  const healthPauseOn = async (clientId: string, startsOn: string) =>
    (await world.livePauses(clientId)).find(({ dates }) =>
      dates.startsWith(startsOn),
    )!;

  return { ...world, usableIn, renewed, healthPauseOn };
};

export type PaidDaysWorld = Awaited<ReturnType<typeof startPaidDaysWorld>>;
