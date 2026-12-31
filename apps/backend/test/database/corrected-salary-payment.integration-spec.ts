import { createPrismaSalaryPayments } from '../../src/back-office/payroll/prisma-salary-payments';
import { createPrismaStaffPay } from '../../src/back-office/payroll/staff-pay';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import {
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';
import { civil } from './payroll-finance-test-support';
import { readySalaryReceiptId } from './salary-receipt-test-support';
import { taughtClassOn } from './taught-class-support';
import { payStatementsAt } from './trainer-pay-test-class';

// Audit V03-06: a payment corrected to another person paid nobody's salary.
describe('a Salary Payment corrected to another person', () => {
  let world: EvaluationTestWorld;
  const emma = deterministicId('staff-member:emma');
  const daniela = deterministicId('staff-member:daniela');
  const now = new Date('2027-02-02T14:00:00.000Z');

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
  });
  afterAll(async () => {
    await world?.stop();
  });

  it('owes the first person again, and pays her once if it comes back', async () => {
    const admin = await world.principalOf('paola.mendoza@example.com');
    const statements = payStatementsAt(world, now);
    await taughtClassOn(world, emma, '2027-01-05');
    await statements.draftMonth(civil('2027-01-01'));
    const draft = await world.prisma.payStatement.findFirstOrThrow({
      where: { staffMemberId: emma, deletedAt: null, state: 'DRAFT' },
    });
    const approve = async () =>
      statements.approveStatement(
        {
          statementId: draft.id,
          receiptImageAssetId: await readySalaryReceiptId(
            world.prisma,
            admin.accountId,
          ),
        },
        admin,
      );
    const paid = await approve();
    const correctTo = (staffMemberId: string) =>
      createPrismaSalaryPayments(world.prisma, {
        now: () => now,
      }).updateSalaryPayment(
        {
          salaryPaymentId: paid.salaryPaymentId!,
          staffMemberId,
          amountCentavos: 6_500,
          paidOn: civil('2027-02-02'),
        },
        admin,
      );
    const hers = async () =>
      (
        await createPrismaStaffPay(world.prisma, {
          now: () => now,
        }).readStaffPay({ month: civil('2027-02-01') }, admin)
      ).rows
        .filter((row) => row.statement.staffMemberId === emma)
        .map((row) => row.standing);
    expect(await hers()).toEqual(['paid']);

    await correctTo(daniela);
    expect(await hers()).toEqual(['to_pay']);

    await correctTo(emma);
    expect(await hers()).toEqual(['paid']);

    await correctTo(daniela);
    const again = await approve();
    expect(again).toMatchObject({ state: 'approved' });
    expect(again.salaryPaymentId).not.toBe(paid.salaryPaymentId);

    // Paid apart meanwhile: the old payment coming back changes nothing.
    await correctTo(emma);
    await expect(
      world.prisma.payStatement.findUniqueOrThrow({ where: { id: draft.id } }),
    ).resolves.toMatchObject({ salaryPaymentId: again.salaryPaymentId });
  });
});
