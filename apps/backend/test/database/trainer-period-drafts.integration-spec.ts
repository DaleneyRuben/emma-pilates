import { coordinatorMonthFacts } from '../../src/back-office/payroll/coordinator-pay-facts';
import { createPrismaPayStatements } from '../../src/back-office/payroll/prisma-pay-statements';
import { trainerMonthFacts } from '../../src/back-office/payroll/trainer-pay-facts';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import { civil } from './payroll-finance-test-support';
import {
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';
import { taughtClassOn } from './taught-class-support';

const emmaId = deterministicId('staff-member:emma');
const danielaId = deterministicId('staff-member:daniela');
const andreaId = deterministicId('staff-member:andrea');

// AFT-027 (follow-ups 339 and 339a): the hourly worker drafts each Trainer's
// own periods; the days a change leaves are one short statement, and a day
// already paid apart is never drafted again.
describe('trainer statements per pay period', () => {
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
      factsOfMonth: (from, until, staffMemberId) =>
        trainerMonthFacts(world.prisma, from, until, staffMemberId),
      coordinatorFactsOfMonth: (from, until) =>
        coordinatorMonthFacts(world.prisma, from, until),
    });

  const liveOf = async (staffMemberId: string) =>
    (
      await world.prisma.payStatement.findMany({
        where: { staffMemberId, deletedAt: null },
        orderBy: { periodStart: 'asc' },
        select: {
          periodStart: true,
          periodEnd: true,
          state: true,
          totalCentavos: true,
        },
      })
    ).map(
      (row) =>
        `${row.periodStart.toISOString().slice(0, 10)}..${row.periodEnd.toISOString().slice(0, 10)} ${row.state} ${row.totalCentavos}`,
    );

  const startPeriod = (
    staffMemberId: string,
    period: 'WEEKLY' | 'DAILY' | 'SEMIMONTHLY',
    effectiveFrom: string,
    createdAt: Date,
  ) =>
    world.prisma.staffPayPeriod.create({
      data: {
        staffMemberId,
        period,
        effectiveFrom: civil(effectiveFrom),
        createdAt,
      },
    });

  it('drafts a weekly Trainer week by week', async () => {
    // Weekly from Monday 3 January 2028, chosen in December.
    await startPeriod(
      danielaId,
      'WEEKLY',
      '2028-01-03',
      new Date('2027-12-10T15:00:00.000Z'),
    );
    await taughtClassOn(world, danielaId, '2028-01-05');
    await taughtClassOn(world, danielaId, '2028-01-11');

    await statements(new Date('2028-01-20T15:00:00.000Z')).draftMonth(
      civil('2028-01-01'),
    );

    expect(await liveOf(danielaId)).toEqual([
      '2028-01-03..2028-01-10 DRAFT 6500',
      '2028-01-10..2028-01-17 DRAFT 6500',
    ]);
  });

  it('pays the days a change leaves as one short period and withdraws the old month', async () => {
    await taughtClassOn(world, emmaId, '2028-03-02');
    await taughtClassOn(world, emmaId, '2028-03-08');
    const midMarch = new Date('2028-03-15T15:00:00.000Z');
    await statements(midMarch).draftMonth(civil('2028-03-01'));
    expect(await liveOf(emmaId)).toEqual([
      '2028-03-01..2028-04-01 DRAFT 13000',
    ]);

    // Chosen on 20 February: weekly from Monday 6 March.
    await startPeriod(
      emmaId,
      'WEEKLY',
      '2028-03-06',
      new Date('2028-02-20T15:00:00.000Z'),
    );
    await statements(midMarch).draftMonth(civil('2028-03-01'));

    expect(await liveOf(emmaId)).toEqual([
      '2028-03-01..2028-03-06 DRAFT 6500',
      '2028-03-06..2028-03-13 DRAFT 6500',
    ]);
  });

  it('never drafts again a day already paid, and drafts the days around it', async () => {
    await taughtClassOn(world, andreaId, '2028-05-03');
    await taughtClassOn(world, andreaId, '2028-05-10');
    await taughtClassOn(world, andreaId, '2028-05-20');
    await world.prisma.payStatement.create({
      data: {
        staffMemberId: andreaId,
        month: civil('2028-05-01'),
        periodStart: civil('2028-05-10'),
        periodEnd: civil('2028-05-11'),
        state: 'APPROVED',
        totalCentavos: 6_500,
      },
    });

    await statements(new Date('2028-06-02T15:00:00.000Z')).draftMonth(
      civil('2028-05-01'),
    );

    expect(await liveOf(andreaId)).toEqual([
      '2028-05-01..2028-05-10 DRAFT 6500',
      '2028-05-10..2028-05-11 APPROVED 6500',
      '2028-05-11..2028-06-01 DRAFT 6500',
    ]);
  });
});
