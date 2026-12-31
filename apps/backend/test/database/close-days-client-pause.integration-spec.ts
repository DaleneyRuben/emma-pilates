import { createCatalogRepository } from '../../src/booking/catalog/prisma-catalog-repository';
import {
  loadClientSubscription,
  toSubscriptionSummary,
} from '../../src/booking/client/client-subscription';
import { clientSubscriptionFreezeReads } from '../../src/booking/client/client-subscription-freeze-reads';
import { createFreezeReads } from '../../src/booking/payments/prisma-freeze-reads';
import { boliviaDate } from '../../src/time/bolivia-time';
import {
  startCloseDaysWorld,
  type CloseDaysWorld,
} from './close-days-test-support';
import { today } from './health-pause-test-support';

type Client = Awaited<ReturnType<CloseDaysWorld['newClient']>>;

// Booking ADR-0024: a pause over days the studio already gave back adds only
// the others. What the Client reads before and while she waits is what the
// team reviews and what the approval does.
describe("the Client's own dates of a pause over closed days", () => {
  let world: CloseDaysWorld;

  beforeAll(async () => {
    world = await startCloseDaysWorld();
  });
  afterEach(() => world.forgetClosures());
  afterAll(async () => {
    await world?.stop();
  });

  const myPlan = (client: Client) => {
    const repository = createCatalogRepository(world.prisma);
    return loadClientSubscription({
      principal: client,
      today: boliviaDate(today),
      findActiveSubscription: async (id, on) =>
        toSubscriptionSummary(await repository.findActiveSubscription(id, on)),
      findLatestSubscription: async (id) =>
        toSubscriptionSummary(await repository.findLatestSubscription(id)),
      findFutureSubscription: async (id, on) =>
        toSubscriptionSummary(await repository.findFutureSubscription(id, on)),
      ...clientSubscriptionFreezeReads(world.prisma, () => today),
    });
  };

  const askTenDays = async (name: string, close: boolean) => {
    const client = await world.newClient(name);
    const plan = await world.sell(client.clientId, '2026-09-10', '2026-12-08');
    if (close) await world.close('2026-10-05', '2026-10-07');
    const before = await myPlan(client);
    const { id } = await world.freeze(
      plan,
      'REQUESTED',
      '2026-10-02',
      '2026-10-11',
    );
    const waiting = await myPlan(client);
    const review = await createFreezeReads(
      world.prisma,
      () => today,
    ).readFreezeReview({ freezeId: id }, world.administrator);
    await world
      .commands(today)
      .decideFreeze(
        { freezeId: id, decision: 'approved' },
        world.administrator,
      );
    return {
      before,
      waiting,
      review,
      approved: await myPlan(client),
      terms: await world.termsOf(client.clientId),
    };
  };

  it('tells her the end the team sees, and the closed days to work it out', async () => {
    const { approved, before, review, terms, waiting } = await askTenDays(
      'Valeria Cierre',
      true,
    );
    expect(before.canRequestFreeze).toBe(true);
    expect(before.closedDays).toEqual([
      '2026-10-05',
      '2026-10-06',
      '2026-10-07',
    ]);
    expect(waiting.freeze?.planEndsOnAfter).toBe('2026-12-18');
    expect(review.planEndsOnAfter).toBe('2026-12-18');
    expect(terms).toEqual(['2026-09-10 → 2026-12-18']);
    // Decided: the plan's own end already has it.
    expect(approved.freeze?.planEndsOnAfter).toBeUndefined();
    expect(approved.closedDays).toBeUndefined();
  });

  it('adds every day when the studio closed none', async () => {
    const { before, terms, waiting } = await askTenDays(
      'Valeria Abierta',
      false,
    );
    expect(before.closedDays).toBeUndefined();
    expect(waiting.freeze?.planEndsOnAfter).toBe('2026-12-18');
    expect(terms).toEqual(['2026-09-10 → 2026-12-18']);
  });
});
