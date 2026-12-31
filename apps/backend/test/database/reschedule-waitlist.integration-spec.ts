import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaBookingCommands } from '../../src/booking/commands/prisma-booking-commands';
import { BookingState, PrismaClient } from '../../src/generated/prisma/client';
import {
  bookingClock as now,
  createClientWithSubscription,
  createFixture,
} from './booking-command-test-support';
import {
  DatabaseTestContext,
  startDatabaseTestContext,
} from './database-test-context';

type Booker = { accountId: string; clientId: string };

const hours = (count: number) =>
  new Date(now.getTime() + count * 60 * 60 * 1_000);

const as = ({ accountId, clientId }: Booker) => ({
  accountId,
  authenticationSessionId: randomUUID(),
  identity: { kind: 'client' as const, clientId },
});

// Booking ADR-0016: a freed place goes to the Waitlist until the Session
// starts, also when the Client leaves it by moving to another Session.
describe('Reschedule and the Waitlist of the Session she leaves', () => {
  let context: DatabaseTestContext;
  let prisma: PrismaClient;
  let commands: PrismaBookingCommands;
  // A move opens when the Cancellation Window does, 2 h 30 before the start,
  // and joining a Waitlist closes then: these run three hours later.
  let moves: PrismaBookingCommands;

  beforeAll(async () => {
    context = await startDatabaseTestContext();
    prisma = new PrismaClient({ adapter: new PrismaPg(context.pool) });
    commands = new PrismaBookingCommands(prisma, () => now);
    moves = new PrismaBookingCommands(prisma, () => hours(3));
  });

  afterAll(async () => {
    await prisma?.$disconnect();
    await context?.stop();
  });

  const book = (sessionId: string, booker: Booker) =>
    commands.create({ sessionId }, as(booker));

  const bookedClients = async (sessionId: string) =>
    (
      await prisma.booking.findMany({
        where: { sessionId, state: BookingState.BOOKED },
        select: { clientId: true },
      })
    )
      .map(({ clientId }) => clientId)
      .sort();

  const classesLeft = async (subscriptionId: string) =>
    (
      await prisma.subscription.findUniqueOrThrow({
        where: { id: subscriptionId },
        select: { remainingClassAllowance: true },
      })
    ).remainingClassAllowance;

  const noticesOf = async ({ accountId }: Booker) =>
    (
      await prisma.notification.findMany({
        where: { accountId },
        select: { type: true },
      })
    ).map(({ type }) => type);

  it('gives the freed place to the first Client waiting, told once', async () => {
    const mover = await createFixture(prisma, {
      now,
      capacity: 1,
      startsAt: hours(4),
    });
    const target = await createFixture(prisma, { now, startsAt: hours(5) });
    const first = await createClientWithSubscription(prisma);
    const second = await createClientWithSubscription(prisma);
    const booking = await book(mover.sessionId, mover);
    const entry = await commands.joinWaitlist(
      { sessionId: mover.sessionId },
      as(first),
    );
    await commands.joinWaitlist({ sessionId: mover.sessionId }, as(second));

    await moves.reschedule(
      { bookingId: booking.id, targetSessionId: target.sessionId },
      as(mover),
    );

    await expect(bookedClients(mover.sessionId)).resolves.toEqual([
      first.clientId,
    ]);
    await expect(bookedClients(target.sessionId)).resolves.toEqual([
      mover.clientId,
    ]);
    await expect(
      prisma.waitlistEntry.findUniqueOrThrow({
        where: { id: entry.id },
        select: { closureReason: true },
      }),
    ).resolves.toEqual({ closureReason: 'PROMOTED' });
    await expect(classesLeft(first.subscriptionId)).resolves.toBe(1);
    await expect(classesLeft(second.subscriptionId)).resolves.toBe(2);
    await expect(classesLeft(mover.subscriptionId)).resolves.toBe(1);
    await expect(noticesOf(first)).resolves.toEqual(['waitlist_promoted']);
    await expect(noticesOf(second)).resolves.toEqual([]);
    await expect(noticesOf(mover)).resolves.toEqual([]);
  });

  // She waited for this Session before she moved into it, which leaves her
  // entry open.
  it('never books her again into the Session she just left', async () => {
    const mover = await createFixture(prisma, { now, startsAt: hours(4) });
    const target = await createFixture(prisma, { now, startsAt: hours(5) });
    const booking = await book(mover.sessionId, mover);
    const entry = await prisma.waitlistEntry.create({
      data: {
        sessionId: mover.sessionId,
        clientId: mover.clientId,
        joinedByAccountId: mover.accountId,
      },
    });

    await moves.reschedule(
      { bookingId: booking.id, targetSessionId: target.sessionId },
      as(mover),
    );

    await expect(bookedClients(mover.sessionId)).resolves.toEqual([]);
    await expect(classesLeft(mover.subscriptionId)).resolves.toBe(1);
    await expect(
      prisma.waitlistEntry.findUniqueOrThrow({
        where: { id: entry.id },
        select: { closureReason: true },
      }),
    ).resolves.toEqual({ closureReason: 'LEFT' });
  });

  // Cancelled in time, the class returns: her old entry must not spend it.
  it('never books her again into the Session she moved to and cancelled', async () => {
    const mover = await createFixture(prisma, { now, startsAt: hours(4) });
    const target = await createFixture(prisma, { now, startsAt: hours(9) });
    // Her last class: with one left, the freed place would have been hers.
    await prisma.subscription.update({
      where: { id: mover.subscriptionId },
      data: { remainingClassAllowance: 1 },
    });
    const booking = await book(mover.sessionId, mover);
    await prisma.waitlistEntry.create({
      data: {
        sessionId: target.sessionId,
        clientId: mover.clientId,
        joinedByAccountId: mover.accountId,
      },
    });

    const moved = await moves.reschedule(
      { bookingId: booking.id, targetSessionId: target.sessionId },
      as(mover),
    );
    await moves.cancel({ bookingId: moved.id }, as(mover));

    await expect(bookedClients(target.sessionId)).resolves.toEqual([]);
    await expect(classesLeft(mover.subscriptionId)).resolves.toBe(1);
  });

  it('leaves the Waitlist alone when the move is refused', async () => {
    const mover = await createFixture(prisma, {
      now,
      capacity: 1,
      startsAt: hours(4),
    });
    const target = await createFixture(prisma, {
      now,
      capacity: 1,
      startsAt: hours(5),
    });
    const waiting = await createClientWithSubscription(prisma);
    const booking = await book(mover.sessionId, mover);
    await book(target.sessionId, target);
    await commands.joinWaitlist({ sessionId: mover.sessionId }, as(waiting));

    await expect(
      moves.reschedule(
        { bookingId: booking.id, targetSessionId: target.sessionId },
        as(mover),
      ),
    ).rejects.toThrow('Session is full');

    await expect(bookedClients(mover.sessionId)).resolves.toEqual([
      mover.clientId,
    ]);
    await expect(classesLeft(waiting.subscriptionId)).resolves.toBe(2);
  });

  // Each move promotes both Waitlists, in opposite orders. Places were added
  // behind the commands' back, so both lists still wait when the moves start.
  it('lets two Clients swap Sessions at once without a deadlock or an oversold Session', async () => {
    const deadlocks = async () => {
      // The counter reaches the view shortly after each session goes idle.
      await new Promise((resolve) => setTimeout(resolve, 1_500));
      const { rows } = await context.pool.query<{ deadlocks: string }>(
        'SELECT deadlocks FROM pg_stat_database WHERE datname = current_database()',
      );
      return Number(rows[0].deadlocks);
    };
    const before = await deadlocks();

    for (let round = 0; round < 8; round += 1) {
      const ana = await createFixture(prisma, {
        now,
        capacity: 1,
        startsAt: hours(4),
      });
      const eva = await createFixture(prisma, {
        now,
        capacity: 1,
        startsAt: hours(5),
      });
      const waitingForAna = await createClientWithSubscription(prisma);
      const waitingForEva = await createClientWithSubscription(prisma);
      const anas = await book(ana.sessionId, ana);
      const evas = await book(eva.sessionId, eva);
      await commands.joinWaitlist(
        { sessionId: ana.sessionId },
        as(waitingForAna),
      );
      await commands.joinWaitlist(
        { sessionId: eva.sessionId },
        as(waitingForEva),
      );
      await prisma.session.updateMany({
        where: { id: { in: [ana.sessionId, eva.sessionId] } },
        data: { capacity: 3 },
      });

      const results = await Promise.allSettled([
        moves.reschedule(
          { bookingId: anas.id, targetSessionId: eva.sessionId },
          as(ana),
        ),
        moves.reschedule(
          { bookingId: evas.id, targetSessionId: ana.sessionId },
          as(eva),
        ),
      ]);

      expect(results.map(({ status }) => status)).toEqual([
        'fulfilled',
        'fulfilled',
      ]);
      await expect(bookedClients(ana.sessionId)).resolves.toEqual(
        [eva.clientId, waitingForAna.clientId].sort(),
      );
      await expect(bookedClients(eva.sessionId)).resolves.toEqual(
        [ana.clientId, waitingForEva.clientId].sort(),
      );
      await expect(classesLeft(waitingForAna.subscriptionId)).resolves.toBe(1);
      await expect(classesLeft(waitingForEva.subscriptionId)).resolves.toBe(1);
    }

    await expect(deadlocks()).resolves.toBe(before);
  }, 60_000);

  it('moves a whole Session leaving at the same moment', async () => {
    const source = await createFixture(prisma, { now, startsAt: hours(4) });
    const others = await Promise.all(
      Array.from({ length: 7 }, () => createClientWithSubscription(prisma)),
    );
    const movers = [source, ...others];
    const bookings: string[] = [];
    for (const mover of movers) {
      bookings.push((await book(source.sessionId, mover)).id);
    }
    const target = await createFixture(prisma, { now, startsAt: hours(5) });

    const results = await Promise.allSettled(
      movers.map((mover, index) =>
        moves.reschedule(
          { bookingId: bookings[index], targetSessionId: target.sessionId },
          as(mover),
        ),
      ),
    );

    expect(results.filter(({ status }) => status === 'rejected')).toEqual([]);
    await expect(bookedClients(source.sessionId)).resolves.toEqual([]);
    await expect(bookedClients(target.sessionId)).resolves.toHaveLength(8);
  });
});
