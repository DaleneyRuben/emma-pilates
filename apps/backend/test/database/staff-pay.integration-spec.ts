import { coordinatorMonthFacts } from '../../src/back-office/payroll/coordinator-pay-facts';
import { createPrismaPayStatements } from '../../src/back-office/payroll/prisma-pay-statements';
import { salariedMonthFacts } from '../../src/back-office/payroll/salaried-pay-facts';
import { createPrismaStaffPay } from '../../src/back-office/payroll/staff-pay';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import {
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';
import {
  readySalaryReceipt,
  readySalaryReceiptId,
} from './salary-receipt-test-support';

const civil = (iso: string) => new Date(`${iso}T00:00:00.000Z`);
const november = civil('2026-11-01');
// Wed 2 Dec 2026, 09:00 in La Paz.
const now = new Date('2026-12-02T13:00:00.000Z');
const camila = deterministicId('staff-member:camila');
const carolina = deterministicId('staff-member:carolina');

// Owner, 2026-11-28 (E-D31, RW-sueldos-personal): what is owed of any period
// and what was paid in the month, with the person's role and QR.
describe('staff pay (PostgreSQL)', () => {
  let world: EvaluationTestWorld;

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
  });

  afterAll(async () => {
    await world?.stop();
  });

  it('lists the month’s Por pagar, Más adelante and Pagado with each QR', async () => {
    const prisma = world.prisma;
    const admin = await world.principalOf('paola.mendoza@example.com');
    const statements = createPrismaPayStatements(prisma, {
      now: () => now,
      factsOfMonth: () =>
        Promise.resolve({
          rates: {
            classCentavos: 6_500,
            includedStudents: 4,
            extraStudentCentavos: 800,
            minimumNotMetCentavos: 2_500,
            commissionPercent: 10,
          },
          trainers: [],
        }),
      coordinatorFactsOfMonth: (from, until) =>
        coordinatorMonthFacts(prisma, from, until),
      salariedFactsOfMonth: (from, until) =>
        salariedMonthFacts(prisma, from, until, now),
    });
    await statements.draftMonth(november);
    const camilaStatement = await prisma.payStatement.findFirstOrThrow({
      where: { staffMemberId: camila, periodStart: november, deletedAt: null },
    });
    await prisma.staffPayoutQr.create({
      data: {
        staffMemberId: carolina,
        imageAssetId: (await readySalaryReceipt(prisma, admin.accountId)).id,
        uploadedByAccountId: admin.accountId,
        problemReportedAt: now,
        problemReportedByAccountId: admin.accountId,
      },
    });
    const staffPay = createPrismaStaffPay(prisma, { now: () => now });

    const before = await staffPay.readStaffPay({ month: november }, admin);
    expect(
      before.rows.map((row) => [
        row.statement.staffMemberId,
        row.role,
        row.standing,
        row.payoutQr,
      ]),
    ).toEqual([
      [camila, 'assistant', 'to_pay', 'none'],
      [carolina, 'coordinator', 'later', 'flagged'],
    ]);
    expect(before.toPay).toEqual({ count: 1, totalCentavos: 280_000 });
    expect(before.later).toEqual({ count: 1, totalCentavos: 350_000 });

    await statements.approveStatement(
      {
        statementId: camilaStatement.id,
        receiptImageAssetId: await readySalaryReceiptId(
          prisma,
          admin.accountId,
        ),
        amountCentavos: 285_000,
        // Review: paid on 2 Dec with November's last day as its date.
        paidOn: '2026-11-30',
      },
      admin,
    );

    const december = await staffPay.readStaffPay(
      { month: civil('2026-12-01') },
      admin,
    );
    expect(december.rows[1]).toMatchObject({
      role: 'assistant',
      standing: 'paid',
      paidOn: civil('2026-11-30'),
      paidAmountCentavos: 285_000,
      hasReceipt: true,
    });
    expect(december.paid).toEqual({ count: 1, totalCentavos: 285_000 });
    // November shows her as paid on its last day too, and owes her nothing.
    const afterNovember = await staffPay.readStaffPay(
      { month: november },
      admin,
    );
    expect(
      afterNovember.rows.map((row) => [
        row.statement.staffMemberId,
        row.standing,
      ]),
    ).toEqual([
      [carolina, 'later'],
      [camila, 'paid'],
    ]);
  });
});
