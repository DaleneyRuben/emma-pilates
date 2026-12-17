import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import { civil } from './payroll-finance-test-support';
import {
  fixtureNow,
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';
import {
  evaluationWithGabriela,
  gabrielaId,
} from './nutritionist-evaluation-support';

const failureOf = (work: Promise<unknown>): Promise<string> =>
  work.then(
    () => 'resolved',
    (error: unknown) => String(error),
  );

// AFT-027 (owner, 2026-12-17, «Aprobado»): each Trainer's pay period with
// its history, and one Pay Statement per Evaluation for the Nutritionist.
describe('staff pay periods schema', () => {
  let world: EvaluationTestWorld;
  const danielaId = deterministicId('staff-member:daniela');

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
  });

  afterAll(async () => {
    await world?.stop();
  });

  const periodRow = (effectiveFrom: string, period: 'WEEKLY' | 'DAILY') =>
    world.prisma.staffPayPeriod.create({
      data: {
        staffMemberId: danielaId,
        period,
        effectiveFrom: civil(effectiveFrom),
      },
      select: { id: true },
    });

  it('starts every Trainer monthly from the month she was created', async () => {
    const trainers = await world.prisma.staffMember.findMany({
      where: { role: 'TRAINER', deletedAt: null },
      select: { id: true },
    });
    const periods = await world.prisma.staffPayPeriod.findMany({
      where: { deletedAt: null },
      select: { staffMemberId: true, period: true, effectiveFrom: true },
    });
    expect(periods.map((row) => row.staffMemberId).sort()).toEqual(
      trainers.map((row) => row.id).sort(),
    );
    for (const row of periods) {
      expect(row.period).toBe('MONTHLY');
      expect(row.effectiveFrom.getUTCDate()).toBe(1);
    }
  });

  it('keeps one live period per Trainer and start day', async () => {
    const first = await periodRow('2028-01-03', 'WEEKLY');
    expect(await failureOf(periodRow('2028-01-03', 'DAILY'))).toMatch(
      /staff_pay_periods_member_from_key|Unique constraint/,
    );
    await world.prisma.staffPayPeriod.update({
      where: { id: first.id },
      data: { deletedAt: fixtureNow },
    });
    await expect(periodRow('2028-01-03', 'DAILY')).resolves.toBeDefined();
  });

  describe('a statement per Evaluation', () => {
    const statement = (input: {
      from: string;
      until: string;
      evaluationId?: string;
      staffMemberId?: string;
    }) =>
      world.prisma.payStatement.create({
        data: {
          staffMemberId: input.staffMemberId ?? gabrielaId,
          month: civil(`${input.from.slice(0, 7)}-01`),
          periodStart: civil(input.from),
          periodEnd: civil(input.until),
          evaluationId: input.evaluationId ?? null,
          totalCentavos: 5_000,
        },
        select: { id: true },
      });

    it('pays two Evaluations of one day apart, each once', async () => {
      const morning = await evaluationWithGabriela(
        world,
        new Date('2028-02-16T13:00:00.000Z'),
      );
      const afternoon = await evaluationWithGabriela(
        world,
        new Date('2028-02-16T19:00:00.000Z'),
        'Mariana Peña',
      );
      await statement({
        from: '2028-02-16',
        until: '2028-02-17',
        evaluationId: morning.id,
      });
      await expect(
        statement({
          from: '2028-02-16',
          until: '2028-02-17',
          evaluationId: afternoon.id,
        }),
      ).resolves.toBeDefined();
      expect(
        await failureOf(
          statement({
            from: '2028-02-16',
            until: '2028-02-17',
            evaluationId: morning.id,
          }),
        ),
      ).toMatch(/pay_statements_evaluation_live_key|Unique constraint/);
    });

    it('covers exactly the one day of its Evaluation', async () => {
      const evaluation = await evaluationWithGabriela(
        world,
        new Date('2028-03-02T13:00:00.000Z'),
      );
      expect(
        await failureOf(
          statement({
            from: '2028-03-02',
            until: '2028-03-04',
            evaluationId: evaluation.id,
          }),
        ),
      ).toMatch(/pay_statements_evaluation_one_day/);
    });

    it('never sits inside a period statement of the same person', async () => {
      const month = await statement({
        from: '2028-04-01',
        until: '2028-05-01',
      });
      const inside = await evaluationWithGabriela(
        world,
        new Date('2028-04-10T13:00:00.000Z'),
      );
      expect(
        await failureOf(
          statement({
            from: '2028-04-10',
            until: '2028-04-11',
            evaluationId: inside.id,
          }),
        ),
      ).toMatch(/pay_statements_evaluation_outside_periods/);

      // A removed month no longer blocks it.
      await world.prisma.payStatement.update({
        where: { id: month.id },
        data: { deletedAt: fixtureNow },
      });
      await expect(
        statement({
          from: '2028-04-10',
          until: '2028-04-11',
          evaluationId: inside.id,
        }),
      ).resolves.toBeDefined();

      // Nor can a period be drawn over it afterwards.
      expect(
        await failureOf(statement({ from: '2028-04-01', until: '2028-05-01' })),
      ).toMatch(/pay_statements_evaluation_outside_periods/);
    });

    it('still refuses two overlapping period statements', async () => {
      await statement({
        from: '2028-06-01',
        until: '2028-07-01',
        staffMemberId: danielaId,
      });
      expect(
        await failureOf(
          statement({
            from: '2028-06-10',
            until: '2028-06-11',
            staffMemberId: danielaId,
          }),
        ),
      ).toMatch(/pay_statements_staff_member_period_no_overlap/);
    });
  });
});
