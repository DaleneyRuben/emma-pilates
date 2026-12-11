import { PrismaClient } from '../../src/generated/prisma/client';
import { createPrismaAdapter } from '../../src/database/prisma-adapter';
import { recomputeStudioFacts } from '../../src/studio/prisma-studio-facts';
import {
  DatabaseTestContext,
  startDatabaseTestContext,
} from './database-test-context';
import {
  insertBooking,
  insertClient,
  insertSession,
  insertSoldSubscription,
  seedStudioWorld,
} from './studio-facts-test-support';

const month = new Date('2026-10-01T00:00:00.000Z');

// NEW-C: a Client moved in after the Cancellation Window closed (an in-window
// «Cambiar de clase», or a staff booking) is not in the snapshot, yet she
// attended. session_facts_counts_check (23514) must not block the month.
describe('studio facts with arrivals after the window closed', () => {
  let context: DatabaseTestContext;
  let prisma: PrismaClient;
  let world: Awaited<ReturnType<typeof seedStudioWorld>>;

  beforeAll(async () => {
    context = await startDatabaseTestContext();
    world = await seedStudioWorld(context);
    prisma = new PrismaClient({
      adapter: createPrismaAdapter(context.databaseUrl),
    });
    await prisma.$connect();
  });

  afterAll(async () => {
    await prisma?.$disconnect();
    await context?.stop();
  });

  it('counts attended and no-shows past a zero snapshot as booked', async () => {
    const sessionId = await insertSession(context, world, {
      startsAt: '2026-10-12T18:00:00.000Z',
      bookingsAtWindowClose: 0,
    });
    const outcomes = ['attended', 'attended', 'no_show'] as const;
    for (const outcome of outcomes) {
      const clientId = await insertClient(context);
      const subscriptionId = await insertSoldSubscription(context, world, {
        clientId,
        startsOn: '2026-10-01',
        endsOn: '2026-10-30',
        method: 'cash',
        paymentState: 'confirmed',
      });
      await insertBooking(context, world, {
        sessionId,
        clientId,
        subscriptionId,
      });
      await context.pool.query(
        `INSERT INTO booking.attendance_records
           (booking_id, outcome, recorded_by_account_id, recorded_at, updated_at)
         SELECT id, $3::booking."AttendanceOutcome", $4, CURRENT_TIMESTAMP,
                CURRENT_TIMESTAMP
         FROM booking.bookings WHERE session_id = $1 AND client_id = $2`,
        [sessionId, clientId, outcome, world.accountId],
      );
    }

    await recomputeStudioFacts(prisma, {
      month,
      now: () => new Date('2026-10-23T15:00:00.000Z'),
    });

    const facts = await context.pool.query<{
      bookings_at_window_close: number;
      attended: number;
      no_shows: number;
    }>(
      `SELECT bookings_at_window_close, attended, no_shows
       FROM studio.session_facts
       WHERE deleted_at IS NULL AND session_id = $1`,
      [sessionId],
    );
    expect(facts.rows).toEqual([
      { bookings_at_window_close: 3, attended: 2, no_shows: 1 },
    ]);
  });

  it('keeps a snapshot larger than the marked Bookings', async () => {
    const sessionId = await insertSession(context, world, {
      startsAt: '2026-10-13T18:00:00.000Z',
      bookingsAtWindowClose: 4,
    });

    await recomputeStudioFacts(prisma, {
      month,
      now: () => new Date('2026-10-23T15:00:00.000Z'),
    });

    const facts = await context.pool.query<{
      bookings_at_window_close: number;
    }>(
      `SELECT bookings_at_window_close FROM studio.session_facts
       WHERE deleted_at IS NULL AND session_id = $1`,
      [sessionId],
    );
    expect(facts.rows).toEqual([{ bookings_at_window_close: 4 }]);
  });
});
