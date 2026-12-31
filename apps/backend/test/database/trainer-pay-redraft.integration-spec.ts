import { readySalaryReceiptId } from './salary-receipt-test-support';
import { payTrainerBy } from './taught-class-support';
import { createPrismaPayStatements } from '../../src/back-office/payroll/prisma-pay-statements';
import { trainerMonthFacts } from '../../src/back-office/payroll/trainer-pay-facts';
import { createPrismaBookingArrivals } from '../../src/booking/arrivals/prisma-booking-arrivals';
import { createPrismaAttendanceReviews } from '../../src/booking/attendance-reviews/prisma-attendance-reviews';
import { syncAttendanceReview } from '../../src/booking/attendance-reviews/sync-attendance-review';
import { PrismaBookingCommands } from '../../src/booking/commands/prisma-booking-commands';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import type { AuthenticatedPrincipal } from '../../src/system-identity/authentication/resolve-authenticated-principal';
import {
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

const emmaId = deterministicId('staff-member:emma');
const minute = 60_000;

// Tester, round 4 (2026-12-10): «N clases sin asistencia» counts only classes
// that have ended, and drops as soon as the Attendance is saved, the front
// desk marks an arrival, or the Administrator answers a review.
describe('trainer pay redrafted on attendance', () => {
  let world: EvaluationTestWorld;
  let admin: AuthenticatedPrincipal;
  let emma: AuthenticatedPrincipal;
  let camila: AuthenticatedPrincipal;

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
    // AFT-027: a day is a statement of its own when she is paid daily.
    await payTrainerBy(world, emmaId, 'DAILY', '2027-01-01');
    admin = await world.principalOf('paola.mendoza@example.com');
    emma = await world.principalOf('emma.vargas@example.com');
    camila = await world.principalOf('camila.rojas@example.com');
  });

  afterAll(async () => {
    await world?.stop();
  });

  // One Booking of Lucía in Emma's class at Centro.
  const classAt = async (startsAt: Date) => {
    const account = await world.prisma.account.findFirstOrThrow({
      where: { email: 'lucia@example.com' },
      select: { id: true, clientId: true },
    });
    const subscription = await world.prisma.subscription.findFirstOrThrow({
      where: { clientId: account.clientId! },
    });
    const session = await world.prisma.session.create({
      data: {
        branchId: deterministicId('branch:centro'),
        classTypeId: deterministicId('class-type:reformer'),
        trainerStaffMemberId: emmaId,
        startsAt,
        endsAt: new Date(startsAt.getTime() + 50 * minute),
        capacity: 8,
        minimumBookingsCheckCompletedAt: startsAt,
        bookingsAtWindowClose: 1,
      },
    });
    const booking = await world.prisma.booking.create({
      data: {
        sessionId: session.id,
        clientId: account.clientId!,
        subscriptionId: subscription.id,
        createdByAccountId: account.id,
      },
    });
    return { session, booking };
  };

  const statementsAt = (now: Date) =>
    createPrismaPayStatements(world.prisma, {
      now: () => now,
      factsOfMonth: (from, until, staffMemberId) =>
        trainerMonthFacts(world.prisma, from, until, staffMemberId),
    });

  const emmaOn = async (day: { from: Date; until: Date }, now: Date) =>
    (await statementsAt(now).listStatements(day, admin)).find(
      (row) => row.staffMemberId === emmaId,
    );

  const save = (
    now: Date,
    sessionId: string,
    bookingId: string,
    outcome: 'attended' | 'no_show' = 'attended',
  ) =>
    new PrismaBookingCommands(
      world.prisma,
      () => now,
      recordNotification,
    ).recordAttendance({ sessionId, outcomes: [{ bookingId, outcome }] }, emma);

  it('drops the count when she saves Attendance, and pays once the front desk agrees', async () => {
    // Tuesday 5 October 2027, 10:00 in Bolivia.
    const { session, booking } = await classAt(
      new Date('2027-10-05T14:00:00.000Z'),
    );
    const day = {
      from: new Date('2027-10-05T00:00:00.000Z'),
      until: new Date('2027-10-06T00:00:00.000Z'),
    };
    const afterClass = new Date('2027-10-05T16:00:00.000Z');
    await statementsAt(afterClass).draftPeriodAsAdministrator(day, admin);
    expect(await emmaOn(day, afterClass)).toMatchObject({
      classesWithoutAttendance: 1,
      classesInReview: 0,
    });

    // Nobody marked «Llegó»: the class goes to review, which is not «sin
    // asistencia» for her: it has a count of its own (retest OBS22).
    await save(afterClass, session.id, booking.id);
    expect(await emmaOn(day, afterClass)).toMatchObject({
      classesWithoutAttendance: 0,
      classesInReview: 1,
      lines: [expect.objectContaining({ kind: 'attendance_in_review' })],
    });
    const [own] = await statementsAt(afterClass).listOwnStatements(emma);
    expect(own).toMatchObject({ classesInReview: 1, lines: [] });

    await createPrismaBookingArrivals(
      world.prisma,
      () => afterClass,
      (transaction, sessionId, now) =>
        syncAttendanceReview(transaction, sessionId, now, recordNotification),
    ).change(booking.id, 'record', camila);
    expect(await emmaOn(day, afterClass)).toMatchObject({
      classesWithoutAttendance: 0,
      classesInReview: 0,
      lines: [expect.objectContaining({ kind: 'class' })],
    });
  });

  it('pays the class as soon as the Administrator answers its review', async () => {
    const { session, booking } = await classAt(
      new Date('2027-10-12T14:00:00.000Z'),
    );
    const day = {
      from: new Date('2027-10-12T00:00:00.000Z'),
      until: new Date('2027-10-13T00:00:00.000Z'),
    };
    const afterClass = new Date('2027-10-12T16:00:00.000Z');
    await statementsAt(afterClass).draftPeriodAsAdministrator(day, admin);
    await save(afterClass, session.id, booking.id);
    const review = await world.prisma.attendanceReview.findFirstOrThrow({
      where: { sessionId: session.id, deletedAt: null },
    });

    await createPrismaAttendanceReviews(world.prisma, () => afterClass).answer(
      review.id,
      'someone_attended',
      admin,
    );
    expect(await emmaOn(day, afterClass)).toMatchObject({
      lines: [expect.objectContaining({ kind: 'class' })],
    });
  });

  it('says what a class already paid at half still owes (V03-07)', async () => {
    const { session, booking } = await classAt(
      new Date('2027-10-13T14:00:00.000Z'),
    );
    const day = {
      from: new Date('2027-10-13T00:00:00.000Z'),
      until: new Date('2027-10-14T00:00:00.000Z'),
    };
    const afterClass = new Date('2027-10-13T16:00:00.000Z');
    const nextDay = new Date('2027-10-14T16:00:00.000Z');
    const reviewNow = async () =>
      (
        await createPrismaAttendanceReviews(world.prisma, () => nextDay).list(
          admin,
        )
      ).find((item) => item.sessionId === session.id);
    const pay = statementsAt(nextDay);
    await save(afterClass, session.id, booking.id, 'no_show');
    await pay.draftPeriodAsAdministrator(day, admin);
    const draft = (await emmaOn(day, nextDay))!;
    expect(draft.lines).toEqual([
      expect.objectContaining({ kind: 'nobody_attended' }),
    ]);

    // She corrects herself while it is still a draft: nothing is paid yet.
    await save(nextDay, session.id, booking.id);
    expect(await reviewNow()).toMatchObject({ halfPaidMissingCentavos: null });

    await save(nextDay, session.id, booking.id, 'no_show');
    await pay.approveStatement(
      {
        statementId: (await emmaOn(day, nextDay))!.id,
        receiptImageAssetId: await readySalaryReceiptId(
          world.prisma,
          admin.accountId,
        ),
      },
      admin,
    );
    await save(nextDay, session.id, booking.id);

    expect(await reviewNow()).toMatchObject({
      answer: null,
      halfPaidMissingCentavos: draft.lines[0].amountCentavos,
    });
    expect(draft.lines[0].amountCentavos).toBeGreaterThan(0);
  });

  it('counts a class only once it has ended, and her «Mis pagos» picks it up then', async () => {
    // Tuesday 19 October 2027: 08:00 taught and settled, 17:02 still ahead.
    const earlier = await classAt(new Date('2027-10-19T12:00:00.000Z'));
    await classAt(new Date('2027-10-19T21:02:00.000Z'));
    const day = {
      from: new Date('2027-10-19T00:00:00.000Z'),
      until: new Date('2027-10-20T00:00:00.000Z'),
    };
    // 16:21 in Bolivia.
    const before = new Date('2027-10-19T20:21:00.000Z');
    await world.prisma.bookingArrival.create({
      data: {
        bookingId: earlier.booking.id,
        recordedByAccountId: camila.accountId,
        recordedAt: earlier.session.startsAt,
      },
    });
    await save(before, earlier.session.id, earlier.booking.id);
    await statementsAt(before).draftPeriodAsAdministrator(day, admin);
    expect(await emmaOn(day, before)).toMatchObject({
      classesWithoutAttendance: 0,
      lines: [expect.objectContaining({ kind: 'class' })],
    });
    const [own] = await statementsAt(before).listOwnStatements(emma);
    expect(own).toMatchObject({ classesWithoutAttendance: 0 });

    // 18:30, after the class ended: her own read redrafts the open statement.
    const after = new Date('2027-10-19T22:30:00.000Z');
    const [later] = await statementsAt(after).listOwnStatements(emma);
    expect(later).toMatchObject({
      periodStart: day.from,
      classesWithoutAttendance: 1,
    });
  });
});
