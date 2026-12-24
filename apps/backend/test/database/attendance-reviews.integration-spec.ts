import { randomUUID } from 'node:crypto';
import { PrismaClient } from '../../src/generated/prisma/client';
import { createPrismaBookingArrivals } from '../../src/booking/arrivals/prisma-booking-arrivals';
import { createPrismaAttendanceReviews } from '../../src/booking/attendance-reviews/prisma-attendance-reviews';
import { syncAttendanceReview } from '../../src/booking/attendance-reviews/sync-attendance-review';
import { AdministrationError } from '../../src/booking/administration/administration-errors';
import { PrismaBookingCommands } from '../../src/booking/commands/prisma-booking-commands';
import { createPrismaAdapter } from '../../src/database/prisma-adapter';
import { applyDevelopmentFixtures } from '../../src/development-fixtures/apply-development-fixtures';
import { buildDevelopmentFixtures } from '../../src/development-fixtures/development-fixtures';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import { settleResolvedNotices } from '../../src/notifications/resolved-notices';
import type { AuthenticatedPrincipal } from '../../src/system-identity/authentication/resolve-authenticated-principal';
import { boliviaDate } from '../../src/time/bolivia-time';
import { listMoment } from '../../src/time/list-moment';
import {
  DatabaseTestContext,
  startDatabaseTestContext,
} from './database-test-context';

const minute = 60 * 1_000;
const hour = 60 * minute;

