import { randomUUID } from 'node:crypto';
import { BackOfficeError } from '../../src/back-office/back-office-errors';
import { coordinatorMonthFacts } from '../../src/back-office/payroll/coordinator-pay-facts';
import { createPrismaPayStatements } from '../../src/back-office/payroll/prisma-pay-statements';
import { salariedMonthFacts } from '../../src/back-office/payroll/salaried-pay-facts';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import {
  branchIdOf,
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';
import { readySalaryReceiptId } from './salary-receipt-test-support';

const november = new Date('2026-11-01T00:00:00.000Z');
const afterNovember = new Date('2026-12-02T13:00:00.000Z');
const december = new Date('2026-12-01T00:00:00.000Z');
const afterDecember = new Date('2027-01-02T13:00:00.000Z');
const gabriela = deterministicId('staff-member:gabriela');
const camila = deterministicId('staff-member:camila');
const carolina = deterministicId('staff-member:carolina');

// Owner, 2026-11-28 (staff payments, Cambio 8): the Assistant and the
// Nutritionist get a monthly Pay Statement too. Hers is her monthly salary;
// the Nutritionist's is one line per Evaluation held (one the Client missed
// counts), at her pay per Evaluation; the Coordinator's base is her salary.
describe('salaried pay statements (PostgreSQL)', () => {
  let world: EvaluationTestWorld;

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
  });

  afterAll(async () => {
    await world?.stop();
  });

  // Each Evaluation is a Client's own, covered by her own Plan.
  const evaluation = async (
    clientName: string,
    startsAt: string,
    extra: {
      state?: 'BOOKED' | 'NO_SHOW' | 'CANCELLED';
      nutritionistCostCentavos?: number | null;
      slotReleasedAt?: Date;
      attendedAt?: Date;
      month?: Date;
    } = {},
  ) => {
    const prisma = world.prisma;
    const admin = await world.principalOf('paola.mendoza@example.com');
    const branchId = branchIdOf('centro');
    const starts = new Date(startsAt);
    const month = extra.month ?? november;
    // Her fixture block at Centro holds the slot; its hours do not matter here.
    const block = await prisma.availabilityBlock.findFirstOrThrow({
      where: { nutritionistStaffMemberId: gabriela, branchId },
    });
    const slot = await prisma.evaluationSlot.create({
      data: {
        availabilityBlockId: block.id,
        nutritionistStaffMemberId: gabriela,
        branchId,
        startsAt: starts,
        endsAt: new Date(starts.getTime() + 45 * 60_000),
        localMonth: month,
      },
    });
    const plan = await prisma.plan.findFirstOrThrow({
      orderBy: { displayOrder: 'asc' },
    });
    const client = await prisma.client.create({
      data: {
        name: clientName,
        referralCode: `REF-${randomUUID().slice(0, 8)}`,
        subscriptions: {
          create: {
            planId: plan.id,
            planNameSnapshot: plan.name,
            durationDaysSnapshot: 30,
            originalClassAllowance: 8,
            remainingClassAllowance: 8,
            startsOn: month,
            endsOn: new Date(month.getTime() + 29 * 86_400_000),
            activatedAt: month,
          },
        },
      },
      select: { id: true, subscriptions: { select: { id: true } } },
    });
    const cancelled = extra.state === 'CANCELLED';
    await prisma.evaluation.create({
      data: {
        clientId: client.id,
        subscriptionId: client.subscriptions[0].id,
        cancelledAt: cancelled ? starts : undefined,
        cancelledByAccountId: cancelled ? admin.accountId : undefined,
        cancellationCause: cancelled ? 'CLIENT_REQUEST' : undefined,
        createdAt: new Date(month.getTime() + 12 * 3_600_000),
        evaluationSlotId: slot.id,
        eligibilityMonth: month,
        nutritionistCostCentavos:
          extra.nutritionistCostCentavos === undefined
            ? 5_000
            : extra.nutritionistCostCentavos,
        state: extra.state ?? 'BOOKED',
        slotReleasedAt: extra.slotReleasedAt,
        attendedAt: extra.attendedAt,
        createdByAccountId: admin.accountId,
      },
    });
  };

  it('drafts the Assistant’s salary, the Nutritionist’s Evaluations, and the Coordinator’s base', async () => {
    const prisma = world.prisma;
    await evaluation('Ana Justiniano', '2026-11-03T14:00:00.000Z', {
      attendedAt: new Date('2026-11-03T14:30:00.000Z'),
    });
    await evaluation('Bea Montaño', '2026-11-05T14:00:00.000Z', {
      state: 'NO_SHOW',
    });
    await evaluation('Cata Paz', '2026-11-10T14:00:00.000Z', {
      state: 'CANCELLED',
    });
    await evaluation('Dora Vaca', '2026-11-12T14:00:00.000Z', {
      slotReleasedAt: new Date('2026-11-11T12:00:00.000Z'),
    });
    await evaluation('Eva Rocha', '2026-11-20T14:00:00.000Z', {
      nutritionistCostCentavos: null,
    });
    // Unmarked, but held before marking started (2026-12-01): paid.
    await evaluation('Flor Ríos', '2026-11-25T14:00:00.000Z');
    // A new salary from December leaves November's alone.
    await prisma.staffSalary.create({
      data: {
        staffMemberId: camila,
        kind: 'MONTHLY',
        amountCentavos: 300_000,
        effectiveFrom: new Date('2026-12-01T00:00:00.000Z'),
      },
    });

    const statements = createPrismaPayStatements(prisma, {
      now: () => afterNovember,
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
        salariedMonthFacts(prisma, from, until, afterNovember),
    });
    await statements.draftMonth(november);

    const drafted = await prisma.payStatement.findMany({
      where: { periodStart: november, deletedAt: null },
      select: {
        staffMemberId: true,
        totalCentavos: true,
        lines: {
          where: { deletedAt: null },
          orderBy: { position: 'asc' },
          select: { kind: true, detail: true, amountCentavos: true },
        },
      },
    });
    const of = (staffMemberId: string) =>
      drafted.find((statement) => statement.staffMemberId === staffMemberId);

    expect(of(gabriela)).toEqual({
      staffMemberId: gabriela,
      // Owner, 2026-12-10 («solo las que asistió»): Bea's «Faltó» pays
      // nothing and leaves no line.
      totalCentavos: 10_000,
      lines: [
        {
          kind: 'EVALUATION',
          detail: 'mar 3 nov · Ana Justiniano',
          amountCentavos: 5_000,
        },
        {
          kind: 'EVALUATION',
          detail: 'mié 25 nov · Flor Ríos',
          amountCentavos: 5_000,
        },
      ],
    });
    expect(of(camila)).toEqual({
      staffMemberId: camila,
      totalCentavos: 280_000,
      lines: [
        { kind: 'BASE', detail: 'Sueldo mensual', amountCentavos: 280_000 },
      ],
    });
    expect(of(carolina)?.lines[0]).toEqual({
      kind: 'BASE',
      detail: 'Base',
      amountCentavos: 350_000,
    });
    // The two test Nutritionists have no pay per Evaluation set.
    expect(of(deterministicId('test-nutritionist:carla'))).toBeUndefined();
  });

  // Review: deactivating her before payday must not erase the month she
  // worked; someone gone before the month began is not drafted.
  it('keeps the last month of someone deactivated after it began', async () => {
    const prisma = world.prisma;
    const draft = () =>
      createPrismaPayStatements(prisma, {
        now: () => afterNovember,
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
        salariedFactsOfMonth: (from, until) =>
          salariedMonthFacts(prisma, from, until, afterNovember),
      }).draftMonth(november);
    const camilaNovember = () =>
      prisma.payStatement.count({
        where: {
          staffMemberId: camila,
          periodStart: november,
          deletedAt: null,
        },
      });
    await draft();
    expect(await camilaNovember()).toBe(1);

    await prisma.account.updateMany({
      where: { staffMemberId: camila },
      data: { disabledAt: new Date('2026-12-01T14:00:00.000Z') },
    });
    await draft();
    expect(await camilaNovember()).toBe(1);

    await prisma.account.updateMany({
      where: { staffMemberId: camila },
      data: { disabledAt: new Date('2026-10-20T14:00:00.000Z') },
    });
    await draft();
    expect(await camilaNovember()).toBe(0);
  });

  // Owner, 2026-12-10 («(b) Como la instructora»): like a class waiting for
  // its Attendance, an unmarked Evaluation holds her statement, and it stays
  // out of «Mis pagos» until she marks it.
  it('holds her statement while an Evaluation is unmarked', async () => {
    const prisma = world.prisma;
    await evaluation('Gina Soto', '2026-12-03T14:00:00.000Z', {
      attendedAt: new Date('2026-12-03T14:30:00.000Z'),
      month: december,
    });
    await evaluation('Inés Mar', '2026-12-04T14:00:00.000Z', {
      state: 'NO_SHOW',
      month: december,
    });
    await evaluation('Hilda Paz', '2026-12-09T14:00:00.000Z', {
      month: december,
    });
    const admin = await world.principalOf('paola.mendoza@example.com');
    const nutritionist = await world.principalOf('gabriela.flores@example.com');
    const statements = createPrismaPayStatements(prisma, {
      now: () => afterDecember,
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
      salariedFactsOfMonth: (from, until) =>
        salariedMonthFacts(prisma, from, until, afterDecember),
    });
    await statements.draftMonth(december);
    const approve = async () => {
      const statement = await prisma.payStatement.findFirstOrThrow({
        where: {
          staffMemberId: gabriela,
          periodStart: december,
          deletedAt: null,
        },
      });
      return statements
        .approveStatement(
          {
            statementId: statement.id,
            receiptImageAssetId: await readySalaryReceiptId(
              prisma,
              admin.accountId,
            ),
          },
          admin,
        )
        .then(
          () => 'approved',
          (error: unknown) =>
            error instanceof BackOfficeError ? error.code : String(error),
        );
    };

    await expect(approve()).resolves.toBe('pay_statement_attendance_pending');
    const [own] = await statements.listOwnStatements(nutritionist);
    expect(own).toMatchObject({
      totalCentavos: 5_000,
      unmarkedEvaluations: 1,
    });
    expect(own.lines.map((line) => line.kind)).toEqual(['evaluation']);

    await prisma.evaluation.updateMany({
      where: { client: { name: 'Hilda Paz' } },
      data: { attendedAt: new Date('2026-12-09T15:00:00.000Z') },
    });
    await statements.draftMonth(december);
    const [marked] = await statements.listOwnStatements(nutritionist);
    expect(marked).toMatchObject({
      totalCentavos: 10_000,
      unmarkedEvaluations: 0,
    });
    await expect(approve()).resolves.toBe('approved');
  });
});
