import { randomUUID } from 'node:crypto';
import { listContactAlerts } from '../../src/booking/first-90-days/list-contact-alerts';
import { createPrismaContactAlerts } from '../../src/booking/first-90-days/prisma-contact-alerts';
import { createFirst90DaysJob } from '../../src/booking/first-90-days/prisma-first-90-days';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import { boliviaDate } from '../../src/time/bolivia-time';
import {
  at,
  day,
  startHealthPauseWorld,
  type HealthPauseWorld,
} from './health-pause-test-support';

// Audit finding 3-A11-03 (owner, 2026-12-23): «7 días sin reservar» holds
// after her first 90 days too, while she has a plan.
describe('Seguimiento after day 90', () => {
  let world: HealthPauseWorld;

  beforeAll(async () => {
    world = await startHealthPauseWorld();
  });
  afterAll(() => world?.stop());

  const listed = async (clientId: string, date: string) => {
    const now = () => at(date);
    await createFirst90DaysJob(world.prisma, now, recordNotification).execute();
    const { items } = await listContactAlerts(world.administrator, {
      now,
      today: boliviaDate,
      findOpen: createPrismaContactAlerts(world.prisma, now).findOpen,
    });
    const item = items.find((one) => one.clientId === clientId);
    // The end of her plan is another matter.
    return item === undefined
      ? null
      : {
          isNew: item.isNew,
          reasons: item.reasons.filter((reason) => !reason.startsWith('plan_')),
        };
  };
  const stopped = { isNew: false, reasons: ['no_booking_7_days'] };

  /** A Client since May whose plan runs from 1 September for 90 days. */
  const regular = async (name: string) => {
    const client = await world.newClient(name);
    await world.sell(client.clientId, '2026-05-01', '2026-05-30');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-11-29');
    return { client, plan };
  };

  it('lists who stopped coming, counted from her last class', async () => {
    const { client, plan } = await regular('Dejó de reservar');
    await world.book(plan, '2026-09-10', { attendance: 'ATTENDED' });

    await expect(listed(client.clientId, '2026-09-16')).resolves.toBeNull();
    await expect(listed(client.clientId, '2026-09-17')).resolves.toEqual(
      stopped,
    );
  });

  it('leaves alone who has a class ahead or no plan', async () => {
    const { client, plan } = await regular('Con clase');
    await world.book(plan, '2026-09-10', { attendance: 'ATTENDED' });
    await world.book(plan, '2026-09-25');
    const former = await world.newClient('Sin plan ya');
    await world.sell(former.clientId, '2026-05-01', '2026-05-30');

    await expect(listed(client.clientId, '2026-09-20')).resolves.toBeNull();
    await expect(listed(former.clientId, '2026-09-20')).resolves.toBeNull();
  });

  it('gives who comes back after months seven days of her new plan', async () => {
    const { client } = await regular('Volvió');

    await expect(listed(client.clientId, '2026-09-07')).resolves.toBeNull();
    await expect(listed(client.clientId, '2026-09-08')).resolves.toEqual(
      stopped,
    );
  });

  it.each([
    ['nobody wrote to her', false],
    ['someone wrote to her', true],
  ])('lists her again on a later plan when %s before', async (_, contacted) => {
    const client = await world.newClient(`Volvió otra vez ${contacted}`);
    await world.sell(client.clientId, '2026-05-01', '2026-05-30');
    await expect(listed(client.clientId, '2026-05-10')).resolves.toMatchObject({
      isNew: true,
    });
    if (contacted) {
      await world.prisma.contactAlert.updateMany({
        where: { clientId: client.clientId, deletedAt: null },
        data: {
          contactedAt: at('2026-05-11'),
          contactedByAccountId: world.administrator.accountId,
        },
      });
    }
    await world.sell(client.clientId, '2026-09-01', '2026-09-30');

    await expect(listed(client.clientId, '2026-09-02')).resolves.toBeNull();
    await expect(listed(client.clientId, '2026-09-08')).resolves.toEqual(
      stopped,
    );
  });

  it('keeps an open one once day 90 passes, and drops it with the plan', async () => {
    const client = await world.newClient('Cruza el día 90');
    await world.sell(client.clientId, '2026-06-20', '2026-10-05');
    await expect(listed(client.clientId, '2026-09-18')).resolves.toMatchObject({
      isNew: true,
    });
    await expect(listed(client.clientId, '2026-09-19')).resolves.toEqual(
      stopped,
    );
    await expect(listed(client.clientId, '2026-10-06')).resolves.toEqual({
      ...stopped,
      reasons: [],
    });
  });

  // No day of a pause is one she could have booked.
  it.each(['health pause', 'normal pause'])(
    'does not count the days of a %s',
    async (kind) => {
      const { client, plan } = await regular(`Con ${kind}`);
      await world.book(plan, '2026-09-10', { attendance: 'ATTENDED' });
      if (kind === 'health pause') {
        await world.prisma.healthPause.create({
          data: {
            clientId: client.clientId,
            subscriptionId: plan.id,
            startsOn: day('2026-09-12'),
            endsOn: day('2026-09-21'),
            requestKey: randomUUID(),
            grantedByAccountId: world.administrator.accountId,
          },
        });
      } else {
        await world.freeze(plan, 'APPROVED', '2026-09-12', '2026-09-21');
      }

      await expect(listed(client.clientId, '2026-09-20')).resolves.toBeNull();
      await expect(listed(client.clientId, '2026-09-26')).resolves.toBeNull();
      await expect(listed(client.clientId, '2026-09-27')).resolves.toEqual(
        stopped,
      );
    },
  );
});
