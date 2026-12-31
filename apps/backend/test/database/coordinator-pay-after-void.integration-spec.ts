import { BackOfficeError } from '../../src/back-office/back-office-errors';
import { coordinatorMonthFacts } from '../../src/back-office/payroll/coordinator-pay-facts';
import { createPrismaPayStatements } from '../../src/back-office/payroll/prisma-pay-statements';
import { salariedMonthFacts } from '../../src/back-office/payroll/salaried-pay-facts';
import { trainerMonthFacts } from '../../src/back-office/payroll/trainer-pay-facts';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import {
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';
import { civil, payrollFixtures } from './payroll-finance-test-support';
import { readySalaryReceiptId } from './salary-receipt-test-support';

type Approval = Parameters<
  ReturnType<typeof createPrismaPayStatements>['approveStatement']
>[0];

const base = 350_000;
const commission = 5_000;

// Owner, 2026-12-31: her month is worked out again right before it is paid,
// so nobody is paid the commission of a sale voided since the hourly draft.
describe('paying a Coordinator after a sale was voided', () => {
  let world: EvaluationTestWorld;
  const carolina = deterministicId('staff-member:carolina');
  const december = civil('2026-12-01');
  const at = (day: string) => new Date(`${day}T14:00:00.000Z`);
  const payday = at('2027-01-09');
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

  const statements = (now = payday) =>
    createPrismaPayStatements(world.prisma, {
      now: () => now,
      factsOfMonth: (from, until, id) =>
        trainerMonthFacts(world.prisma, from, until, id),
      coordinatorFactsOfMonth: (from, until) =>
        coordinatorMonthFacts(world.prisma, from, until),
      salariedFactsOfMonth: (from, until) =>
        salariedMonthFacts(world.prisma, from, until, now),
    });
  const receipt = async () =>
    readySalaryReceiptId(world.prisma, (await administrator()).accountId);
  const sellOn = async (name: string, day: string) =>
    sell({
      clientId: await newClient(name),
      decidedAt: at(day),
      startsOn: civil(day),
    });
  const read = async (id: string) => {
    const row = await world.prisma.payStatement.findUniqueOrThrow({
      where: { id },
      include: {
        lines: { where: { deletedAt: null }, orderBy: { position: 'asc' } },
      },
    });
    return {
      state: row.state,
      withdrawn: row.deletedAt !== null,
      total: row.totalCentavos,
      lines: row.lines.map((line) => `${line.kind} ${line.amountCentavos}`),
    };
  };
  const draftOf = async (staffMemberId: string) => {
    await statements().draftMonth(december);
    return (
      await world.prisma.payStatement.findFirstOrThrow({
        where: { staffMemberId, month: december, deletedAt: null },
        select: { id: true },
      })
    ).id;
  };
  const pay = async (
    statementId: string,
    input: Omit<Approval, 'statementId'> = {},
  ): Promise<string> =>
    statements()
      .approveStatement(
        { statementId, receiptImageAssetId: await receipt(), ...input },
        await administrator(),
      )
      .then(
        () => 'paid',
        (error: unknown) =>
          error instanceof BackOfficeError ? error.code : String(error),
      );
  const payments = async () =>
    (
      await world.prisma.salaryPayment.findMany({
        where: { staffMemberId: carolina },
        select: { amountCentavos: true },
      })
    ).map(({ amountCentavos }) => amountCentavos);

  // Drafted with two commissions; then one of the sales is voided.
  const staleDraft = async () => {
    const wrong = await sellOn('Venta anulada', '2026-12-10');
    await sellOn('Venta buena', '2026-12-12');
    const id = await draftOf(carolina);
    const seen = base + 2 * commission;
    expect(await read(id)).toMatchObject({ total: seen, state: 'DRAFT' });
    await voidSale(wrong.id, at('2027-01-09'));
    return { id, seen, owed: base + commission };
  };

  // What each screen sends: «Aprobar» and the Staff app the total alone,
  // «Pagar» and «Registrar pago» the amount too.
  it.each([
    ['«Aprobar» and the Staff app', false],
    ['«Pagar» and «Registrar pago»', true],
  ])('refuses the old total and pays the new one: %s', async (_, amount) => {
    const { id, seen, owed } = await staleDraft();
    const body = (total: number) => ({
      expectedTotalCentavos: total,
      ...(amount ? { amountCentavos: total } : {}),
    });

    await expect(pay(id, body(seen))).resolves.toBe(
      'pay_statement_total_changed',
    );
    expect(await payments()).toEqual([]);
    // The same draft, already with the new total for the screen to read.
    expect(await read(id)).toEqual({
      state: 'DRAFT',
      withdrawn: false,
      total: owed,
      lines: [`BASE ${base}`, `NEW_CLIENT ${commission}`],
    });

    await expect(pay(id, body(owed))).resolves.toBe('paid');
    expect(await payments()).toEqual([owed]);
  });

  it('pays the new total to an app that says neither total nor amount', async () => {
    const { id, owed } = await staleDraft();
    await expect(pay(id)).resolves.toBe('paid');
    expect(await payments()).toEqual([owed]);
  });

  it('pays the amount typed, and keeps the new total on the statement', async () => {
    const { id, seen, owed } = await staleDraft();
    await expect(pay(id, { amountCentavos: seen })).resolves.toBe('paid');
    expect(await payments()).toEqual([seen]);
    expect(await read(id)).toMatchObject({ state: 'APPROVED', total: owed });
  });

  it('never touches a paid statement, and answers a retry as before', async () => {
    const sale = await sellOn('Venta anulada después', '2026-12-10');
    const id = await draftOf(carolina);
    const photo = await receipt();
    const total = base + commission;
    const once = {
      receiptImageAssetId: photo,
      expectedTotalCentavos: total,
    };
    await expect(pay(id, once)).resolves.toBe('paid');
    const paid = await read(id);
    await voidSale(sale.id, at('2027-01-09'));

    await expect(pay(id, once)).resolves.toBe('paid');
    await expect(pay(id)).resolves.toBe('pay_statement_already_paid');
    expect(await read(id)).toEqual(paid);
    expect(await payments()).toEqual([total]);
  });

  it('answers that the salary is gone when nothing is left to pay', async () => {
    await world.prisma.staffSalary.deleteMany({
      where: { staffMemberId: carolina },
    });
    const sale = await sellOn('Única venta', '2026-12-10');
    const id = await draftOf(carolina);
    expect(await read(id)).toMatchObject({ total: commission });
    await voidSale(sale.id, at('2027-01-09'));

    await expect(pay(id, { expectedTotalCentavos: commission })).resolves.toBe(
      'pay_statement_not_found',
    );
    expect(await read(id)).toMatchObject({ withdrawn: true, state: 'DRAFT' });
    expect(await payments()).toEqual([]);
  });

  it('says the month is still open before its renewal week ends', async () => {
    const { id } = await staleDraft();
    await expect(
      statements(at('2027-01-07')).approveStatement(
        { statementId: id, receiptImageAssetId: await receipt() },
        await administrator(),
      ),
    ).rejects.toMatchObject({ code: 'pay_statement_month_open' });
  });

  describe('who had another Role before', () => {
    const changedOn = async (day: string, previousRole: string) => {
      const account = await world.prisma.account.findFirstOrThrow({
        where: { staffMemberId: carolina },
        select: { id: true },
      });
      await world.prisma.auditRecord.create({
        data: {
          actionCode: 'staff_member.role_changed',
          outcome: 'SUCCEEDED',
          actorKind: 'ACCOUNT',
          actorAccountId: (await administrator()).accountId,
          actorRole: 'ADMINISTRATOR',
          targetType: 'account',
          targetId: account.id,
          correlationId: account.id,
          occurredAt: at(day),
          metadata: { previousRole, role: 'coordinator' },
        },
      });
    };
    const replaceLines = async (
      id: string,
      kind: 'ATTENDANCE_PENDING' | 'BASE',
      amountCentavos: number,
    ) => {
      await world.prisma.payStatementLine.updateMany({
        where: { payStatementId: id },
        data: { deletedAt: payday },
      });
      await world.prisma.payStatement.update({
        where: { id },
        data: {
          totalCentavos: amountCentavos,
          lines: {
            create: { kind, detail: 'Prueba', amountCentavos, position: 0 },
          },
        },
      });
    };

    it('keeps her base and her own commissions in the month she changed', async () => {
      await changedOn('2026-12-11', 'assistant');
      const wrong = await sellOn('Suya, anulada', '2026-12-14');
      await sellOn('Suya', '2026-12-15');
      await sellOn('De antes', '2026-12-04');
      const id = await draftOf(carolina);
      expect(await read(id)).toMatchObject({ total: base + 2 * commission });
      await voidSale(wrong.id, at('2027-01-09'));

      await expect(pay(id)).resolves.toBe('paid');
      expect(await read(id)).toMatchObject({
        total: base + commission,
        lines: [`BASE ${base}`, `NEW_CLIENT ${commission}`],
      });
    });

    it('leaves the month she worked before being Coordinator as it was', async () => {
      await sellOn('No es suya', '2026-12-10');
      const id = await draftOf(carolina);
      await replaceLines(id, 'BASE', 280_000);
      await changedOn('2027-01-04', 'assistant');

      await expect(pay(id, { expectedTotalCentavos: 280_000 })).resolves.toBe(
        'paid',
      );
      expect(await payments()).toEqual([280_000]);
    });

    it('leaves the classes she gave as a Trainer, still without Attendance', async () => {
      const id = await draftOf(carolina);
      await replaceLines(id, 'ATTENDANCE_PENDING', 0);
      await changedOn('2026-12-31', 'trainer');

      await expect(pay(id)).resolves.toBe('pay_statement_attendance_pending');
      expect(await read(id)).toMatchObject({
        withdrawn: false,
        lines: ['ATTENDANCE_PENDING 0'],
      });
    });
  });
});
