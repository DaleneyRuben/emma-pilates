import { randomUUID } from 'node:crypto';
import { HealthPauseError } from '../../src/booking/health-pause/health-pause-errors';
import { PaymentRuleError } from '../../src/booking/payments/payment-errors';
import { createPrismaVoidPayment } from '../../src/booking/payments/prisma-void-payment';
import { createStudioClosures } from '../../src/booking/studio-closures/studio-closures';
import {
  daysOf,
  type CivilRange,
} from '../../src/booking/studio-closures/closed-days';
import { createNotificationsRecorder } from '../../src/notifications/prisma-notification-store';
import {
  startFreezeMovesWorld,
  type FreezeMovesWorld,
} from './freeze-moves-test-support';
import { dates, today } from './health-pause-test-support';
import { plan as eightClasses } from './payment-lifecycle-test-support';

type Step =
  'pause' | 'freeze' | 'closure' | 'renewal' | 'change' | 'remove' | 'void';

const oldPlanDays = 90;
const renewalDays = 30;

type Dates = {
  pause: [string, string];
  renewal: string;
  freeze: [string, string];
  changed: [string, string];
  closure: [string, string];
};

const before: Dates = {
  pause: ['2026-10-05', '2026-10-24'],
  renewal: '2026-09-25',
  freeze: ['2026-10-20', '2026-10-29'],
  changed: ['2026-10-08', '2026-10-30'],
  closure: ['2026-10-10', '2026-10-12'],
};
// The renewal starts in the middle of the pause, which is split.
const inside: Dates = {
  pause: ['2026-09-28', '2026-10-17'],
  renewal: '2026-10-03',
  freeze: ['2026-10-28', '2026-11-06'],
  changed: ['2026-10-06', '2026-10-20'],
  closure: ['2026-10-10', '2026-10-12'],
};
// The studio closes on days of the half that stays with the first plan.
const firstHalf: Dates = {
  ...inside,
  closure: ['2026-09-29', '2026-09-30'],
};

const civil = (date: Date): string => date.toISOString().slice(0, 10);

const ordersOf = (steps: Step[]): Step[][] =>
  steps.length < 2
    ? [steps]
    : steps.flatMap((step, index) =>
        ordersOf(steps.filter((_, other) => other !== index)).map((rest) => [
          step,
          ...rest,
        ]),
      );

const afterwards: Step[][] = [
  [],
  ['change'],
  ['remove'],
  ['void'],
  ['change', 'void'],
  ['change', 'void', 'remove'],
  ['remove', 'void'],
  ['void', 'change', 'remove'],
];

