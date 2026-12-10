import { PrismaClient } from '../../src/generated/prisma/client';
import { createAttendanceReminderJob } from '../../src/booking/sessions/attendance-reminder-job';
import { createPrismaAdapter } from '../../src/database/prisma-adapter';
import { applyDevelopmentFixtures } from '../../src/development-fixtures/apply-development-fixtures';
import { buildDevelopmentFixtures } from '../../src/development-fixtures/development-fixtures';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import { boliviaDate } from '../../src/time/bolivia-time';
import {
  DatabaseTestContext,
  startDatabaseTestContext,
} from './database-test-context';

const minute = 60 * 1_000;
const hour = 60 * minute;

// Staff usability 1.1: 30 minutes after a Session ends without Attendance,
// its Trainer hears «Falta tomar asistencia» once.
describe('attendance reminder worker', () => {
  let context: DatabaseTestContext;
  let prisma: PrismaClient;
  let clock: Date;
  let trainerAccountId: string;
  let clients: { clientId: string; subscriptionId: string }[];
  const fixtures = buildDevelopmentFixtures({ today: boliviaDate(new Date()) });
  const trainer = fixtures.staffMembers.find(
    (member) => member.email === 'emma.vargas@example.com',
  )!;
  const classType = fixtures.classTypes[0];
  let nextStart = new Date(Math.ceil(Date.now() / hour) * hour - 300 * hour);

  const job = () =>
    createAttendanceReminderJob(prisma, () => clock, recordNotification);

  // Each Session gets its own hour, so the Trainer never overlaps herself.
  const sessionWith = async (bookings: number) => {
    const startsAt = nextStart;
    nextStart = new Date(nextStart.getTime() + 2 * hour);
    const session = await prisma.session.create({
      data: {
        branchId: trainer.branchIds[0],
        classTypeId: classType.id,
        trainerStaffMemberId: trainer.id,
        startsAt,
        endsAt: new Date(startsAt.getTime() + 50 * minute),
        capacity: 10,
      },
    });
    const created = [];
    for (let index = 0; index < bookings; index += 1) {
      created.push(
        await prisma.booking.create({
          data: {
            sessionId: session.id,
            ...clients[index],
            createdByAccountId: trainerAccountId,
          },
        }),
      );
    }
    return { session, bookings: created };
  };

  const remindersOf = (sessionId: string) =>
    prisma.notification.findMany({
      where: { businessEventKey: `attendance-reminder:${sessionId}` },
    });

  beforeAll(async () => {
    context = await startDatabaseTestContext();
    prisma = new PrismaClient({
      adapter: createPrismaAdapter(context.databaseUrl),
    });
    await applyDevelopmentFixtures(prisma, {
      fixtures,
      passwordHash: 'not-a-real-hash',
    });
    trainerAccountId = (
      await prisma.account.findFirstOrThrow({
        where: { email: 'emma.vargas@example.com' },
      })
    ).id;
    clients = [];
    for (const email of ['lucia@example.com', 'valeria@example.com']) {
      const { clientId } = await prisma.account.findFirstOrThrow({
        where: { email },
        select: { clientId: true },
      });
      const subscription = await prisma.subscription.findFirstOrThrow({
        where: { clientId: clientId! },
      });
      clients.push({ clientId: clientId!, subscriptionId: subscription.id });
    }
  });

  afterAll(async () => {
    await prisma?.$disconnect();
    await context?.stop();
  });

  it('reminds the Trainer once, 30 minutes after the end', async () => {
    const { session } = await sessionWith(2);

    clock = new Date(session.endsAt.getTime() + 29 * minute);
    await expect(job().execute()).resolves.toEqual({ sent: 0 });

    clock = new Date(session.endsAt.getTime() + 30 * minute);
    await expect(job().execute()).resolves.toEqual({ sent: 1 });
    clock = new Date(session.endsAt.getTime() + 2 * hour);
    await expect(job().execute()).resolves.toEqual({ sent: 0 });

    expect(await remindersOf(session.id)).toEqual([
      expect.objectContaining({
        accountId: trainerAccountId,
        type: 'attendance_reminder',
        title: 'Falta tomar asistencia',
        destinationType: 'trainer_schedule',
        destinationId: session.id,
      }),
    ]);
    const stored = await prisma.session.findUniqueOrThrow({
      where: { id: session.id },
    });
    expect(stored.attendanceReminderSentAt).toEqual(
      new Date(session.endsAt.getTime() + 30 * minute),
    );
  });

  it('stays quiet once Attendance is saved', async () => {
    const { session, bookings } = await sessionWith(1);
    await prisma.attendanceRecord.create({
      data: {
        bookingId: bookings[0].id,
        outcome: 'ATTENDED',
        recordedByAccountId: trainerAccountId,
        recordedAt: session.endsAt,
      },
    });

    clock = new Date(session.endsAt.getTime() + hour);
    await expect(job().execute()).resolves.toEqual({ sent: 0 });
    expect(await remindersOf(session.id)).toEqual([]);
  });

  it('stays quiet for a Session nobody booked or that was cancelled', async () => {
    const { session: empty } = await sessionWith(0);
    const { session: cancelled } = await sessionWith(1);
    await prisma.session.update({
      where: { id: cancelled.id },
      data: {
        state: 'CANCELLED',
        cancellationCause: 'MINIMUM_NOT_MET',
        cancelledAt: cancelled.startsAt,
      },
    });

    clock = new Date(cancelled.endsAt.getTime() + hour);
    await job().execute();
    expect(await remindersOf(empty.id)).toEqual([]);
    expect(await remindersOf(cancelled.id)).toEqual([]);
  });

  it('does not remind a class that ended more than a day ago', async () => {
    const { session } = await sessionWith(1);

    clock = new Date(session.endsAt.getTime() + 25 * hour);
    await job().execute();
    expect(await remindersOf(session.id)).toEqual([]);
  });
});
