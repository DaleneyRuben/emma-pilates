import { randomUUID } from 'node:crypto';
import { createPrismaPayStatements } from '../../src/back-office/payroll/prisma-pay-statements';
import { salariedMonthFacts } from '../../src/back-office/payroll/salaried-pay-facts';
import { createPrismaEvaluationAttendance } from '../../src/booking/evaluations/prisma-evaluation-attendance';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import {
  branchIdOf,
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

const gabriela = deterministicId('staff-member:gabriela');
const january = new Date('2027-01-01T00:00:00.000Z');
// Friday 15 January 2027, 09:00 in Bolivia.
const midJanuary = new Date('2027-01-15T13:00:00.000Z');

// Review finding 5 (PR #447): marking an Evaluation «Asistió» or «Faltó»
// redrafts its statement at once. AFT-027: the mark no longer changes the
// pay, only how its line reads.
describe('nutritionist pay redrafted on evaluation attendance', () => {
  let world: EvaluationTestWorld;

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
  });

  afterAll(async () => {
    await world?.stop();
  });

  // One unmarked Evaluation of a new Client with Gabriela at Centro.
  const unmarkedEvaluation = async (startsAt: Date) => {
    const prisma = world.prisma;
    const admin = await world.principalOf('paola.mendoza@example.com');
    const block = await prisma.availabilityBlock.findFirstOrThrow({
      where: {
        nutritionistStaffMemberId: gabriela,
        branchId: branchIdOf('centro'),
      },
    });
    const slot = await prisma.evaluationSlot.create({
      data: {
        availabilityBlockId: block.id,
        nutritionistStaffMemberId: gabriela,
        branchId: block.branchId,
        startsAt,
        endsAt: new Date(startsAt.getTime() + 45 * 60_000),
        localMonth: january,
      },
    });
    const plan = await prisma.plan.findFirstOrThrow({
      orderBy: { displayOrder: 'asc' },
    });
    const client = await prisma.client.create({
      data: {
        name: 'Julia Rocha',
        referralCode: `REF-${randomUUID().slice(0, 8)}`,
        subscriptions: {
          create: {
            planId: plan.id,
            planNameSnapshot: plan.name,
            durationDaysSnapshot: 30,
            originalClassAllowance: 8,
            remainingClassAllowance: 8,
            startsOn: january,
            endsOn: new Date(january.getTime() + 29 * 86_400_000),
            activatedAt: january,
          },
        },
      },
      select: { id: true, subscriptions: { select: { id: true } } },
    });
    return prisma.evaluation.create({
      data: {
        clientId: client.id,
        subscriptionId: client.subscriptions[0].id,
        createdAt: new Date(january.getTime() + 12 * 3_600_000),
        evaluationSlotId: slot.id,
        eligibilityMonth: january,
        nutritionistCostCentavos: 5_000,
        state: 'BOOKED',
        createdByAccountId: admin.accountId,
      },
      select: { id: true },
    });
  };

  it('rewrites her Evaluation’s line as soon as she marks it', async () => {
    const prisma = world.prisma;
    const evaluation = await unmarkedEvaluation(
      new Date('2027-01-12T14:00:00.000Z'),
    );
    await createPrismaPayStatements(prisma, {
      now: () => midJanuary,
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
        salariedMonthFacts(prisma, from, until, midJanuary),
    }).draftMonth(january);
    const open = () =>
      prisma.payStatement.findFirstOrThrow({
        where: { evaluationId: evaluation.id, deletedAt: null },
        select: {
          id: true,
          totalCentavos: true,
          lines: {
            where: { deletedAt: null },
            select: { kind: true, detail: true },
          },
        },
      });
    // AFT-027 (follow-up 339a, owner answer 1): paid unmarked too.
    const drafted = await open();
    expect(drafted).toMatchObject({
      totalCentavos: 5_000,
      lines: [
        { kind: 'EVALUATION', detail: 'mar 12 ene · Julia Rocha · sin marcar' },
      ],
    });

    await createPrismaEvaluationAttendance(
      prisma,
      () => midJanuary,
    ).recordEvaluationAttended(
      evaluation.id,
      await world.principalOf('gabriela.flores@example.com'),
    );

    expect(await open()).toEqual({
      id: drafted.id,
      totalCentavos: 5_000,
      lines: [{ kind: 'EVALUATION', detail: 'mar 12 ene · Julia Rocha' }],
    });
  });
});
