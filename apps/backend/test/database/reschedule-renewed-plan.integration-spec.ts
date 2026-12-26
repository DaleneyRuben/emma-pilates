import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaBookingCommands } from '../../src/booking/commands/prisma-booking-commands';
import { PrismaClient } from '../../src/generated/prisma/client';
import { boliviaDate } from '../../src/time/bolivia-time';
import {
  bookingClock as now,
  createFixture,
} from './booking-command-test-support';
import {
  DatabaseTestContext,
  startDatabaseTestContext,
} from './database-test-context';

const hours = (count: number) =>
  new Date(now.getTime() + count * 60 * 60 * 1_000);

// Idea 14: the late-cancel sheet offers to move the class, so the next Plan a
// Client already paid for must not refuse the move of a class of this one.
describe('Reschedule once the next Plan is bought', () => {
  let context: DatabaseTestContext;
  let prisma: PrismaClient;
  let commands: PrismaBookingCommands;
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

  const buyNextPlan = async (clientId: string) => {
    const plan = await prisma.plan.findFirstOrThrow();
    await prisma.subscription.create({
      data: {
        clientId,
        planId: plan.id,
        planNameSnapshot: plan.name,
        durationDaysSnapshot: 30,
        originalClassAllowance: 2,
        remainingClassAllowance: 2,
        startsOn: new Date('2026-10-01'),
        endsOn: new Date('2026-10-30'),
        activatedAt: now,
      },
    });
  };

  it('moves a class of the Plan in force to another hour of that day', async () => {
    const mover = await createFixture(prisma, { now, startsAt: hours(4) });
    const target = await createFixture(prisma, { now, startsAt: hours(6) });
    const principal = {
      accountId: mover.accountId,
      authenticationSessionId: randomUUID(),
      identity: { kind: 'client' as const, clientId: mover.clientId },
    };
    const booking = await commands.create(
      { sessionId: mover.sessionId },
      principal,
    );
    await buyNextPlan(mover.clientId);

    const moved = await moves.reschedule(
      { bookingId: booking.id, targetSessionId: target.sessionId },
      principal,
    );

    await expect(
      prisma.booking.findUniqueOrThrow({ where: { id: moved.id } }),
    ).resolves.toMatchObject({
      sessionId: target.sessionId,
      subscriptionId: mover.subscriptionId,
      state: 'BOOKED',
    });
  });

  it('still refuses a day before the Plan that holds the class starts', async () => {
    const mover = await createFixture(prisma, { now, startsAt: hours(4) });
    const target = await createFixture(prisma, { now, startsAt: hours(6) });
    const principal = {
      accountId: mover.accountId,
      authenticationSessionId: randomUUID(),
      identity: { kind: 'client' as const, clientId: mover.clientId },
    };
    const booking = await commands.create(
      { sessionId: mover.sessionId },
      principal,
    );
    await prisma.subscription.update({
      where: { id: mover.subscriptionId },
      data: { startsOn: new Date('2026-09-16') },
    });

    await expect(
      moves.reschedule(
        { bookingId: booking.id, targetSessionId: target.sessionId },
        principal,
      ),
    ).rejects.toThrow('2026-09-16');
  });

  // Audit finding 4-07: a Plan pays no class after its last day.
  it('refuses a day after the Plan that holds the class ends', async () => {
    const mover = await createFixture(prisma, { now, startsAt: hours(4) });
    const sameDay = await createFixture(prisma, { now, startsAt: hours(6) });
    const nextDay = await createFixture(prisma, { now, startsAt: hours(28) });
    const principal = {
      accountId: mover.accountId,
      authenticationSessionId: randomUUID(),
      identity: { kind: 'client' as const, clientId: mover.clientId },
    };
    const booking = await commands.create(
      { sessionId: mover.sessionId },
      principal,
    );
    await prisma.subscription.update({
      where: { id: mover.subscriptionId },
      data: { endsOn: boliviaDate(hours(4)) },
    });
    const moveTo = (targetSessionId: string) =>
      moves.reschedule({ bookingId: booking.id, targetSessionId }, principal);

    await expect(moveTo(nextDay.sessionId)).rejects.toThrow(
      'Target Session is not eligible for Reschedule',
    );
    await expect(moveTo(sameDay.sessionId)).resolves.toMatchObject({
      id: expect.any(String) as string,
    });
  });
});
