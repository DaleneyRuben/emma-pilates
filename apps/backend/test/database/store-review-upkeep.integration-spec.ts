import { keepStoreReviewStudio } from '../../src/booking/store-review/review-upkeep';
import { storeReviewAccounts } from '../../src/script-runner/scripts/store-review-accounts';
import {
  now,
  type PaymentWorld,
  startPaymentWorld,
} from './payment-lifecycle-test-support';
import {
  reviewEmails,
  bookableReviewSessions,
  reviewSessionsAhead,
} from './store-review-seed-test-support';

const day = 24 * 60 * 60 * 1_000;

describe('the store-review daily upkeep (AFT-039)', () => {
  let world: PaymentWorld;
  const upkeep = (at: Date) =>
    keepStoreReviewStudio(world.prisma, { now: () => at });

  beforeAll(async () => {
    world = await startPaymentWorld();
  });

  afterAll(async () => {
    await world?.stop();
  });

  it('does nothing before the seed made the review Branch', async () => {
    await expect(upkeep(now)).resolves.toMatchObject({ reviewBranch: false });
    expect(
      await world.prisma.session.count({
        where: { branch: { storeReview: true } },
      }),
    ).toBe(0);
  });

  it('keeps the next 14 days full as the days pass', async () => {
    await storeReviewAccounts.run({
      prisma: world.prisma,
      params: {},
      dryRun: false,
      now: () => now,
      log: () => undefined,
    });
    const branch = await world.prisma.branch.findFirstOrThrow({
      where: { storeReview: true },
      select: { id: true },
    });
    const later = new Date(now.getTime() + 20 * day);

    await expect(upkeep(later)).resolves.toMatchObject({ reviewBranch: true });

    const sessions = await reviewSessionsAhead(
      world.prisma,
      branch.id,
      later,
      14,
    );
    expect(sessions.length).toBeGreaterThanOrEqual(30);
    expect(sessions[sessions.length - 1].startsAt.getTime()).toBeGreaterThan(
      later.getTime() + 12 * day,
    );
    const bookable = await bookableReviewSessions(
      world.prisma,
      branch.id,
      later,
    );
    expect(bookable.length).toBeGreaterThanOrEqual(15);
    for (const session of bookable) {
      expect(session.booked).toBeGreaterThanOrEqual(2);
      expect(session.capacity - session.booked).toBeGreaterThanOrEqual(3);
    }
    expect(
      await world.prisma.evaluationSlot.count({
        where: {
          branchId: branch.id,
          state: 'PUBLISHED',
          startsAt: { gt: new Date(later.getTime() + 12 * day) },
        },
      }),
    ).toBeGreaterThan(0);
  });

  it('runs twice without booking anyone twice', async () => {
    const later = new Date(now.getTime() + 20 * day);
    const bookings = await world.prisma.booking.count();

    await upkeep(later);

    expect(await world.prisma.booking.count()).toBe(bookings);
  });

  it('gives the reviewer classes again when they run out or the Plan ends', async () => {
    const account = await world.prisma.account.findFirstOrThrow({
      where: { email: reviewEmails.client, deletedAt: null },
      select: { clientId: true },
    });
    const subscription = await world.prisma.subscription.findFirstOrThrow({
      where: { clientId: account.clientId! },
      select: { id: true },
    });
    await world.prisma.subscription.update({
      where: { id: subscription.id },
      data: { remainingClassAllowance: 0 },
    });
    const later = new Date(now.getTime() + 21 * day);

    await upkeep(later);

    const usable = await world.prisma.subscription.findMany({
      where: { clientId: account.clientId!, state: 'ACTIVE' },
      select: {
        remainingClassAllowance: true,
        allowanceAdjustments: { select: { classes: true } },
      },
    });
    const classes = usable.reduce(
      (total, row) =>
        total +
        row.remainingClassAllowance +
        row.allowanceAdjustments.reduce((sum, a) => sum + a.classes, 0),
      0,
    );
    expect(classes).toBeGreaterThanOrEqual(8);
  });
});
