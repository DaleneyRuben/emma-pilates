import { randomUUID } from 'node:crypto';
import { createPrismaPaymentCommands } from '../../src/booking/payments/prisma-payment-commands';
import { bookingClock } from './booking-command-test-support';
import { codeOf } from './payment-lifecycle-test-support';
import {
  type StoreReviewWorld,
  startStoreReviewWorld,
  type StudioSide,
} from './store-review-test-support';

// A founder number is unique across the store-review wall, while each side
// sees only its own places.
describe('founder numbers across the store-review wall', () => {
  let world: StoreReviewWorld;

  beforeAll(async () => {
    world = await startStoreReviewWorld();
    await world.raw.subscription.updateMany({
      data: { state: 'EXPIRED', expiredAt: bookingClock },
    });
  });

  afterAll(async () => {
    await world?.stop();
  });

  const buy = async (scope: 'review' | 'real', side: StudioSide) => {
    const { planId } = await world.raw.subscription.findUniqueOrThrow({
      where: { id: side.subscriptionId },
      select: { planId: true },
    });
    return codeOf(
      world.as(scope, () =>
        createPrismaPaymentCommands(world.prisma, {
          now: () => bookingClock,
        }).createPurchaseIntent(
          { planId },
          world.clientPrincipal(side),
          randomUUID(),
        ),
      ),
    );
  };

  it('sells to a real Client after a store reviewer took a number', async () => {
    await expect(buy('review', world.review)).resolves.toBe('resolved');
    await expect(buy('real', world.real)).resolves.toBe('resolved');

    const places = await world.raw.founderMembership.findMany({
      orderBy: { number: 'asc' },
      select: { number: true, clientId: true },
    });
    expect(places).toEqual([
      { number: 1, clientId: world.review.clientId },
      { number: 2, clientId: world.real.clientId },
    ]);
  });
});
