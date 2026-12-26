import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { BookingState, PrismaClient } from '../../src/generated/prisma/client';
import { prismaTransactionOptions } from '../../src/database/prisma-transaction-options';
import { commandProblem } from '../../src/booking/booking-command-problems';
import { PrismaBookingCommands } from '../../src/booking/commands/prisma-booking-commands';
import {
  bookingClock as clock,
  createClientWithSubscription,
  createFixture,
} from './booking-command-test-support';
import {
  DatabaseTestContext,
  startDatabaseTestContext,
} from './database-test-context';

// OBS20: two bookings racing into one Session never surface as a 500.
describe('concurrent Bookings into one Session', () => {
  let context: DatabaseTestContext;
  let prisma: PrismaClient;

  beforeAll(async () => {
    context = await startDatabaseTestContext();
    // As in production: Prisma's own 5 s end every racer on a busy machine.
    prisma = new PrismaClient({
      adapter: new PrismaPg(context.pool),
      transactionOptions: prismaTransactionOptions,
    });
  });

  afterAll(async () => {
    await prisma?.$disconnect();
    await context?.stop();
  });

  const bookConcurrently = async (capacity: number, clients: number) => {
    const fixture = await createFixture(prisma, { capacity, now: clock });
    const commands = new PrismaBookingCommands(prisma, () => fixture.now);
    const others = await Promise.all(
      Array.from({ length: clients - 1 }, () =>
        createClientWithSubscription(prisma),
      ),
    );
    const bookers = [
      { accountId: fixture.accountId, clientId: fixture.clientId },
      ...others,
    ];

    const results = await Promise.allSettled(
      bookers.map((booker) =>
        commands.createIdempotent(
          { sessionId: fixture.sessionId },
          {
            accountId: booker.accountId,
            authenticationSessionId: randomUUID(),
            identity: { kind: 'client', clientId: booker.clientId },
          },
          randomUUID(),
        ),
      ),
    );

    return { fixture, results };
  };

  const statusOf = (result: PromiseSettledResult<{ id: string }>) => {
    if (result.status === 'fulfilled') return 201;
    const problem =
      result.reason instanceof Error ? commandProblem(result.reason) : null;
    return problem === null ? 500 : problem.getStatus();
  };

  it('books every racing Client while the Session has places', async () => {
    const { fixture, results } = await bookConcurrently(8, 6);

    expect(results.map(statusOf)).toEqual([201, 201, 201, 201, 201, 201]);
    await expect(
      prisma.booking.count({
        where: { sessionId: fixture.sessionId, state: BookingState.BOOKED },
      }),
    ).resolves.toBe(6);
  });

  it('answers 409 to the Clients that lose the last place, never 500', async () => {
    const { fixture, results } = await bookConcurrently(1, 6);
    const statuses = results.map(statusOf);

    expect(statuses.filter((status) => status === 201)).toHaveLength(1);
    expect(statuses.filter((status) => status === 409)).toHaveLength(5);
    await expect(
      prisma.booking.count({
        where: { sessionId: fixture.sessionId, state: BookingState.BOOKED },
      }),
    ).resolves.toBe(1);
  });
});
