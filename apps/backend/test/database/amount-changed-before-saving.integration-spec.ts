import { randomUUID } from 'node:crypto';
import {
  centro,
  codeOf as cashCodeOf,
  startCashCloseWorld,
} from './cash-close-test-support';
import { now as saleTime, plan } from './payment-lifecycle-test-support';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import {
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';
import { civil } from './payroll-finance-test-support';
import { readySalaryReceiptId } from './salary-receipt-test-support';
import { taughtClassOn } from './taught-class-support';
import { payStatementsAt } from './trainer-pay-test-class';

// Audit V03-04: nobody pays a total other than the one on the screen.
describe('a salary whose total moved while it was being paid', () => {
  let world: EvaluationTestWorld;
  const emma = deterministicId('staff-member:emma');
  const now = new Date('2027-02-02T14:00:00.000Z');

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
  });
  afterAll(async () => {
    await world?.stop();
  });

  it('pays nothing, and the new total can be read and paid', async () => {
    const admin = await world.principalOf('paola.mendoza@example.com');
    const statements = payStatementsAt(world, now);
    await taughtClassOn(world, emma, '2027-01-05');
    await statements.draftMonth(civil('2027-01-01'));
    const draft = () =>
      world.prisma.payStatement.findFirstOrThrow({
        where: { staffMemberId: emma, deletedAt: null },
      });
    const seen = await draft();
    // A class added since then: the redraft before paying finds it.
    await taughtClassOn(world, emma, '2027-01-12');
    const pay = async (expectedTotalCentavos?: number) =>
      cashCodeOf(
        statements.approveStatement(
          {
            statementId: seen.id,
            receiptImageAssetId: await readySalaryReceiptId(
              world.prisma,
              admin.accountId,
            ),
            expectedTotalCentavos,
          },
          admin,
        ),
      );

    await expect(pay(seen.totalCentavos)).resolves.toBe(
      'pay_statement_total_changed',
    );
    await expect(
      world.prisma.salaryPayment.count({ where: { staffMemberId: emma } }),
    ).resolves.toBe(0);
    const changed = await draft();
    expect(changed.state).toBe('DRAFT');
    expect(changed.totalCentavos).toBeGreaterThan(seen.totalCentavos);

    await expect(pay(changed.totalCentavos)).resolves.toBe('resolved');
  });
});

// Audit V01-7: a Cash Close is never edited, so it is not saved against cash
// nobody saw.
describe('a Cash Close whose cash moved while it was being counted', () => {
  let world: Awaited<ReturnType<typeof startCashCloseWorld>>;

  beforeAll(async () => {
    world = await startCashCloseWorld();
  });
  afterAll(async () => {
    await world?.world.stop();
  });

  it('closes nothing, and closes with the new amount', async () => {
    const { administrator, assistant, closes } = world;
    const buyer = await world.world.newClient('Venta de última hora');
    const seen = await closes().readToday({ branchId: centro }, administrator);
    await world.world
      .commands(saleTime)
      .recordCashPayment(
        { clientId: buyer.clientId, planId: plan.id, branchId: centro },
        administrator,
        randomUUID(),
      );
    const close = (
      expectedCentavos: number | undefined,
      by = administrator,
      countedCentavos = seen.expectedCentavos,
    ) =>
      cashCodeOf(
        closes().recordCashClose(
          { branchId: centro, countedCentavos, note: null, expectedCentavos },
          by,
          randomUUID(),
        ),
      );

    await expect(close(seen.expectedCentavos)).resolves.toBe(
      'cash_close_expected_changed',
    );
    const again = await closes().readToday({ branchId: centro }, administrator);
    expect(again.close).toBeNull();
    expect(again.expectedCentavos).toBeGreaterThan(seen.expectedCentavos);

    // Reception counts blind and sends no expected amount.
    await expect(
      close(undefined, assistant, again.expectedCentavos),
    ).resolves.toBe('resolved');
    // Somebody closed it first: that is said, not that the cash moved.
    await expect(close(seen.expectedCentavos)).resolves.toBe(
      'cash_close_already_recorded',
    );
  });
});
