import { BackOfficeError } from '../../src/back-office/back-office-errors';
import { createPrismaPayStatements } from '../../src/back-office/payroll/prisma-pay-statements';
import { trainerMonthFacts } from '../../src/back-office/payroll/trainer-pay-facts';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import { readySalaryReceiptId } from './salary-receipt-test-support';
import {
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

const emmaId = deterministicId('staff-member:emma');

// PR #445 follow-up: a class whose Attendance is still missing pays Bs 0, and
// that line must not let the statement be paid as if the class were settled.
describe('trainer pay with attendance still pending', () => {
  let world: EvaluationTestWorld;

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
  });

  afterAll(async () => {
    await world?.stop();
  });

  it('refuses to approve a statement with an attendance_pending line until a fresh draft', async () => {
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
        startsAt: new Date('2027-09-06T14:00:00.000Z'),
        endsAt: new Date('2027-09-06T14:50:00.000Z'),
        capacity: 8,
        minimumBookingsCheckCompletedAt: new Date('2027-09-06T14:00:00.000Z'),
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
    const admin = await world.principalOf('paola.mendoza@example.com');
    const day = {
      from: new Date('2027-09-06T00:00:00.000Z'),
      until: new Date('2027-09-07T00:00:00.000Z'),
    };
    const statements = createPrismaPayStatements(world.prisma, {
      now: () => new Date('2027-09-08T13:00:00.000Z'),
      factsOfMonth: (from, until) =>
        trainerMonthFacts(world.prisma, from, until),
    });
    const emmaStatement = async () =>
      (await statements.listStatements(day, admin)).find(
        (row) => row.staffMemberId === emmaId,
      )!;
    const approve = async () =>
      statements.approveStatement(
        {
          statementId: (await emmaStatement()).id,
          receiptImageAssetId: await readySalaryReceiptId(
            world.prisma,
            admin.accountId,
          ),
        },
        admin,
      );

    await statements.draftPeriodAsAdministrator(day, admin);
    expect((await emmaStatement()).totalCentavos).toBe(0);
    await expect(
      approve().then(
        () => 'resolved',
        (error: unknown) =>
          error instanceof BackOfficeError ? error.code : String(error),
      ),
    ).resolves.toBe('pay_statement_attendance_pending');

    // Owner, round 4 (2026-12-10): the admin web keeps the line, «Mis pagos»
    // leaves it out and says how many classes wait for their Attendance.
    expect(await emmaStatement()).toMatchObject({
      classesWithoutAttendance: 1,
      lines: [expect.objectContaining({ kind: 'attendance_pending' })],
    });
    const [own] = await statements.listOwnStatements(
      await world.principalOf('emma.vargas@example.com'),
    );
    expect(own).toMatchObject({ classesWithoutAttendance: 1, lines: [] });

    // The front desk marked her «Llegó», so the class needs no review.
    await world.prisma.bookingArrival.create({
      data: {
        bookingId: booking.id,
        recordedByAccountId: account.id,
        recordedAt: session.startsAt,
      },
    });
    await world.prisma.attendanceRecord.create({
      data: {
        bookingId: booking.id,
        outcome: 'ATTENDED',
        recordedByAccountId: account.id,
        recordedAt: new Date(),
      },
    });
    await statements.draftPeriodAsAdministrator(day, admin);
    await expect(approve()).resolves.toMatchObject({ state: 'approved' });
  });
});
