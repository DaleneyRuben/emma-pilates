import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { commandProblem } from '../../src/booking/booking-command-problems';
import { PrismaBookingCommands } from '../../src/booking/commands/prisma-booking-commands';
import { PrismaClient } from '../../src/generated/prisma/client';
import {
  bookingClock as clock,
  createFixture,
} from './booking-command-test-support';
import {
  DatabaseTestContext,
  startDatabaseTestContext,
} from './database-test-context';

const hour = 60 * 60 * 1_000;
const today = new Date(`${clock.toISOString().slice(0, 10)}T00:00:00.000Z`);
const inDays = (days: number) => new Date(today.getTime() + days * 24 * hour);
const civil = (date: Date) => date.toISOString().slice(0, 10);

// Audit V02-05 and V02-06: the refusal names the rule that stopped her.
describe('why a booking is refused', () => {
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

  const world = async (
    session: { startsAt?: Date; capacity?: number },
    plan: { endsOn?: Date; remainingClassAllowance?: number } = {},
  ) => {
    const fixture = await createFixture(prisma, { ...session, now: clock });
    await prisma.subscription.update({
      where: { id: fixture.subscriptionId },
      data: plan,
    });
    const commands = new PrismaBookingCommands(prisma, () => clock);
    const principal = {
      accountId: fixture.accountId,
      authenticationSessionId: randomUUID(),
      identity: { kind: 'client' as const, clientId: fixture.clientId },
    };
    const reason = (attempt: Promise<unknown>) =>
      attempt.then(
        () => 'booked',
        (error: Error) => commandProblem(error)?.getResponse(),
      );
    return {
      fixture,
      book: () =>
        reason(commands.create({ sessionId: fixture.sessionId }, principal)),
      wait: () =>
        reason(
          commands.joinWaitlist({ sessionId: fixture.sessionId }, principal),
        ),
    };
  };
  const later = new Date(inDays(3).getTime() + 15 * hour);

  it('gives the day her Plan ends when the class comes after it', async () => {
    const ending = await world({ startsAt: later }, { endsOn: inDays(1) });

    await expect(ending.book()).resolves.toEqual({
      code: 'no_eligible_subscription',
      detail: `No eligible Subscription: the Plan ends on ${civil(inDays(1))}`,
    });
  });

  it('gives no day when what is missing is a class', async () => {
    const plain = {
      code: 'no_eligible_subscription',
      detail: 'No eligible Subscription',
    };
    const usedUp = await world(
      { startsAt: later },
      { remainingClassAllowance: 0 },
    );
    await expect(usedUp.book()).resolves.toEqual(plain);
    const usedUpAndEnding = await world(
      { startsAt: later },
      { endsOn: inDays(1), remainingClassAllowance: 0 },
    );
    await expect(usedUpAndEnding.book()).resolves.toEqual(plain);
    const ended = await world({ startsAt: later }, { endsOn: inDays(-1) });
    await expect(ended.book()).resolves.toEqual(plain);
  });

  it('gives the day also when she asks for the waitlist', async () => {
    const full = await world(
      { startsAt: later, capacity: 1 },
      { endsOn: inDays(1) },
    );
    const other = await world({});
    await prisma.booking.create({
      data: {
        sessionId: full.fixture.sessionId,
        clientId: other.fixture.clientId,
        subscriptionId: other.fixture.subscriptionId,
        createdByAccountId: other.fixture.accountId,
      },
    });

    await expect(full.wait()).resolves.toMatchObject({
      detail: `No eligible Subscription: the Plan ends on ${civil(inDays(1))}`,
    });
  });

  it('says the waitlist is closed inside the Cancellation Window', async () => {
    const soon = await world({ startsAt: new Date(clock.getTime() + hour) });

    await expect(soon.wait()).resolves.toMatchObject({
      code: 'waitlist_closed',
    });
  });
});
