import { randomUUID } from 'node:crypto';
import { createPrismaPayStatements } from '../../src/back-office/payroll/prisma-pay-statements';
import { trainerMonthFacts } from '../../src/back-office/payroll/trainer-pay-facts';
import {
  startStoreReviewWorld,
  type StoreReviewWorld,
} from './store-review-test-support';

const september = new Date(Date.UTC(2026, 8, 1));
const october = new Date(Date.UTC(2026, 9, 1));
const hour = 60 * 60 * 1_000;

// Production, 2026-12-17: the REL-016 reviewer Trainer (her Account carries
// the store-review mark) was made before the wall and taught classes in a
// real Branch. The hourly trainer_pay_draft job read her draft through raw
// SQL, then could not find it behind the wall (P2025), and every Staff
// Member after her in the loop went undrafted.
describe('rows made before the store-review wall (AFT-039)', () => {
  let world: StoreReviewWorld;

  beforeAll(async () => {
    world = await startStoreReviewWorld();
    const { raw, real, review } = world;
    await raw.payRateRule.create({
      data: {
        classCentavos: 6_500,
        includedStudents: 4,
        extraStudentCentavos: 800,
        minimumNotMetCentavos: 2_500,
        commissionPercent: 10,
        effectiveFrom: new Date('2001-01-01'),
      },
    });
    const { classTypeId } = await raw.session.findUniqueOrThrow({
      where: { id: real.sessionId },
      select: { classTypeId: true },
    });
    // One ended class each in the real Branch: the reviewer's first.
    const teaches = async (trainerId: string, startsAt: Date) =>
      raw.session.create({
        data: {
          branchId: real.branchId,
          classTypeId,
          trainerStaffMemberId: trainerId,
          startsAt,
          endsAt: new Date(startsAt.getTime() + hour),
          capacity: 8,
          bookingsAtWindowClose: 1,
          minimumBookingsCheckCompletedAt: startsAt,
        },
      });
    await teaches(review.trainerId, new Date('2026-09-02T12:00:00.000Z'));
    await teaches(real.trainerId, new Date('2026-09-03T12:00:00.000Z'));
    // Her September draft, written before the release.
    await raw.payStatement.create({
      data: {
        id: randomUUID(),
        staffMemberId: review.trainerId,
        month: september,
        periodStart: september,
        periodEnd: october,
        totalCentavos: 6_500,
      },
    });
  });

  afterAll(async () => {
    await world?.stop();
  });

  const draftSeptember = () =>
    createPrismaPayStatements(world.prisma, {
      now: () => new Date('2026-10-01T15:00:00.000Z'),
      factsOfMonth: (from, until, staffMemberId) =>
        trainerMonthFacts(world.prisma, from, until, staffMemberId),
    }).draftMonth(september);

  const liveStatements = (staffMemberId: string) =>
    world.raw.payStatement.findMany({
      where: { staffMemberId, deletedAt: null },
      select: { id: true, totalCentavos: true, updatedAt: true },
    });

  it('drafts the real Trainers and leaves a reviewer’s draft alone, every hour', async () => {
    const before = await liveStatements(world.review.trainerId);

    // The worker's own scope: the real studio.
    await expect(world.as('real', draftSeptember)).resolves.toEqual({
      drafted: 1,
    });
    await expect(world.as('real', draftSeptember)).resolves.toEqual({
      drafted: 1,
    });

    await expect(liveStatements(world.real.trainerId)).resolves.toHaveLength(1);
    await expect(liveStatements(world.review.trainerId)).resolves.toEqual(
      before,
    );
  });
});
