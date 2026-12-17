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

    // AFT-027 (follow-up 339a, owner answers 1 and 6): every Evaluation
    // held is paid on its own statement, Bea's «Faltó» too.
    const perEvaluation = await prisma.payStatement.findMany({
      where: {
        staffMemberId: gabriela,
        deletedAt: null,
        evaluationId: { not: null },
      },
      orderBy: { periodStart: 'asc' },
      select: {
        totalCentavos: true,
        lines: {
          where: { deletedAt: null },
          select: { kind: true, detail: true, amountCentavos: true },
        },
      },
    });
    expect(perEvaluation).toEqual(
      [
        'mar 3 nov · Ana Justiniano',
        'jue 5 nov · Bea Montaño · faltó',
        'mié 25 nov · Flor Ríos',
      ].map((detail) => ({
        totalCentavos: 5_000,
        lines: [{ kind: 'EVALUATION', detail, amountCentavos: 5_000 }],
      })),
    );
    expect(of(gabriela)).toBeUndefined();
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
  it('pays each December Evaluation apart and at once, whatever its mark', async () => {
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
    // 18:00 on Wednesday 9 December in La Paz, the day Hilda was seen.
    const sameDay = new Date('2026-12-09T22:00:00.000Z');
    const statements = createPrismaPayStatements(prisma, {
      now: () => sameDay,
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
        salariedMonthFacts(prisma, from, until, sameDay),
    });
    await statements.draftMonth(december);

    const own = (await statements.listOwnStatements(nutritionist)).filter(
      (row) => row.periodStart >= december,
    );
    expect(
      own.map((row) => [row.totalCentavos, row.unmarkedEvaluations, row.lines]),
    ).toEqual([
      [
        5_000,
        0,
        [
          {
            kind: 'evaluation',
            detail: 'mié 9 dic · Hilda Paz · sin marcar',
            amountCentavos: 5_000,
          },
        ],
      ],
      [
        5_000,
        0,
        [
          {
            kind: 'evaluation',
            detail: 'vie 4 dic · Inés Mar · faltó',
            amountCentavos: 5_000,
          },
        ],
      ],
      [
        5_000,
        0,
        [
          {
            kind: 'evaluation',
            detail: 'jue 3 dic · Gina Soto',
            amountCentavos: 5_000,
          },
        ],
      ],
    ]);

    // Hilda's is payable the same day, unmarked.
    await expect(
      statements
        .approveStatement(
          {
            statementId: own[0].id,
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
        ),
    ).resolves.toBe('approved');
  });
});
