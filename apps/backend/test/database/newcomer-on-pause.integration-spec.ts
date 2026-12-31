import { createPrismaContactLists } from '../../src/booking/first-class/prisma-contact-lists';
import { listContactAlerts } from '../../src/booking/first-90-days/list-contact-alerts';
import { createPrismaContactAlerts } from '../../src/booking/first-90-days/prisma-contact-alerts';
import { createFirst90DaysJob } from '../../src/booking/first-90-days/prisma-first-90-days';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import { boliviaDate } from '../../src/time/bolivia-time';
import {
  startFreezeMovesWorld,
  type FreezeMovesWorld,
} from './freeze-moves-test-support';
import { at } from './health-pause-test-support';

describe('the first days of a new Client on a pause', () => {
  let world: FreezeMovesWorld;
  beforeAll(async () => {
    world = await startFreezeMovesWorld();
  });
  afterAll(async () => {
    await world?.stop();
  });

  /** «Para contactar» › Seguimiento, wired as the API does. */
  const followUp = async (now: Date) => {
    const lists = createPrismaContactLists(world.prisma, { now: () => now });
    return listContactAlerts(world.coordinator, {
      now: () => now,
      today: boliviaDate,
      findOpen: createPrismaContactAlerts(world.prisma, () => now).findOpen,
      onAnotherList: () => lists.beforeFollowUp(world.coordinator),
    });
  };
  const sweep = (now: Date) =>
    createFirst90DaysJob(world.prisma, () => now, recordNotification).execute();
  const reasonsOf = async (clientId: string, now: Date) =>
    (await followUp(now)).items.find((item) => item.clientId === clientId)
      ?.reasons ?? [];

  /** Her 90-day plan starts on the 21st; the 28th is its seventh day. */
  const newcomer = async (pause: 'asked' | 'health' | 'none') => {
    const client = await world.newClient('Carla Nueva');
    const plan = await world.sell(client.clientId, '2026-09-21', '2026-12-19');
    if (pause === 'asked') {
      const { id } = await world.ask(client, plan, '2026-09-23', '2026-10-07');
      await world.approve(id, at('2026-09-22'));
    }
    if (pause === 'health') {
      await world.grant(client.clientId, '2026-09-23', '2026-10-07');
    }
    return client.clientId;
  };

  it('a new Client in her approved pause is not «7 días sin reservar»', async () => {
    const clientId = await newcomer('asked');
    await expect(
      world.prisma.freeze.count({ where: { clientId, state: 'APPROVED' } }),
    ).resolves.toBe(1);
    await sweep(at('2026-09-28'));
    await expect(reasonsOf(clientId, at('2026-09-28'))).resolves.toEqual([]);
  });

  it('a health pause of the same days keeps her out', async () => {
    const clientId = await newcomer('health');
    await sweep(at('2026-09-28'));
    await expect(reasonsOf(clientId, at('2026-09-28'))).resolves.toEqual([]);
  });

  it('without a pause she is listed', async () => {
    const clientId = await newcomer('none');
    await sweep(at('2026-09-28'));
    await expect(reasonsOf(clientId, at('2026-09-28'))).resolves.toEqual([
      'no_booking_7_days',
    ]);
  });

  // Booking ADR-0017: the lifecycle messages wait as long as she is paused.
  it.each([
    ['asked', 0],
    ['health', 0],
    ['none', 1],
  ] as const)('her first messages with a pause %s', async (pause, sent) => {
    const clientId = await newcomer(pause);
    await sweep(at('2026-09-28'));
    await expect(
      world.prisma.lifecycleMessage.count({ where: { clientId } }),
    ).resolves.toBe(sent);
  });
});
