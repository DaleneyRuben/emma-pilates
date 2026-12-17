import { payTrainerBy } from './taught-class-support';
import { BackOfficeError } from '../../src/back-office/back-office-errors';
import type { AuthenticatedPrincipal } from '../../src/system-identity/authentication/resolve-authenticated-principal';
import {
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';
import { readySalaryReceiptId } from './salary-receipt-test-support';
import {
  emmaClassAt,
  emmaId,
  payStatementsAt,
  saveAttended,
} from './trainer-pay-test-class';

const codeOf = (promise: Promise<unknown>) =>
  promise.then(
    () => 'resolved',
    (error: unknown) =>
      error instanceof BackOfficeError ? error.code : String(error),
  );

// Review finding 2 (PR #447): a statement drafted before its period ended has
// no line for a class that had not ended. The worker never redrafts a custom
// period, so approval redrafts it first and the gate sees the class pending.
describe('approving a statement drafted before its period ended', () => {
  let world: EvaluationTestWorld;
  let admin: AuthenticatedPrincipal;
  let emma: AuthenticatedPrincipal;

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
    // AFT-027: a day is a statement of its own when she is paid daily.
    await payTrainerBy(world, emmaId, 'DAILY', '2027-01-01');
    admin = await world.principalOf('paola.mendoza@example.com');
    emma = await world.principalOf('emma.vargas@example.com');
  });

  afterAll(async () => {
    await world?.stop();
  });

  it('holds the class that ended after the draft as pending', async () => {
    // Tuesday 9 November 2027: 08:00 taught and settled, 18:00 still ahead.
    const earlier = await emmaClassAt(
      world,
      new Date('2027-11-09T12:00:00.000Z'),
    );
    await emmaClassAt(world, new Date('2027-11-09T22:00:00.000Z'));
    const day = {
      from: new Date('2027-11-09T00:00:00.000Z'),
      until: new Date('2027-11-10T00:00:00.000Z'),
    };
    // 12:00 in Bolivia: the first class is settled, the second not started.
    const noon = new Date('2027-11-09T16:00:00.000Z');
    await world.prisma.bookingArrival.create({
      data: {
        bookingId: earlier.booking.id,
        recordedByAccountId: admin.accountId,
        recordedAt: earlier.session.startsAt,
      },
    });
    await saveAttended(
      world,
      noon,
      emma,
      earlier.session.id,
      earlier.booking.id,
    );
    await payStatementsAt(world, noon).draftPeriodAsAdministrator(day, admin);
    const drafted = (
      await payStatementsAt(world, noon).listStatements(day, admin)
    ).find((row) => row.staffMemberId === emmaId)!;
    expect(drafted.lines).toEqual([expect.objectContaining({ kind: 'class' })]);

    // Wednesday 10 November, 09:00: the period is over, nobody redrafted it.
    const nextMorning = new Date('2027-11-10T13:00:00.000Z');
    const statements = payStatementsAt(world, nextMorning);
    await expect(
      codeOf(
        statements.approveStatement(
          {
            statementId: drafted.id,
            receiptImageAssetId: await readySalaryReceiptId(
              world.prisma,
              admin.accountId,
            ),
          },
          admin,
        ),
      ),
    ).resolves.toBe('pay_statement_attendance_pending');
    const after = (await statements.listStatements(day, admin)).find(
      (row) => row.staffMemberId === emmaId,
    );
    expect(after).toMatchObject({
      id: drafted.id,
      state: 'draft',
      lines: [
        expect.objectContaining({ kind: 'class' }),
        expect.objectContaining({ kind: 'attendance_pending' }),
      ],
    });
  });
});