// Audit group 1.4: whatever the order, she keeps every day she paid for. A
// day counts when the plan covers it, the studio opens and she is not paused.
describe('paid days after a pause, a closure, a renewal and a void', () => {
  let world: FreezeMovesWorld;
  let branchId: string;

  beforeAll(async () => {
    world = await startFreezeMovesWorld();
    ({ branchId } = await world.prisma.session.findFirstOrThrow({
      select: { branchId: true },
    }));
  });
  afterAll(() => world?.stop());

  const start = async (when: Dates) => {
    const client = await world.newClient('Combinada');
    const plan = await world.sell(
      client.clientId,
      '2026-09-01',
      '2026-11-29',
      1,
    );
    let paymentId = '';
    // One step after another: a closure of the same instant as a cut would
    // count as older than it.
    let clock = today;
    const tick = () => (clock = new Date(clock.getTime() + 60_000));
    const livePause = () =>
      // None is left when the void of its own plan ended it.
      world.prisma.healthPause.findFirst({
        where: {
          clientId: client.clientId,
          deletedAt: null,
          startsOn: { gte: today },
        },
        orderBy: { startsOn: 'desc' },
        select: { id: true, version: true },
      });
    const run: Record<Step, () => Promise<unknown>> = {
      pause: () =>
        world.grant(client.clientId, ...when.pause, {
          now: tick(),
        }),
      freeze: async () => {
        const { id } = await world.ask(client, plan, ...when.freeze, tick());
        await world.approve(id, tick());
      },
      closure: () =>
        createStudioClosures(world.prisma, {
          now: tick,
          recordNotifications: createNotificationsRecorder(null),
          cancelEvaluation: () => Promise.reject(new Error('no evaluations')),
        }).close(
          {
            branchId,
            ...dates(...when.closure),
            reason: 'blockades',
            customReason: null,
            addsDays: true,
            requestKey: randomUUID(),
          },
          world.administrator,
        ),
      renewal: async () => {
        await world.prisma.subscription.update({
          where: { id: plan.id },
          data: { remainingClassAllowance: 0 },
        });
        const sale = await world.commands(tick()).recordCashPayment(
          {
            clientId: client.clientId,
            planId: eightClasses.id,
            branchId,
            startsOn: when.renewal,
          },
          world.administrator,
          randomUUID(),
        );
        paymentId = sale.id;
      },
      change: async () => {
        const pause = await livePause();
        return (
          pause &&
          world
            .pauses(tick())
            .change(
              { ...pause, ...dates(...when.changed) },
              world.administrator,
            )
        );
      },
      remove: async () => {
        const pause = await livePause();
        return pause && world.pauses(tick()).end(pause, world.administrator);
      },
      void: () =>
        createPrismaVoidPayment(world.prisma).voidPayment({
          paymentId,
          reason: 'Error',
          actor: {
            accountId: world.administrator.accountId,
            role: 'ADMINISTRATOR',
            impersonationId: null,
          },
          now: tick(),
        }),
    };
    return { client, planId: plan.id, run };
  };

  const usableDays = async (
    clientId: string,
    plan: CivilRange,
  ): Promise<number> => {
    const where = { clientId, deletedAt: null };
    const away = [
      ...(await world.prisma.healthPause.findMany({ where })),
      ...(await world.prisma.freeze.findMany({
        where: { ...where, state: 'APPROVED' },
      })),
      ...(await world.prisma.studioClosure.findMany()),
    ];
    const lost = new Set(away.flatMap(daysOf));
    return daysOf(plan).filter((day) => !lost.has(day)).length;
  };

  const orders = ordersOf(['pause', 'freeze', 'closure', 'renewal']);
  it.each([
    ...orders.map((order) => ({ name: 'before', when: before, order })),
    // Granted after the renewal it would be of a plan with no classes left.
    ...orders
      .filter((order) => order.indexOf('pause') < order.indexOf('renewal'))
      .flatMap((order) => [
        { name: 'inside', when: inside, order },
        { name: 'closed inside', when: firstHalf, order },
      ]),
  ])('renewing $name the pause: $order', async ({ when, order }) => {
    const wrong: unknown[] = [];
    for (const after of afterwards) {
      // A closure is the whole studio's: it goes before the next client.
      await world.prisma.studioClosureMove.deleteMany();
      await world.prisma.studioClosure.deleteMany();
      const { client, planId, run } = await start(when);
      const done: string[] = [];
      for (const step of [...order, ...after]) {
        // Some are refused, a Freeze on a plan already cut among them.
        await run[step]().then(
          () => done.push(step),
          (error: unknown) => {
            if (
              !(error instanceof PaymentRuleError) &&
              !(error instanceof HealthPauseError)
            ) {
              throw error;
            }
            done.push(`${step}: ${error.code}`);
          },
        );
      }
      const plans = await world.prisma.subscription.findMany({
        where: { clientId: client.clientId, endedByVoid: false },
        orderBy: { startsOn: 'asc' },
      });
      const last = plans.at(-1)!;
      const old = last.id === planId;
      const days = await usableDays(client.clientId, last);
      if (
        civil(last.startsOn) !== (old ? '2026-09-01' : when.renewal) ||
        days !== (old ? oldPlanDays : renewalDays) ||
        (!old && plans[0].endsOn >= last.startsOn)
      ) {
        wrong.push({
          done: done.join(' > '),
          days,
          plans: await world.datesOf(client),
        });
      }
    }
    expect(wrong).toEqual([]);
  });
});