// Staff usability scenario 6: the Trainer marked someone the front desk did
// not see arrive; the Administrators hear «Asistencia por revisar».
describe('attendance reviews on PostgreSQL', () => {
  let context: DatabaseTestContext;
  let prisma: PrismaClient;
  let trainer: AuthenticatedPrincipal;
  let assistant: AuthenticatedPrincipal;
  let clients: { clientId: string; subscriptionId: string }[];
  const fixtures = buildDevelopmentFixtures({ today: boliviaDate(new Date()) });
  const staff = (email: string) =>
    fixtures.staffMembers.find((member) => member.email === email)!;

  const principalOf = async (
    email: string,
    role: 'trainer' | 'assistant',
  ): Promise<AuthenticatedPrincipal> => {
    const account = await prisma.account.findFirstOrThrow({
      where: { email },
    });
    const member = staff(email);
    return {
      accountId: account.id,
      authenticationSessionId: randomUUID(),
      identity: {
        kind: 'staff',
        staffMemberId: member.id,
        role,
        branchIds: member.branchIds,
      },
    };
  };

  // 03:00 in La Paz, far from the fixtures' Sessions.
  const sessionOn = async (day: string) => {
    const startsAt = new Date(`${day}T07:00:00.000Z`);
    const session = await prisma.session.create({
      data: {
        branchId: staff('camila.rojas@example.com').branchIds[0],
        classTypeId: fixtures.classTypes[0].id,
        trainerStaffMemberId:
          trainer.identity.kind === 'staff'
            ? trainer.identity.staffMemberId
            : '',
        startsAt,
        endsAt: new Date(startsAt.getTime() + 50 * minute),
        capacity: 8,
      },
    });
    const bookings = [];
    for (const client of clients) {
      bookings.push(
        await prisma.booking.create({
          data: {
            sessionId: session.id,
            ...client,
            createdByAccountId: assistant.accountId,
          },
        }),
      );
    }
    return { session, bookings };
  };

  const liveReviews = (sessionId: string) =>
    prisma.attendanceReview.findMany({
      where: { sessionId, deletedAt: null },
    });

  const reviewNotices = (sessionId: string) =>
    prisma.notification.count({
      where: {
        type: 'attendance_review',
        destinationId: sessionId,
      },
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
    trainer = await principalOf('emma.vargas@example.com', 'trainer');
    assistant = await principalOf('camila.rojas@example.com', 'assistant');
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

  it('opens on the saved attendance, closes on «Llegó», and opens again on its undo without a second notice', async () => {
    const { session, bookings } = await sessionOn('2027-03-11');
    const afterClass = new Date(session.endsAt.getTime() + hour);
    await new PrismaBookingCommands(
      prisma,
      () => afterClass,
      recordNotification,
    ).recordAttendance(
      {
        sessionId: session.id,
        outcomes: [
          { bookingId: bookings[0].id, outcome: 'attended' },
          { bookingId: bookings[1].id, outcome: 'no_show' },
        ],
      },
      trainer,
    );

    expect(await liveReviews(session.id)).toEqual([
      expect.objectContaining({ answer: null, openedAt: afterClass }),
    ]);
    expect(await reviewNotices(session.id)).toBeGreaterThan(0);
    const firstNotices = await reviewNotices(session.id);
    const { classType } = await prisma.session.findUniqueOrThrow({
      where: { id: session.id },
      select: { classType: { select: { name: true } } },
    });
    await expect(
      prisma.notification.findFirstOrThrow({
        where: { type: 'attendance_review', destinationId: session.id },
        select: { title: true, message: true },
      }),
    ).resolves.toEqual({
      title: 'Asistencia por revisar',
      message: `Emma marcó asistencia y recepción no: ${classType.name}, ${listMoment(session.startsAt)}.`,
    });

    const arrivals = createPrismaBookingArrivals(
      prisma,
      () => afterClass,
      (transaction, sessionId, now) =>
        syncAttendanceReview(transaction, sessionId, now, recordNotification),
    );
    await arrivals.change(bookings[0].id, 'record', assistant);
    expect(await liveReviews(session.id)).toEqual([]);

    await arrivals.change(bookings[0].id, 'undo', assistant);
    expect(await liveReviews(session.id)).toHaveLength(1);
    // PR #445 follow-up: toggling «Llegó» again tells administration once.
    await arrivals.change(bookings[0].id, 'record', assistant);
    await arrivals.change(bookings[0].id, 'undo', assistant);
    expect(await liveReviews(session.id)).toHaveLength(1);
    expect(await reviewNotices(session.id)).toBe(firstNotices);
    // AFT-035: the toggles reopen the Session's one review instead of a new
    // review each time; the first stays, with its opening time.
    const [first] = await prisma.attendanceReview.findMany({
      where: { sessionId: session.id },
    });
    expect(
      await prisma.attendanceReview.count({ where: { sessionId: session.id } }),
    ).toBe(1);
    expect(await liveReviews(session.id)).toEqual([
      expect.objectContaining({ id: first.id, openedAt: afterClass }),
    ]);

    // An Administrator who joined since still hears of the reopened review,
    // once; everyone else keeps their one notice.
    const joined = await prisma.account.create({
      data: {
        email: `${randomUUID()}@example.com`,
        activatedAt: afterClass,
        emailVerifiedAt: afterClass,
        staffMember: {
          create: { name: 'Nueva Administradora', role: 'ADMINISTRATOR' },
        },
      },
    });
    await arrivals.change(bookings[0].id, 'record', assistant);
    await arrivals.change(bookings[0].id, 'undo', assistant);
    await arrivals.change(bookings[0].id, 'record', assistant);
    await arrivals.change(bookings[0].id, 'undo', assistant);
    expect(
      await prisma.notification.count({
        where: { accountId: joined.id, type: 'attendance_review' },
      }),
    ).toBe(1);
    expect(await reviewNotices(session.id)).toBe(firstNotices + 1);

    // While it is withdrawn the notice asks for nothing and stops counting;
    // open again, it counts again.
    const unread = () =>
      prisma.notification.count({
        where: { destinationId: session.id, readAt: null },
      });
    await arrivals.change(bookings[0].id, 'record', assistant);
    await prisma.$transaction((transaction) =>
      settleResolvedNotices(transaction, ['attendance_review'], afterClass),
    );
    expect(await unread()).toBe(0);
    await arrivals.change(bookings[0].id, 'undo', assistant);
    expect(await unread()).toBe(firstNotices + 1);
  });

  it('opens nothing for a class under the rules before 2026-12-09', async () => {
    const { session, bookings } = await sessionOn('2026-11-19');
    await prisma.attendanceRecord.create({
      data: {
        bookingId: bookings[0].id,
        outcome: 'ATTENDED',
        recordedByAccountId: trainer.accountId,
        recordedAt: new Date(),
      },
    });

    await prisma.$transaction((transaction) =>
      syncAttendanceReview(
        transaction,
        session.id,
        new Date(),
        recordNotification,
      ),
    );

    expect(await liveReviews(session.id)).toEqual([]);
  });

  it('lets the Administrator answer, reopen, and never touch a paid class', async () => {
    const { session, bookings } = await sessionOn('2027-03-18');
    await prisma.attendanceRecord.create({
      data: {
        bookingId: bookings[0].id,
        outcome: 'ATTENDED',
        recordedByAccountId: trainer.accountId,
        recordedAt: new Date(),
      },
    });
    const opened = await prisma.attendanceReview.create({
      data: { sessionId: session.id, openedAt: new Date() },
    });
    const admin = await prisma.account.findFirstOrThrow({
      where: { email: 'paola.mendoza@example.com' },
      include: { staffMember: true },
    });
    const administrator: AuthenticatedPrincipal = {
      accountId: admin.id,
      authenticationSessionId: randomUUID(),
      identity: {
        kind: 'staff',
        staffMemberId: admin.staffMemberId!,
        role: 'administrator',
        branchIds: [],
      },
    };
    const reviews = createPrismaAttendanceReviews(prisma);
    const codeOf = (work: Promise<unknown>) =>
      work.then(
        () => 'resolved',
        (error: unknown) =>
          error instanceof AdministrationError ? error.code : String(error),
      );

    const listed = await reviews.list(administrator);
    expect(listed.find((item) => item.reviewId === opened.id)).toMatchObject({
      sessionId: session.id,
      answer: null,
      attendedClientNames: [expect.any(String) as string],
    });
    await expect(codeOf(reviews.list(trainer))).resolves.toBe(
      'administration_access_denied',
    );

    await reviews.answer(opened.id, 'nobody_attended', administrator);
    await expect(
      codeOf(reviews.answer(opened.id, 'someone_attended', administrator)),
    ).resolves.toBe('attendance_review_answered');

    await reviews.reopen(opened.id, administrator);
    const [reopened] = await liveReviews(session.id);
    expect(reopened).toMatchObject({ answer: null });
    expect(reopened.id).not.toBe(opened.id);

    await reviews.answer(reopened.id, 'someone_attended', administrator);
    await prisma.payStatement.create({
      data: {
        staffMemberId: session.trainerStaffMemberId,
        month: new Date('2027-03-01T00:00:00.000Z'),
        periodStart: new Date('2027-03-18T00:00:00.000Z'),
        periodEnd: new Date('2027-03-19T00:00:00.000Z'),
        totalCentavos: 6_500,
        state: 'APPROVED',
        approvedAt: new Date(),
        approvedByAccountId: admin.id,
      },
    });
    await expect(
      codeOf(reviews.reopen(reopened.id, administrator)),
    ).resolves.toBe('attendance_review_paid');
  });
});
