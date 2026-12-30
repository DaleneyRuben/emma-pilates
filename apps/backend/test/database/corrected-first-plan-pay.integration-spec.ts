import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import {
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';
import { civil, payrollFixtures } from './payroll-finance-test-support';
import { readySalaryReceiptId } from './salary-receipt-test-support';
import { payStatementsAt } from './trainer-pay-test-class';

// A sale voided and made again in the same month is one first Plan. A Trainer
// paid by month has been paid nothing for it yet; one paid by day, week or
// quincena may have her commission already.
describe('the commission of a first Plan sold again after a void', () => {
  let world: EvaluationTestWorld;
  const emmaId = deterministicId('staff-member:emma');
  const december = civil('2026-12-01');
  const at = (day: string) => new Date(`${day}T14:00:00.000Z`);
  const administrator = () => world.principalOf('paola.mendoza@example.com');
  const { newClient, sell, voidSale } = payrollFixtures(
    () => world,
    administrator,
  );

  beforeEach(async () => {
    world = await startEvaluationTestWorld();
  });
  afterEach(async () => {
    await world?.stop();
  });

  const paidWeekly = async () =>
    world.prisma.staffPayPeriod.create({
      data: {
        staffMemberId: emmaId,
        period: 'WEEKLY',
        effectiveFrom: civil('2026-11-30'),
        createdByAccountId: (await administrator()).accountId,
        createdAt: at('2026-11-20'),
      },
    });
  // As the hourly job, and then every payment that is due.
  const payWhatIsDue = async (now: Date) => {
    const pay = payStatementsAt(world, now);
    const admin = await administrator();
    await pay.draftMonth(december);
    const due = await pay.listStatements({ month: december }, admin);
    for (const { id, state, approvableOn } of due) {
      if (state !== 'draft' || approvableOn > now) continue;
      await pay.approveStatement(
        {
          statementId: id,
          receiptImageAssetId: await readySalaryReceiptId(
            world.prisma,
            admin.accountId,
          ),
        },
        admin,
      );
    }
  };
  const commissions = async () =>
    (
      await world.prisma.payStatementLine.findMany({
        where: {
          kind: 'COMMISSION',
          deletedAt: null,
          payStatement: { staffMemberId: emmaId, deletedAt: null },
        },
        select: { amountCentavos: true, payStatement: true },
      })
    ).map((line) => [line.payStatement.state, line.amountCentavos]);
  const sellOn = (clientId: string, day: string) =>
    sell({ clientId, decidedAt: at(day), startsOn: civil(day) });

  it('is paid once to a Trainer paid by month', async () => {
    const clientId = await newClient('Lucía Mensual', emmaId);
    const wrong = await sellOn(clientId, '2026-12-09');
    await payWhatIsDue(at('2026-12-14'));
    await voidSale(wrong.id, at('2026-12-21'));
    await sellOn(clientId, '2026-12-21');
    await payWhatIsDue(at('2027-01-04'));
    expect(await commissions()).toEqual([['APPROVED', 5_900]]);
  });

  it('is not paid again when her week was already paid', async () => {
    await paidWeekly();
    const clientId = await newClient('Lucía Semanal', emmaId);
    const wrong = await sellOn(clientId, '2026-12-09');
    await payWhatIsDue(at('2026-12-14'));
    expect(await commissions()).toEqual([['APPROVED', 5_900]]);
    await voidSale(wrong.id, at('2026-12-21'));
    await sellOn(clientId, '2026-12-21');
    await payWhatIsDue(at('2027-01-04'));
    expect(await commissions()).toEqual([['APPROVED', 5_900]]);
  });

  it('is paid with the new sale when the void came before her week was paid', async () => {
    await paidWeekly();
    const clientId = await newClient('Lucía A Tiempo', emmaId);
    const wrong = await sellOn(clientId, '2026-12-09');
    await voidSale(wrong.id, at('2026-12-11'));
    await payWhatIsDue(at('2026-12-14'));
    expect(await commissions()).toEqual([]);
    await sellOn(clientId, '2026-12-21');
    await payWhatIsDue(at('2027-01-04'));
    expect(await commissions()).toEqual([['APPROVED', 5_900]]);
  });
});
