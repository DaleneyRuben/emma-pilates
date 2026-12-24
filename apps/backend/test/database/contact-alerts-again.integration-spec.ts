import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { createPrismaContactAlerts } from '../../src/booking/first-90-days/prisma-contact-alerts';
import { createFirst90DaysJob } from '../../src/booking/first-90-days/prisma-first-90-days';
import { listContactAlerts } from '../../src/booking/first-90-days/list-contact-alerts';
import { PrismaClient } from '../../src/generated/prisma/client';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import { boliviaDate } from '../../src/time/bolivia-time';
import {
  DatabaseTestContext,
  startDatabaseTestContext,
} from './database-test-context';
import {
  createBookedSession,
  createClientWithPlan,
} from './first-90-days-test-support';

const at = (day: string) => new Date(`${day}T16:00:00.000Z`);
const day = (value: string) => new Date(`${value}T00:00:00.000Z`);

describe('Contact alerts after a pause and after she came back', () => {
  let context: DatabaseTestContext;
  let prisma: PrismaClient;

  beforeAll(async () => {
    context = await startDatabaseTestContext();
    prisma = new PrismaClient({ adapter: new PrismaPg(context.pool) });
  });

  afterAll(async () => {
    await prisma?.$disconnect();
    await context?.stop();
  });

  const reasonsOn = async (clientId: string, date: string) => {
    const now = () => at(date);
    await createFirst90DaysJob(prisma, now, recordNotification).execute();
    const { items } = await listContactAlerts(
      {
        accountId: 'administrator',
        authenticationSessionId: randomUUID(),
        identity: {
          kind: 'staff',
          staffMemberId: 'administrator',
          role: 'administrator',
          branchIds: [],
        },
      },
      {
        now,
        today: boliviaDate,
        findOpen: createPrismaContactAlerts(prisma, now).findOpen,
      },
    );
    const reasons = items.find((item) => item.clientId === clientId)?.reasons;
    // The end of her Plan is another matter.
    return (reasons ?? [])
      .filter((reason) => !reason.startsWith('plan_'))
      .sort();
  };

  // Audit finding 4-09, booking ADR-0017: paused days are not days of hers.
  it('lists her past the calendar day 90 when a pause covered some', async () => {
    const client = await createClientWithPlan(prisma, {
      name: 'Tuvo pausa',
      startsOn: day('2026-06-20'),
    });
    await prisma.healthPause.create({
      data: {
        clientId: client.clientId,
        subscriptionId: client.subscriptionId,
        startsOn: day('2026-07-01'),
        endsOn: day('2026-07-30'),
        requestKey: randomUUID(),
        grantedByAccountId: client.accountId,
      },
    });

    await expect(reasonsOn(client.clientId, '2026-10-01')).resolves.toEqual(
      expect.arrayContaining(['no_booking_7_days']),
    );
    await expect(reasonsOn(client.clientId, '2026-10-20')).resolves.toEqual([]);
  });

  // Audit finding 4-10.
  it('lists her again when she stops coming a second time', async () => {
    const client = await createClientWithPlan(prisma, {
      name: 'Dejó de venir',
      startsOn: day('2026-08-01'),
    });
    await expect(reasonsOn(client.clientId, '2026-08-09')).resolves.toEqual([
      'no_booking_7_days',
    ]);
    await createBookedSession(prisma, {
      ...client,
      createdAt: at('2026-08-10'),
      startsAt: at('2026-08-12'),
    });

    await expect(reasonsOn(client.clientId, '2026-08-13')).resolves.toEqual([]);
    await expect(reasonsOn(client.clientId, '2026-08-20')).resolves.toEqual([
      'fewer_than_2_classes_by_day_15',
      'no_booking_7_days',
    ]);
    await expect(reasonsOn(client.clientId, '2026-09-05')).resolves.toEqual([
      'fewer_than_2_classes_by_day_15',
      'fewer_than_4_classes_in_first_30_days',
      'no_booking_7_days',
    ]);
    // One of each stays open, and what a booking answered is kept.
    await expect(
      prisma.contactAlert.count({
        where: { clientId: client.clientId, deletedAt: null },
      }),
    ).resolves.toBe(3);
    await expect(
      prisma.contactAlert.count({ where: { clientId: client.clientId } }),
    ).resolves.toBe(4);
  });
});
