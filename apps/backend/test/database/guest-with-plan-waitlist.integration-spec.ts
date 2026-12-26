import { randomUUID } from 'node:crypto';
import { PrismaBookingCommands } from '../../src/booking/commands/prisma-booking-commands';
import { openGuestPass } from '../../src/booking/payments/open-guest-pass';
import { createPrismaAdapter } from '../../src/database/prisma-adapter';
import { PrismaClient } from '../../src/generated/prisma/client';
import {
  bookingClock as now,
  createClientWithSubscription,
  createFixture,
} from './booking-command-test-support';
import {
  DatabaseTestContext,
  startDatabaseTestContext,
} from './database-test-context';

type Booker = Awaited<ReturnType<typeof createClientWithSubscription>>;

const as = ({ accountId, clientId }: Booker) => ({
  accountId,
  authenticationSessionId: randomUUID(),
  identity: { kind: 'client' as const, clientId },
});

// The last place waits for a Client with a Plan (owner, 2026-12-23). A guest
// on the Waitlist who has one, or buys one, takes it.
describe('A guest with a Plan on the Waitlist', () => {
  let context: DatabaseTestContext;
  let prisma: PrismaClient;

  beforeAll(async () => {
    context = await startDatabaseTestContext();
    prisma = new PrismaClient({
      adapter: createPrismaAdapter(context.databaseUrl),
    });
  });

  afterAll(async () => {
    await prisma?.$disconnect();
    await context?.stop();
  });

  const commands = () => new PrismaBookingCommands(prisma, () => now);

  /** Her Plan with these classes left, or an expired one that covers nothing. */
  const setPlan = (guest: Booker, classesLeft: number | null) =>
    prisma.subscription.update({
      where: { id: guest.subscriptionId },
      data:
        classesLeft === null
          ? { state: 'EXPIRED', expiredAt: now }
          : {
              state: 'ACTIVE',
              expiredAt: null,
              remainingClassAllowance: classesLeft,
            },
    });

  /** The guest waits for a full class of one place, with this Plan or none. */
  const guestWaits = async (classesLeft: number | null) => {
    const full = await createFixture(prisma, {
      now,
      startsAt: new Date(now.getTime() + 24 * 60 * 60_000),
      capacity: 1,
    });
    const { id: bookingId } = await commands().create(
      { sessionId: full.sessionId },
      as(full),
    );
    const guest = await createClientWithSubscription(prisma);
    // The database takes a second Subscription only once the first is over.
    await setPlan(guest, null);
    await prisma.$transaction((transaction) =>
      openGuestPass(transaction, {
        hostClientId: full.clientId,
        friendClientId: guest.clientId,
        authorAccountId: full.accountId,
        now,
      }),
    );
    if (classesLeft !== null) await setPlan(guest, classesLeft);
    await commands().joinWaitlist({ sessionId: full.sessionId }, as(guest));
    await commands().cancel({ bookingId }, as(full));
    return { guest, sessionId: full.sessionId };
  };

  const bookingsOf = (guest: Booker) =>
    prisma.booking.findMany({
      where: { clientId: guest.clientId, state: 'BOOKED' },
      select: { id: true, subscriptionId: true },
    });

  const passOf = (guest: Booker) =>
    prisma.guestPass.findFirstOrThrow({
      where: { friendClientId: guest.clientId, deletedAt: null },
      select: { bookingId: true },
    });

  it('gives her the last place on her Plan and leaves the pass unused', async () => {
    const { guest } = await guestWaits(2);

    await expect(bookingsOf(guest)).resolves.toMatchObject([
      { subscriptionId: guest.subscriptionId },
    ]);
    await expect(passOf(guest)).resolves.toEqual({ bookingId: null });
  });

  it('treats her as a guest when her Plan has no class left', async () => {
    const { guest } = await guestWaits(0);

    await expect(bookingsOf(guest)).resolves.toEqual([]);
  });

  it.each([
    ['', 2, false],
    [' when it was the last class of the Plan', 1, false],
    [' when places are left over', 2, true],
  ])(
    'answers with her Booking when she buys a Plan and books the place that waited for one%s',
    async (_case, classes, morePlaces) => {
      const { guest, sessionId } = await guestWaits(null);
      await setPlan(guest, classes);
      if (morePlaces) {
        await prisma.session.update({
          where: { id: sessionId },
          data: { capacity: 3 },
        });
      }
      const key = randomUUID();
      const book = () =>
        commands().createIdempotent({ sessionId }, as(guest), key);

      const booked = await book();

      await expect(bookingsOf(guest)).resolves.toEqual([
        { id: booked.id, subscriptionId: guest.subscriptionId },
      ]);
      await expect(
        prisma.subscription.findUniqueOrThrow({
          where: { id: guest.subscriptionId },
          select: { remainingClassAllowance: true },
        }),
      ).resolves.toEqual({ remainingClassAllowance: classes - 1 });
      // The app sends it again: the same answer, and no second class spent.
      await expect(book()).resolves.toEqual(booked);
    },
  );

  it('still tells another Client that the class is full', async () => {
    const { guest, sessionId } = await guestWaits(null);
    await setPlan(guest, 2);
    const other = await createClientWithSubscription(prisma);

    await expect(commands().create({ sessionId }, as(other))).rejects.toThrow(
      'Session is full',
    );
    await expect(bookingsOf(guest)).resolves.toHaveLength(1);
  });
});
