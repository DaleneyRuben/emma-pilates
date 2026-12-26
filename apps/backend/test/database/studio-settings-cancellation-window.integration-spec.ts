import { randomUUID } from 'node:crypto';
import { PrismaClient } from '../../src/generated/prisma/client';
import { PrismaBookingCommands } from '../../src/booking/commands/prisma-booking-commands';
import { readCurrentStudioSettings } from '../../src/booking/studio-settings/prisma-studio-settings';
import { createPrismaAdapter } from '../../src/database/prisma-adapter';
import { bookingClock, createFixture } from './booking-command-test-support';
import {
  startDatabaseTestContext,
  type DatabaseTestContext,
} from './database-test-context';

// BKM-004: the booking commands read the Cancellation Window from the Studio
// Settings version in force, inside their own transaction.
describe('the Cancellation Window from Studio Settings on PostgreSQL', () => {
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

  it('returns the class 3 hours ahead under 2 h 30 and deducts it under 4 hours', async () => {
    const startsAt = new Date(bookingClock.getTime() + 3 * 60 * 60 * 1_000);
    const first = await createFixture(prisma, { now: bookingClock, startsAt });
    const second = await createFixture(prisma, { now: bookingClock, startsAt });
    const commands = new PrismaBookingCommands(prisma, () => bookingClock);
    const principalOf = (fixture: typeof first) => ({
      accountId: fixture.accountId,
      authenticationSessionId: randomUUID(),
      identity: { kind: 'client' as const, clientId: fixture.clientId },
    });
    const firstBooking = await commands.create(
      { sessionId: first.sessionId },
      principalOf(first),
    );
    const secondBooking = await commands.create(
      { sessionId: second.sessionId },
      principalOf(second),
    );

    await expect(
      commands.cancel({ bookingId: firstBooking.id }, principalOf(first)),
    ).resolves.toBeUndefined();

    const current = await readCurrentStudioSettings(prisma);
    await prisma.studioSettingsVersion.create({
      data: {
        ...current,
        version: current.version + 1,
        cancellationWindowMinutes: 240,
        openingDate: new Date('2020-01-01'),
        createdByAccountId: first.accountId,
      },
    });

    await expect(
      commands.cancel({ bookingId: secondBooking.id }, principalOf(second)),
    ).resolves.toBeUndefined();

    // ADR-0016: both Bookings are cancelled, only the first gets its class back.
    const remaining = async (fixture: typeof first) =>
      (
        await prisma.subscription.findUniqueOrThrow({
          where: { id: fixture.subscriptionId },
          select: { remainingClassAllowance: true },
        })
      ).remainingClassAllowance;
    await expect(remaining(first)).resolves.toBe(2);
    await expect(remaining(second)).resolves.toBe(1);
    await expect(
      prisma.booking.findUniqueOrThrow({
        where: { id: secondBooking.id },
        select: { state: true },
      }),
    ).resolves.toEqual({ state: 'CANCELLED' });
  });

  // Staff usability 3.2: staff cancel late like the Client, spending the
  // class, only when their build confirms it.
  it('lets staff cancel late only with the spent class confirmed', async () => {
    const startsAt = new Date(bookingClock.getTime() + 2 * 60 * 60 * 1_000);
    const fixture = await createFixture(prisma, {
      now: bookingClock,
      startsAt,
    });
    const commands = new PrismaBookingCommands(prisma, () => bookingClock);
    const booking = await commands.create(
      { sessionId: fixture.sessionId },
      {
        accountId: fixture.accountId,
        authenticationSessionId: randomUUID(),
        identity: { kind: 'client' as const, clientId: fixture.clientId },
      },
    );
    const staff = {
      accountId: fixture.accountId,
      authenticationSessionId: randomUUID(),
      identity: {
        kind: 'staff' as const,
        staffMemberId: randomUUID(),
        role: 'administrator' as const,
        branchIds: [],
      },
    };

    await expect(
      commands.cancel({ bookingId: booking.id }, staff),
    ).rejects.toThrow('Booking is inside the Cancellation Window');
    await commands.cancel(
      { bookingId: booking.id, acceptsSpentClass: true },
      staff,
    );

    await expect(
      prisma.subscription.findUniqueOrThrow({
        where: { id: fixture.subscriptionId },
        select: { remainingClassAllowance: true },
      }),
    ).resolves.toEqual({ remainingClassAllowance: 1 });
  });

  it('refuses a cancellation once the Session has started', async () => {
    const startsAt = new Date(bookingClock.getTime() + 60 * 60 * 1_000);
    const fixture = await createFixture(prisma, {
      now: bookingClock,
      startsAt,
    });
    const principal = {
      accountId: fixture.accountId,
      authenticationSessionId: randomUUID(),
      identity: { kind: 'client' as const, clientId: fixture.clientId },
    };
    const booking = await new PrismaBookingCommands(
      prisma,
      () => bookingClock,
    ).create({ sessionId: fixture.sessionId }, principal);

    await expect(
      new PrismaBookingCommands(prisma, () => startsAt).cancel(
        { bookingId: booking.id },
        principal,
      ),
    ).rejects.toThrow('Session has already started');
  });
});
