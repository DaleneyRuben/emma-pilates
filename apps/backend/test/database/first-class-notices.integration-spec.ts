import { randomUUID } from 'node:crypto';
import { createFirst90DaysJob } from '../../src/booking/first-90-days/prisma-first-90-days';
import { createPrismaAdapter } from '../../src/database/prisma-adapter';
import { PrismaClient } from '../../src/generated/prisma/client';
import { createClassReminderJob } from '../../src/booking/class-reminders/class-reminder-job';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import {
  DatabaseTestContext,
  startDatabaseTestContext,
} from './database-test-context';
import {
  createBookedSession,
  createClientWithPlan,
} from './first-90-days-test-support';

type Client = Awaited<ReturnType<typeof createClientWithPlan>>;

// Thursday 8 October 2026; every hour below is Bolivia's.
const at = (day: number, hour: number): Date =>
  new Date(Date.UTC(2026, 9, day, hour + 4));
const question = '¿Cómo te fue en tu primera clase?';

// Idea 5 (owner, 2026-12-23). Her first class is the first one she booked
// and was not marked absent from.
describe('the notices around her first class (PostgreSQL)', () => {
  let context: DatabaseTestContext;
  let prisma: PrismaClient;

  beforeAll(async () => {
    context = await startDatabaseTestContext();
    prisma = new PrismaClient({
      adapter: createPrismaAdapter(context.databaseUrl),
    });
  });

  afterAll(async () => {
    await prisma?.$disconnect();
    await context?.stop();
  });

  const newClient = (extra: { priceCentavos?: number; hiddenAt?: Date } = {}) =>
    createClientWithPlan(prisma, {
      name: 'Camila Rojas',
      startsOn: new Date('2026-10-05T00:00:00.000Z'),
      ...extra,
    });

  const book = (client: Client, startsAt: Date) =>
    createBookedSession(prisma, {
      ...client,
      createdAt: at(5, 9),
      startsAt,
    });

  const mark = (
    client: Client,
    booking: { id: string },
    outcome: 'ATTENDED' | 'NO_SHOW',
  ) =>
    prisma.attendanceRecord.upsert({
      where: { bookingId: booking.id },
      create: {
        bookingId: booking.id,
        outcome,
        recordedByAccountId: client.accountId,
        recordedAt: new Date(),
      },
      update: { outcome },
    });

  const remind = (now: Date) =>
    createClassReminderJob(prisma, () => now, recordNotification).execute();
  const ask = (now: Date) =>
    createFirst90DaysJob(prisma, () => now, recordNotification).execute();

  const titlesOf = async (client: Client) =>
    (
      await prisma.notification.findMany({
        where: { accountId: client.accountId },
        orderBy: [{ createdAt: 'asc' }, { title: 'asc' }],
        select: { title: true },
      })
    ).map(({ title }) => title);

  describe('the day before', () => {
    it('says what to bring for the first class only', async () => {
      const client = await newClient();
      await book(client, at(8, 10));
      await book(client, at(8, 19));

      await remind(at(7, 19));

      expect((await titlesOf(client)).sort()).toEqual([
        'Nos vemos mañana a las 19:00',
        '¡Mañana es tu primera clase!',
      ]);
    });

    it('is the usual one after a class, attended or not yet marked', async () => {
      const attended = await newClient();
      await mark(attended, await book(attended, at(6, 10)), 'ATTENDED');
      const unmarked = await newClient();
      await book(unmarked, at(6, 10));
      for (const client of [attended, unmarked]) await book(client, at(8, 9));

      await remind(at(7, 10));

      for (const client of [attended, unmarked]) {
        await expect(titlesOf(client)).resolves.toEqual([
          'Nos vemos mañana a las 09:00',
        ]);
      }
    });

    it('is still her first class when she missed or cancelled the one before', async () => {
      const missed = await newClient();
      await mark(missed, await book(missed, at(6, 10)), 'NO_SHOW');
      const cancelled = await newClient();
      const { id } = await book(cancelled, at(6, 10));
      await prisma.booking.update({
        where: { id },
        data: {
          state: 'CANCELLED',
          cancelledAt: at(5, 10),
          cancelledByAccountId: cancelled.accountId,
          cancellationCause: 'CLIENT_REQUEST',
        },
      });
      for (const client of [missed, cancelled]) await book(client, at(8, 9));

      await remind(at(7, 10));

      for (const client of [missed, cancelled]) {
        await expect(titlesOf(client)).resolves.toEqual([
          '¡Mañana es tu primera clase!',
        ]);
      }
    });
  });

  describe('the day after', () => {
    it('asks once, from 09:00, and only because she came', async () => {
      const client = await newClient();
      const booking = await book(client, at(8, 19));
      await ask(at(8, 18));
      await mark(client, booking, 'ATTENDED');
      await ask(at(8, 21));
      await ask(at(9, 8));
      await expect(titlesOf(client)).resolves.toEqual([]);

      await ask(at(9, 9));
      await ask(at(9, 10));

      await expect(
        prisma.notification.findMany({
          where: { accountId: client.accountId },
        }),
      ).resolves.toEqual([
        expect.objectContaining({
          type: 'lifecycle_day_2',
          title: question,
          message: 'Elige tu próxima clase cuando quieras.',
          createdAt: at(9, 9),
        }),
      ]);
    });

    it('never asks by the calendar, without a class or without attendance', async () => {
      const none = await newClient();
      const unmarked = await newClient();
      await book(unmarked, at(6, 10));
      const missed = await newClient();
      await mark(missed, await book(missed, at(6, 10)), 'NO_SHOW');

      for (const day of [7, 8, 9]) await ask(at(day, 9));

      for (const client of [none, unmarked, missed]) {
        await expect(titlesOf(client)).resolves.toEqual([]);
      }
    });

    it('asks when attendance is marked up to three days after, not later', async () => {
      const late = await newClient();
      const lateClass = await book(late, at(6, 10));
      const tooLate = await newClient();
      const tooLateClass = await book(tooLate, at(5, 10));
      await ask(at(8, 9));
      await mark(late, lateClass, 'ATTENDED');
      await mark(tooLate, tooLateClass, 'ATTENDED');

      await ask(at(9, 9));

      await expect(titlesOf(late)).resolves.toEqual([question]);
      await expect(titlesOf(tooLate)).resolves.toEqual([]);
    });

    it('follows a correction made before the question', async () => {
      const undone = await newClient();
      const wrong = await book(undone, at(8, 10));
      await mark(undone, wrong, 'ATTENDED');
      await mark(undone, wrong, 'NO_SHOW');
      const redone = await newClient();
      const right = await book(redone, at(8, 10));
      await mark(redone, right, 'NO_SHOW');
      await mark(redone, right, 'ATTENDED');

      await ask(at(9, 9));

      await expect(titlesOf(undone)).resolves.toEqual([]);
      await expect(titlesOf(redone)).resolves.toEqual([question]);
    });

    it('asks about no later class when the first one was never marked', async () => {
      const client = await newClient();
      await book(client, at(7, 10));
      await mark(client, await book(client, at(8, 10)), 'ATTENDED');

      await ask(at(9, 9));

      await expect(titlesOf(client)).resolves.toEqual([]);
    });

    it('does not invite to book whoever has no paid class left', async () => {
      const used = await newClient();
      await prisma.subscription.update({
        where: { id: used.subscriptionId },
        data: { remainingClassAllowance: 0 },
      });
      const courtesy = await newClient({
        priceCentavos: 0,
        hiddenAt: at(5, 9),
      });
      for (const client of [used, courtesy]) {
        await mark(client, await book(client, at(8, 10)), 'ATTENDED');
      }

      await ask(at(9, 9));

      for (const client of [used, courtesy]) {
        await expect(titlesOf(client)).resolves.toEqual([]);
      }
    });

    it('asks whoever has only an extra class left', async () => {
      const client = await newClient();
      await prisma.subscription.update({
        where: { id: client.subscriptionId },
        data: { remainingClassAllowance: 0 },
      });
      await prisma.allowanceAdjustment.create({
        data: {
          subscriptionId: client.subscriptionId,
          clientId: client.clientId,
          classes: 1,
          reason: 'GIFT_NEW_CLIENT',
          authorAccountId: client.accountId,
        },
      });
      await mark(client, await book(client, at(8, 10)), 'ATTENDED');

      await ask(at(9, 9));

      await expect(titlesOf(client)).resolves.toEqual([question]);
    });

    it('asks nothing on a day of a health pause', async () => {
      const client = await newClient();
      await mark(client, await book(client, at(8, 10)), 'ATTENDED');
      await prisma.healthPause.create({
        data: {
          clientId: client.clientId,
          subscriptionId: client.subscriptionId,
          startsOn: new Date('2026-10-09'),
          endsOn: new Date('2026-10-20'),
          requestKey: randomUUID(),
          grantedByAccountId: client.accountId,
        },
      });

      await ask(at(9, 9));

      await expect(titlesOf(client)).resolves.toEqual([]);
    });

    it('never takes a second class for the first, long after it', async () => {
      const client = await newClient();
      await mark(client, await book(client, at(1, 10)), 'ATTENDED');
      await mark(client, await book(client, at(8, 10)), 'ATTENDED');

      await ask(at(9, 9));

      await expect(titlesOf(client)).resolves.toEqual([]);
    });

    it('sends the other messages when a question fails, and reports both failures', async () => {
      const asked = await newClient();
      await mark(asked, await book(asked, at(13, 10)), 'ATTENDED');
      const week = await newClient();
      const other = await newClient();
      const failing = [asked.accountId, other.accountId];

      await expect(
        createFirst90DaysJob(
          prisma,
          () => at(14, 9),
          (transaction, notice) =>
            failing.includes(notice.accountId)
              ? Promise.reject(new Error('notice broke'))
              : recordNotification(transaction, notice),
        ).execute(),
      ).rejects.toMatchObject({
        errors: [
          { message: expect.stringContaining(asked.clientId) as string },
          { message: expect.stringContaining(other.clientId) as string },
        ],
      });

      await expect(titlesOf(week)).resolves.toEqual(['Tu primera semana']);
    });

    it('leaves the message of her first week for the next day', async () => {
      const client = await newClient();
      await mark(client, await book(client, at(11, 10)), 'ATTENDED');

      await ask(at(12, 9));
      await ask(at(12, 10));
      await expect(titlesOf(client)).resolves.toEqual([question]);

      await ask(at(13, 9));
      await expect(titlesOf(client)).resolves.toEqual([
        question,
        'Tu primera semana',
      ]);
    });
  });
});
