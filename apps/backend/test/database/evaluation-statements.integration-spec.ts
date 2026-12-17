import { draftEvaluationStatements } from '../../src/back-office/payroll/evaluation-statements';
import { createPrismaPayStatements } from '../../src/back-office/payroll/prisma-pay-statements';
import { salariedMonthFacts } from '../../src/back-office/payroll/salaried-pay-facts';
import { civil } from './payroll-finance-test-support';
import {
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';
import {
  evaluationWithGabriela,
  gabrielaId,
} from './nutritionist-evaluation-support';

// AFT-027 (follow-up 339a, owner answers 1 and 6): every Evaluation she held
// is paid, «Asistió», «Faltó» or unmarked, each with its own statement,
// payment and receipt, payable at once.
describe('a pay statement per evaluation', () => {
  let world: EvaluationTestWorld;

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
  });

  afterAll(async () => {
    await world?.stop();
  });

  const statements = (now: Date) =>
    createPrismaPayStatements(world.prisma, {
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
      salariedFactsOfMonth: (from, until) =>
        salariedMonthFacts(world.prisma, from, until, now),
    });

  const liveOf = () =>
    world.prisma.payStatement.findMany({
      where: { staffMemberId: gabrielaId, deletedAt: null },
      orderBy: [{ periodStart: 'asc' }, { createdAt: 'asc' }],
      select: {
        evaluationId: true,
        periodStart: true,
        periodEnd: true,
        state: true,
        totalCentavos: true,
        lines: {
          where: { deletedAt: null },
          select: { kind: true, detail: true, amountCentavos: true },
        },
      },
    });

  it('drafts one statement per Evaluation held, marked or not', async () => {
    const missed = await evaluationWithGabriela(
      world,
      new Date('2028-02-16T13:00:00.000Z'),
      'Valeria Quiroga',
    );
    await world.prisma.evaluation.update({
      where: { id: missed.id },
      data: { state: 'NO_SHOW' },
    });
    const unmarked = await evaluationWithGabriela(
      world,
      new Date('2028-02-16T19:00:00.000Z'),
      'Mariana Peña',
    );
    // Not held yet at 17:00 on 16 February in La Paz.
    await evaluationWithGabriela(world, new Date('2028-02-17T13:00:00.000Z'));

    const now = new Date('2028-02-16T21:00:00.000Z');
    await statements(now).draftMonth(civil('2028-02-01'));

    const live = await liveOf();
    expect(live).toEqual([
      {
        evaluationId: missed.id,
        periodStart: civil('2028-02-16'),
        periodEnd: civil('2028-02-17'),
        state: 'DRAFT',
        totalCentavos: 5_000,
        lines: [
          {
            kind: 'EVALUATION',
            detail: 'mié 16 feb · Valeria Quiroga · faltó',
            amountCentavos: 5_000,
          },
        ],
      },
      {
        evaluationId: unmarked.id,
        periodStart: civil('2028-02-16'),
        periodEnd: civil('2028-02-17'),
        state: 'DRAFT',
        totalCentavos: 5_000,
        lines: [
          {
            kind: 'EVALUATION',
            detail: 'mié 16 feb · Mariana Peña · sin marcar',
            amountCentavos: 5_000,
          },
        ],
      },
    ]);

    // Payable at once: the list says so on its own day.
    const admin = await world.principalOf('paola.mendoza@example.com');
    const listed = await statements(now).listStatements(
      { from: civil('2028-02-16'), until: civil('2028-02-17') },
      admin,
    );
    expect(
      listed
        .filter((row) => row.staffMemberId === gabrielaId)
        .map((row) => row.approvableOn),
    ).toEqual([civil('2028-02-16'), civil('2028-02-16')]);

    // A redraft writes nothing new; a cancelled one is withdrawn.
    await world.prisma.evaluation.update({
      where: { id: unmarked.id },
      data: {
        state: 'CANCELLED',
        cancelledAt: now,
        cancelledByAccountId: admin.accountId,
        cancellationCause: 'STAFF_CANCELLED',
      },
    });
    await statements(now).draftMonth(civil('2028-02-01'));
    expect((await liveOf()).map((row) => row.evaluationId)).toEqual([
      missed.id,
    ]);
  });

  it('leaves a month already paid as a month and withdraws an old month draft', async () => {
    await world.prisma.payStatement.create({
      data: {
        staffMemberId: gabrielaId,
        month: civil('2028-04-01'),
        periodStart: civil('2028-04-01'),
        periodEnd: civil('2028-05-01'),
        state: 'APPROVED',
        totalCentavos: 5_000,
      },
    });
    await evaluationWithGabriela(world, new Date('2028-04-12T13:00:00.000Z'));
    const may = await evaluationWithGabriela(
      world,
      new Date('2028-05-10T13:00:00.000Z'),
    );
    const oldDraft = await world.prisma.payStatement.create({
      data: {
        staffMemberId: gabrielaId,
        month: civil('2028-05-01'),
        periodStart: civil('2028-05-01'),
        periodEnd: civil('2028-06-01'),
        totalCentavos: 5_000,
      },
      select: { id: true },
    });

    const now = new Date('2028-05-20T15:00:00.000Z');
    await statements(now).draftMonth(civil('2028-04-01'));
    await statements(now).draftMonth(civil('2028-05-01'));

    const inAprilAndMay = (await liveOf()).filter(
      (row) => row.periodStart >= civil('2028-04-01'),
    );
    expect(
      inAprilAndMay.map((row) => [
        row.evaluationId,
        row.state,
        row.periodStart,
      ]),
    ).toEqual([
      [null, 'APPROVED', civil('2028-04-01')],
      [may.id, 'DRAFT', civil('2028-05-10')],
    ]);
    const withdrawn = await world.prisma.payStatement.findUniqueOrThrow({
      where: { id: oldDraft.id },
      select: { deletedAt: true },
    });
    expect(withdrawn.deletedAt).not.toBeNull();
  });

  // Independent review (AFT-027): two drafts at once of one new Evaluation
  // leave one statement and fail neither, so the hourly job goes on.
  it('drafts a new Evaluation once when two drafts race', async () => {
    await evaluationWithGabriela(
      world,
      new Date('2028-06-14T13:00:00.000Z'),
      'Rocío Vaca',
    );
    const may = civil('2028-06-01');
    const now = new Date('2028-06-15T13:00:00.000Z');

    const facts = await salariedMonthFacts(
      world.prisma,
      may,
      civil('2028-07-01'),
      now,
    );
    const draft = () =>
      draftEvaluationStatements(world.prisma, {
        window: { from: may, until: civil('2028-07-01') },
        nutritionists: facts.nutritionists.filter(
          (row) => row.staffMemberId === gabrielaId,
        ),
        now,
      });

    await expect(Promise.all([draft(), draft()])).resolves.toHaveLength(2);

    const mine = (await liveOf()).filter(
      (row) => row.periodStart.getTime() === civil('2028-06-14').getTime(),
    );
    expect(mine).toHaveLength(1);
  });
});
