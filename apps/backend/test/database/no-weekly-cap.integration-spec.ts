import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  BookingCancellationCause,
  BookingState,
  PrismaClient,
} from '../../src/generated/prisma/client';
import { PrismaBookingCommands } from '../../src/booking/commands/prisma-booking-commands';
import { createFixture } from './booking-command-test-support';
import {
  DatabaseTestContext,
  startDatabaseTestContext,
} from './database-test-context';

// Monday 14 September, before every Session these cases book.
const now = new Date('2026-09-14T14:00:00.000Z');
// A 90-day Subscription bought while it had a Weekly Cap of 3; the snapshot
// stays in the database, unread (booking ADR-0016).
const formerlyCapped = {
  durationMonthsSnapshot: 3,
  durationDaysSnapshot: 90,
  originalClassAllowance: 16,
  weeklyClassCapSnapshot: 3,
  remainingClassAllowance: 4,
  startsOn: new Date('2026-09-01'),
  endsOn: new Date('2026-11-29'),
};

const principalFor = (fixture: { accountId: string; clientId: string }) => ({
  accountId: fixture.accountId,
  authenticationSessionId: randomUUID(),
  identity: { kind: 'client' as const, clientId: fixture.clientId },
});

describe('no weekly cap (booking ADR-0016)', () => {
  let context: DatabaseTestContext;
  let prisma: PrismaClient;

  beforeAll(async () => {
    context = await startDatabaseTestContext();
    prisma = new PrismaClient({ adapter: new PrismaPg(context.pool) });
  });

  afterAll(async () => {
    await prisma?.$disconnect();
    await context?.stop();
  });

  const anotherSession = async (
    fixture: { sessionId: string },
    startsAt: Date,
    room: string,
  ) => {
    const session = await prisma.session.findUniqueOrThrow({
      where: { id: fixture.sessionId },
      select: { classTypeId: true, trainerStaffMemberId: true },
    });
    const branch = await prisma.branch.create({
      data: { name: `${room}-${randomUUID()}`, address: 'Calle Uno' },
    });
    const trainer = await prisma.staffMember.create({
      data: { name: room, role: 'TRAINER' },
    });
    return prisma.session.create({
      data: {
        branchId: branch.id,
        classTypeId: session.classTypeId,
        trainerStaffMemberId: trainer.id,
        startsAt,
        endsAt: new Date(startsAt.getTime() + 60 * 60 * 1_000),
        capacity: 8,
      },
      select: { id: true },
    });
  };

  it('books every class a week allows from the allowance, then from an extra class', async () => {
    const fixture = await createFixture(prisma, {
      now,
      startsAt: new Date('2026-10-26T01:00:00.000Z'),
    });
    await prisma.subscription.update({
      where: { id: fixture.subscriptionId },
      data: formerlyCapped,
    });
    const commands = new PrismaBookingCommands(prisma, () => now);
    const principal = principalFor(fixture);
    const book = async (startsAt: Date, room: string) => {
      const session = await anotherSession(fixture, startsAt, room);
      return commands.create({ sessionId: session.id }, principal);
    };

    for (const [day, room] of [
      ['2026-09-15', 'a'],
      ['2026-09-16', 'b'],
      ['2026-09-17', 'c'],
      ['2026-09-18', 'd'],
    ] as const) {
      await book(new Date(`${day}T15:00:00.000Z`), room);
    }
    await expect(
      prisma.subscription.findUniqueOrThrow({
        where: { id: fixture.subscriptionId },
        select: { remainingClassAllowance: true },
      }),
    ).resolves.toEqual({ remainingClassAllowance: 0 });
    await expect(
      book(new Date('2026-09-19T15:00:00.000Z'), 'e'),
    ).rejects.toThrow('No eligible Subscription');

    await prisma.allowanceAdjustment.create({
      data: {
        subscriptionId: fixture.subscriptionId,
        clientId: fixture.clientId,
        classes: 1,
        reason: 'COURTESY',
        authorAccountId: fixture.accountId,
      },
    });
    const funded = await book(new Date('2026-09-19T18:00:00.000Z'), 'f');
    await expect(
      prisma.allowanceAdjustment.findFirst({
        where: {
          subscriptionId: fixture.subscriptionId,
          reason: 'CONSUMPTION',
          bookingId: funded.id,
          deletedAt: null,
        },
      }),
    ).resolves.toEqual(expect.objectContaining({ classes: -1 }));
  });

  it('promotes the first queued Client however many classes she booked that week', async () => {
    const fixture = await createFixture(prisma, {
      capacity: 1,
      now,
      startsAt: new Date('2026-09-18T15:00:00.000Z'),
    });
    const commands = new PrismaBookingCommands(prisma, () => now);
    const holderCreatedAt = new Date();
    const holder = await commands.create(
      { sessionId: fixture.sessionId },
      principalFor(fixture),
    );
    const busy = await createFixture(prisma, { now });
    await prisma.subscription.update({
      where: { id: busy.subscriptionId },
      data: formerlyCapped,
    });
    await commands.joinWaitlist(
      { sessionId: fixture.sessionId },
      principalFor(busy),
    );
    for (const startsAt of [
      new Date('2026-09-15T15:00:00.000Z'),
      new Date('2026-09-16T15:00:00.000Z'),
      new Date('2026-09-17T15:00:00.000Z'),
    ]) {
      const session = await anotherSession(
        busy,
        startsAt,
        startsAt.toISOString(),
      );
      await commands.create({ sessionId: session.id }, principalFor(busy));
    }
    await prisma.booking.update({
      where: { id: holder.id },
      data: {
        state: BookingState.CANCELLED,
        cancelledAt: new Date(holderCreatedAt.getTime() + 1_000),
        cancelledByAccountId: fixture.accountId,
        cancellationCause: BookingCancellationCause.CLIENT_REQUEST,
      },
    });

    const promotions = await commands.promoteWaitlist(fixture.sessionId);

    expect(promotions).toHaveLength(1);
    await expect(
      prisma.booking.findFirstOrThrow({
        where: { sessionId: fixture.sessionId, state: 'BOOKED' },
        select: { clientId: true },
      }),
    ).resolves.toEqual({ clientId: busy.clientId });
  });

  it('hands a late-cancelled spot to the Waitlist and keeps the class deducted', async () => {
    const startsAt = new Date('2026-09-18T15:00:00.000Z');
    const fixture = await createFixture(prisma, { capacity: 1, now, startsAt });
    const waiting = await createFixture(prisma, { now });
    const early = new PrismaBookingCommands(prisma, () => now);
    const holder = await early.create(
      { sessionId: fixture.sessionId },
      principalFor(fixture),
    );
    await early.joinWaitlist(
      { sessionId: fixture.sessionId },
      principalFor(waiting),
    );

    // One hour before the start, inside the 2 h 30 Cancellation Window.
    const late = new Date(startsAt.getTime() - 60 * 60 * 1_000);
    await new PrismaBookingCommands(prisma, () => late).cancel(
      { bookingId: holder.id },
      principalFor(fixture),
    );

    await expect(
      prisma.booking.findFirstOrThrow({
        where: { sessionId: fixture.sessionId, state: 'BOOKED' },
        select: { clientId: true },
      }),
    ).resolves.toEqual({ clientId: waiting.clientId });
    await expect(
      prisma.subscription.findUniqueOrThrow({
        where: { id: fixture.subscriptionId },
        select: { remainingClassAllowance: true },
      }),
    ).resolves.toEqual({ remainingClassAllowance: 1 });
  });
});
