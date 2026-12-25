import { randomUUID } from 'node:crypto';
import { createPrismaAdapter } from '../../src/database/prisma-adapter';
import { applyDevelopmentFixtures } from '../../src/development-fixtures/apply-development-fixtures';
import { buildDevelopmentFixtures } from '../../src/development-fixtures/development-fixtures';
import { PrismaClient } from '../../src/generated/prisma/client';
import { acrossStoreReviewWall } from '../../src/database/store-review-scope';
import { createPrismaPushDeliveries } from '../../src/notifications/push/prisma-push-deliveries';
import { createClassReminderJob } from '../../src/booking/class-reminders/class-reminder-job';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import { boliviaInstant } from '../../src/time/bolivia-time';
import {
  DatabaseTestContext,
  startDatabaseTestContext,
} from './database-test-context';

const today = new Date('2026-09-21T00:00:00.000Z');
/** A Bolivia wall clock of October 2026. */
const at = (day: number, hour: number, minute = 0) =>
  boliviaInstant(new Date(Date.UTC(2026, 9, day)), hour * 60 + minute);

// Idea 3 (owner, 2026-12-23): the second reminder comes in time to cancel.
describe('the second class reminder (PostgreSQL)', () => {
  let context: DatabaseTestContext;
  let prisma: PrismaClient;
  const fixtures = buildDevelopmentFixtures({ today });
  const trainer = fixtures.staffMembers.find(
    (member) => member.email === 'emma.vargas@example.com',
  )!;
  const classType = fixtures.classTypes[0];

  beforeAll(async () => {
    context = await startDatabaseTestContext();
    prisma = new PrismaClient({
      adapter: createPrismaAdapter(context.databaseUrl),
    });
    await applyDevelopmentFixtures(prisma, {
      fixtures,
      passwordHash: 'not-a-real-hash',
    });
    await prisma.session.deleteMany();
  });

  afterAll(async () => {
    await prisma?.$disconnect();
    await context?.stop();
  });

  // Each case has its own Client; earlier classes are out of the way.
  const book = async (
    startsAt: Date,
    options: { bookedAt?: Date; checked?: boolean; guest?: boolean } = {},
  ) => {
    const client = await prisma.client.create({
      data: { name: 'Clienta', referralCode: `REF-${randomUUID()}` },
    });
    const account = await prisma.account.create({
      data: { email: `${randomUUID()}@example.com`, clientId: client.id },
    });
    const plan = await prisma.plan.findFirstOrThrow({
      where: { name: 'Paquete de 8 clases' },
    });
    const subscription = await prisma.subscription.create({
      data: {
        clientId: client.id,
        planId: plan.id,
        planNameSnapshot: plan.name,
        durationDaysSnapshot: 30,
        originalClassAllowance: 8,
        remainingClassAllowance: 7,
        startsOn: new Date('2026-10-01'),
        endsOn: new Date('2026-10-30'),
        activatedAt: at(1, 9),
      },
    });
    const session = await prisma.session.create({
      data: {
        branchId: trainer.branchIds[0],
        classTypeId: classType.id,
        trainerStaffMemberId: trainer.id,
        startsAt,
        endsAt: new Date(startsAt.getTime() + 50 * 60_000),
        capacity: 10,
        minimumBookingsCheckCompletedAt:
          options.checked === false ? null : at(1, 9),
      },
    });
    const booking = await prisma.booking.create({
      data: {
        sessionId: session.id,
        clientId: client.id,
        subscriptionId: subscription.id,
        createdByAccountId: account.id,
        createdAt: options.bookedAt ?? at(1, 10),
      },
    });
    if (options.guest === true) {
      const host = await prisma.client.create({
        data: { name: 'Anfitriona', referralCode: `REF-${randomUUID()}` },
      });
      await prisma.guestPass.create({
        data: {
          hostClientId: host.id,
          friendClientId: client.id,
          courtesySubscriptionId: subscription.id,
          bookingId: booking.id,
        },
      });
    }
    return { booking, session };
  };

  const run = (instant: Date, record = recordNotification) =>
    createClassReminderJob(prisma, () => instant, record).execute();

  const reminders = async (bookingId: string) =>
    (
      await prisma.notification.findMany({
        where: { businessEventKey: `class-reminder-hour:${bookingId}` },
        select: { title: true, message: true },
      })
    ).map(({ title, message }) => [title, message]);

  const move = (sessionId: string, startsAt: Date) =>
    prisma.session.update({
      where: { id: sessionId },
      data: {
        startsAt,
        endsAt: new Date(startsAt.getTime() + 50 * 60_000),
        minimumBookingsCheckCompletedAt: null,
      },
    });

  it('sends the one of a class at 07:00 at 20:00 of the evening before, once', async () => {
    const { booking } = await book(at(6, 7), { checked: false });

    await run(at(5, 19, 59));
    await expect(reminders(booking.id)).resolves.toEqual([]);
    await run(at(5, 20));
    await run(at(5, 20, 1));
    await run(at(6, 4));

    await expect(reminders(booking.id)).resolves.toEqual([
      [
        'Nos vemos mañana a las 07:00',
        `${classType.name}. Cancelación hasta las 04:30.`,
      ],
    ]);
  });

  it('sends the one of a class at 10:00 at 07:00 of that day', async () => {
    const { booking } = await book(at(7, 10));

    await run(at(6, 20));
    await run(at(7, 6, 59));
    await expect(reminders(booking.id)).resolves.toEqual([]);
    await run(at(7, 7));

    await expect(reminders(booking.id)).resolves.toEqual([
      [
        'Nos vemos a las 10:00',
        `${classType.name}. Cancelación hasta las 07:30.`,
      ],
    ]);
  });

  it('tells a guest about her guest class', async () => {
    const { booking } = await book(at(8, 18), { guest: true });

    await run(at(8, 15));

    await expect(reminders(booking.id)).resolves.toEqual([
      [
        'Nos vemos a las 18:00',
        `${classType.name}. Cancelación hasta las 15:30.`,
      ],
    ]);
  });

  it('lets the push of each one live only while its words are true', async () => {
    const expiryOf = async (bookingId: string) => {
      const businessEventKey = `class-reminder-hour:${bookingId}`;
      const { accountId } = await prisma.notification.findFirstOrThrow({
        where: { businessEventKey },
      });
      return (
        await createPrismaPushDeliveries(prisma).findNotification({
          accountId,
          businessEventKey,
        })
      )?.expiresAt;
    };
    const tomorrow = await book(at(17, 8), { checked: false });
    const today = await book(at(18, 19));

    await run(at(16, 20));
    await run(at(18, 16));

    // «Nos vemos mañana a las 08:00» is false from midnight on.
    await expect(expiryOf(tomorrow.booking.id)).resolves.toEqual(at(17, 0));
    await expect(expiryOf(today.booking.id)).resolves.toEqual(at(18, 19));
  });

  it('says nothing to whoever booked after it was due', async () => {
    const evening = await book(at(10, 8), { bookedAt: at(9, 20, 5) });
    const sameDay = await book(at(10, 18), { bookedAt: at(10, 15, 5) });

    await run(at(9, 20, 6));
    await run(at(10, 15, 6));
    await run(at(10, 17));

    await expect(reminders(evening.booking.id)).resolves.toEqual([]);
    await expect(reminders(sameDay.booking.id)).resolves.toEqual([]);
  });

  // The minimum check is the real studio's: it never runs on this side.
  it('does not wait for a check on the store review side', async () => {
    const { booking, session } = await book(at(14, 18), { checked: false });
    const branch = await prisma.branch.create({
      data: { name: 'Sede Revisión', address: 'Oculta', storeReview: true },
    });
    await prisma.session.update({
      where: { id: session.id },
      data: { branchId: branch.id },
    });

    await acrossStoreReviewWall(
      createClassReminderJob(prisma, () => at(14, 15), recordNotification),
    ).execute();

    await expect(reminders(booking.id)).resolves.toHaveLength(1);
  });

  it('follows a moved class to its new time and sends one only', async () => {
    const { booking, session } = await book(at(12, 18));
    await move(session.id, at(12, 20));

    await run(at(12, 15));
    await expect(reminders(booking.id)).resolves.toEqual([]);
    await prisma.session.update({
      where: { id: session.id },
      data: { minimumBookingsCheckCompletedAt: at(12, 17) },
    });
    await run(at(12, 17));
    const sent = [
      [
        'Nos vemos a las 20:00',
        `${classType.name}. Cancelación hasta las 17:30.`,
      ],
    ];
    await expect(reminders(booking.id)).resolves.toEqual(sent);

    await move(session.id, at(13, 8));
    await run(at(12, 20));
    await expect(reminders(booking.id)).resolves.toEqual(sent);
  });

  it('never announces the old time of a class moved while the reminders go out', async () => {
    const first = await book(at(15, 18));
    const second = await book(at(15, 20));
    const [early, late] = [first, second].sort((one, other) =>
      one.booking.id.localeCompare(other.booking.id),
    );

    // The later Booking's class moves once the sweep has read both.
    await run(at(15, 17), async (transaction, notice) => {
      if (notice.businessEventKey.endsWith(early.booking.id)) {
        await move(late.session.id, at(15, 19));
        await prisma.session.update({
          where: { id: late.session.id },
          data: { minimumBookingsCheckCompletedAt: at(15, 16) },
        });
      }
      return recordNotification(transaction, notice);
    });

    await expect(reminders(early.booking.id)).resolves.toHaveLength(1);
    await expect(reminders(late.booking.id)).resolves.toEqual([
      ['Nos vemos a las 19:00', expect.any(String)],
    ]);
  });
});
