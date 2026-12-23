import { randomUUID } from 'node:crypto';
import { createPrismaScheduleAdministration } from '../../src/booking/administration/prisma-schedule-administration';
import { PrismaBookingCommands } from '../../src/booking/commands/prisma-booking-commands';
import { openGuestPass } from '../../src/booking/payments/open-guest-pass';
import { createPrismaPaymentCommands } from '../../src/booking/payments/prisma-payment-commands';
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

type Booker = { accountId: string; clientId: string };

const minute = 60 * 1_000;
const later = (minutes: number) => new Date(now.getTime() + minutes * minute);

const as = ({ accountId, clientId }: Booker) => ({
  accountId,
  authenticationSessionId: randomUUID(),
  identity: { kind: 'client' as const, clientId },
});

// Owner, 2026-12-23: the last place stays for a Client with a Plan on the
// Waitlist too, however the place opens.
describe('Guests on the Waitlist', () => {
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

  const at = (clock: Date) => new PrismaBookingCommands(prisma, () => clock);

  /** A full Session tomorrow, with everyone who booked it. */
  const createFullClass = async (capacity: number) => {
    const first = await createFixture(prisma, {
      now,
      startsAt: later(24 * 60),
      capacity,
    });
    const booked: (Booker & { bookingId: string; subscriptionId: string })[] =
      [];
    for (let place = 0; place < capacity; place += 1) {
      const client =
        place === 0 ? first : await createClientWithSubscription(prisma);
      const { id } = await at(now).create(
        { sessionId: first.sessionId },
        as(client),
      );
      booked.push({ ...client, bookingId: id });
    }
    return { ...first, booked };
  };

  const createGuest = async (host: Booker): Promise<Booker> => {
    const client = await prisma.client.create({
      data: { name: 'Invitada', referralCode: randomUUID() },
    });
    const account = await prisma.account.create({
      data: { email: `${randomUUID()}@example.com`, clientId: client.id },
    });
    await prisma.$transaction((transaction) =>
      openGuestPass(transaction, {
        hostClientId: host.clientId,
        friendClientId: client.id,
        authorAccountId: host.accountId,
        now,
      }),
    );
    return { accountId: account.id, clientId: client.id };
  };

  /** They join one minute apart, in the order given. */
  const wait = async (sessionId: string, ...clients: Booker[]) => {
    for (const [position, client] of clients.entries()) {
      const { id } = await at(now).joinWaitlist({ sessionId }, as(client));
      await prisma.waitlistEntry.update({
        where: { id },
        data: { joinedAt: later(position) },
      });
    }
  };

  const administrator = async () => {
    const staff = await prisma.staffMember.create({
      data: { name: 'Paola', role: 'ADMINISTRATOR' },
    });
    const account = await prisma.account.create({
      data: { email: `${randomUUID()}@example.com`, staffMemberId: staff.id },
    });
    return {
      accountId: account.id,
      authenticationSessionId: randomUUID(),
      identity: {
        kind: 'staff' as const,
        staffMemberId: staff.id,
        role: 'administrator' as const,
        branchIds: [],
      },
    };
  };

  const isBooked = async (sessionId: string, client: Booker) =>
    (await prisma.booking.count({
      where: { sessionId, clientId: client.clientId, state: 'BOOKED' },
    })) === 1;

  const waitingClients = async (sessionId: string) =>
    (
      await prisma.waitlistEntry.findMany({
        where: { sessionId, closedAt: null },
        orderBy: { joinedAt: 'asc' },
        select: { clientId: true },
      })
    ).map(({ clientId }) => clientId);

  const passOf = (guest: Booker) =>
    prisma.guestPass.findFirstOrThrow({
      where: { friendClientId: guest.clientId, deletedAt: null },
      select: { bookingId: true },
    });

  const bookingOf = (sessionId: string, client: Booker) =>
    prisma.booking.findFirstOrThrow({
      where: { sessionId, clientId: client.clientId, state: 'BOOKED' },
      select: { id: true },
    });

  type FullClass = Awaited<ReturnType<typeof createFullClass>>;

  const freeOnePlace: [string, (full: FullClass) => Promise<unknown>][] = [
    [
      'a cancellation',
      ({ booked: [leaving] }) =>
        at(now).cancel({ bookingId: leaving.bookingId }, as(leaving)),
    ],
    [
      'a class moved',
      async ({ booked: [leaving] }) => {
        const target = await createFixture(prisma, {
          now,
          startsAt: later(26 * 60),
        });
        await at(now).reschedule(
          { bookingId: leaving.bookingId, targetSessionId: target.sessionId },
          as(leaving),
        );
      },
    ],
    [
      'a pause',
      async ({ booked: [leaving] }) => {
        // Only a Plan of 90 days can be paused.
        await prisma.subscription.update({
          where: { id: leaving.subscriptionId },
          data: { durationDaysSnapshot: 90 },
        });
        const freeze = await prisma.freeze.create({
          data: {
            clientId: leaving.clientId,
            subscriptionId: leaving.subscriptionId,
            startsOn: new Date('2026-09-16'),
            endsOn: new Date('2026-09-18'),
            reason: 'Viaje',
            state: 'REQUESTED',
          },
        });
        await createPrismaPaymentCommands(prisma, {
          now: () => now,
        }).decideFreeze(
          { freezeId: freeze.id, decision: 'approved' },
          await administrator(),
        );
      },
    ],
    [
      'one more place in the class',
      async ({ sessionId, booked }) =>
        createPrismaScheduleAdministration(prisma, {
          now: () => now,
        }).updateSession(
          { sessionId, capacity: booked.length + 1 },
          await administrator(),
        ),
    ],
  ];

  it.each(freeOnePlace)(
    'skips a guest for the last place that %s opens, and the next Client with a Plan gets it',
    async (_how, open) => {
      const full = await createFullClass(2);
      const guest = await createGuest(full);
      const withPlan = await createClientWithSubscription(prisma);
      await wait(full.sessionId, guest, withPlan);

      await open(full);

      await expect(isBooked(full.sessionId, withPlan)).resolves.toBe(true);
      await expect(isBooked(full.sessionId, guest)).resolves.toBe(false);
      await expect(waitingClients(full.sessionId)).resolves.toEqual([
        guest.clientId,
      ]);
      await expect(passOf(guest)).resolves.toEqual({ bookingId: null });
      await expect(
        prisma.notification.count({ where: { accountId: guest.accountId } }),
      ).resolves.toBe(0);
    },
  );

  it('promotes nobody for the last place when only guests wait, and keeps their order', async () => {
    const full = await createFullClass(2);
    const first = await createGuest(full);
    const second = await createGuest(full.booked[1]);
    await wait(full.sessionId, first, second);

    await at(now).cancel(
      { bookingId: full.booked[0].bookingId },
      as(full.booked[0]),
    );

    const order = [first.clientId, second.clientId];
    await expect(waitingClients(full.sessionId)).resolves.toEqual(order);

    // A second place opens: the first guest gets one, and one stays free.
    await at(now).cancel(
      { bookingId: full.booked[1].bookingId },
      as(full.booked[1]),
    );

    await expect(isBooked(full.sessionId, first)).resolves.toBe(true);
    await expect(waitingClients(full.sessionId)).resolves.toEqual([
      second.clientId,
    ]);
  });

  it('gives two places at once to a guest and to the Client after her, and spends the pass', async () => {
    const full = await createFullClass(1);
    const guest = await createGuest(full);
    const withPlan = await createClientWithSubscription(prisma);
    await wait(full.sessionId, guest, withPlan);

    await createPrismaScheduleAdministration(prisma, {
      now: () => now,
    }).updateSession(
      { sessionId: full.sessionId, capacity: 3 },
      await administrator(),
    );

    await expect(isBooked(full.sessionId, withPlan)).resolves.toBe(true);
    await expect(waitingClients(full.sessionId)).resolves.toEqual([]);
    const { id } = await bookingOf(full.sessionId, guest);
    await expect(passOf(guest)).resolves.toEqual({ bookingId: id });
  });

  it.each([
    ['gives the pass back when she cancels in time', 60, true],
    ['keeps the pass spent when she cancels late', 23 * 60, false],
  ])('%s', async (_what, minutes, comesBack) => {
    const full = await createFullClass(1);
    const guest = await createGuest(full);
    await wait(full.sessionId, guest);
    await createPrismaScheduleAdministration(prisma, {
      now: () => now,
    }).updateSession(
      { sessionId: full.sessionId, capacity: 3 },
      await administrator(),
    );
    const { id } = await bookingOf(full.sessionId, guest);

    await at(later(minutes)).cancel(
      { bookingId: id, acceptsSpentClass: true },
      as(guest),
    );

    await expect(passOf(guest)).resolves.toEqual({
      bookingId: comesBack ? null : id,
    });
    const other = await createFixture(prisma, {
      now,
      startsAt: later(48 * 60),
    });
    const again = at(later(minutes)).create(
      { sessionId: other.sessionId },
      as(guest),
    );
    await (comesBack
      ? expect(again).resolves.toEqual({ id: expect.any(String) as string })
      : expect(again).rejects.toThrow('guest_pass_already_used'));
  });

  it('a promoted guest cannot move into the last place of another class', async () => {
    const full = await createFullClass(1);
    const guest = await createGuest(full);
    await wait(full.sessionId, guest);
    await createPrismaScheduleAdministration(prisma, {
      now: () => now,
    }).updateSession(
      { sessionId: full.sessionId, capacity: 3 },
      await administrator(),
    );
    const { id } = await bookingOf(full.sessionId, guest);
    const lastPlace = await createFixture(prisma, {
      now,
      startsAt: later(48 * 60),
      capacity: 1,
    });

    await expect(
      at(now).reschedule(
        { bookingId: id, targetSessionId: lastPlace.sessionId },
        as(guest),
      ),
    ).rejects.toThrow('guest_pass_last_place');
  });

  // With no place left over, a guest let in by either one would show.
  it('never gives a guest the last place when two places open at the same time', async () => {
    const full = await createFullClass(3);
    const guest = await createGuest(full);
    const first = await createClientWithSubscription(prisma);
    const second = await createClientWithSubscription(prisma);
    await wait(full.sessionId, guest, first, second);

    await Promise.all(
      full.booked
        .slice(0, 2)
        .map((leaving) =>
          at(now).cancel({ bookingId: leaving.bookingId }, as(leaving)),
        ),
    );

    await expect(isBooked(full.sessionId, first)).resolves.toBe(true);
    await expect(isBooked(full.sessionId, second)).resolves.toBe(true);
    await expect(waitingClients(full.sessionId)).resolves.toEqual([
      guest.clientId,
    ]);
    await expect(passOf(guest)).resolves.toEqual({ bookingId: null });
  });

  it('promotes each Client once when two promotions run at the same time', async () => {
    const full = await createFullClass(1);
    const guest = await createGuest(full);
    const second = await createGuest(
      await createClientWithSubscription(prisma),
    );
    await wait(full.sessionId, guest, second);
    await prisma.session.update({
      where: { id: full.sessionId },
      data: { capacity: 3 },
    });

    const promoted = await Promise.all([
      at(now).promoteWaitlist(full.sessionId),
      at(now).promoteWaitlist(full.sessionId),
    ]);

    // Two places are open: the first guest takes one, the last stays free.
    expect(promoted.flat()).toHaveLength(1);
    const { id } = await bookingOf(full.sessionId, guest);
    await expect(passOf(guest)).resolves.toEqual({ bookingId: id });
    await expect(waitingClients(full.sessionId)).resolves.toEqual([
      second.clientId,
    ]);
  });
});
