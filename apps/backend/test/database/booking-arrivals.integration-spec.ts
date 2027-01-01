import { randomUUID } from 'node:crypto';
import { PrismaClient } from '../../src/generated/prisma/client';
import { AdministrationError } from '../../src/booking/administration/administration-errors';
import { createPrismaBookingArrivals } from '../../src/booking/arrivals/prisma-booking-arrivals';
import { findAdministratorSessionRoster } from '../../src/booking/sessions/prisma-administrator-session-roster';
import { createPrismaAdapter } from '../../src/database/prisma-adapter';
import { applyDevelopmentFixtures } from '../../src/development-fixtures/apply-development-fixtures';
import { buildDevelopmentFixtures } from '../../src/development-fixtures/development-fixtures';
import type { AuthenticatedPrincipal } from '../../src/system-identity/authentication/resolve-authenticated-principal';
import { boliviaDate } from '../../src/time/bolivia-time';
import {
  DatabaseTestContext,
  startDatabaseTestContext,
} from './database-test-context';

const minute = 60 * 1_000;
const hour = 60 * minute;

// Staff usability 3.1: the Assistant's «Llegó» at the front desk.
describe('booking arrivals on PostgreSQL', () => {
  let context: DatabaseTestContext;
  let prisma: PrismaClient;
  let assistant: AuthenticatedPrincipal;
  let clients: { clientId: string; subscriptionId: string }[];
  // A fixed day, like the class below: made from today, the fixtures' Sessions
  // would reach that class for a month before it.
  const fixtures = buildDevelopmentFixtures({
    today: boliviaDate(new Date('2026-09-21T15:00:00.000Z')),
  });
  const trainer = fixtures.staffMembers.find(
    (member) => member.email === 'emma.vargas@example.com',
  )!;
  const assistantMember = fixtures.staffMembers.find(
    (member) => member.email === 'camila.rojas@example.com',
  )!;
  // 18:00 in La Paz on a fixed Thursday, far from the fixtures' Sessions.
  let nextStart = new Date('2027-03-04T22:00:00.000Z');
  const classDay = new Date('2027-03-04T21:30:00.000Z');

  const arrivals = (at: Date = classDay) =>
    createPrismaBookingArrivals(prisma, () => at);

  const bookedSession = async () => {
    const startsAt = nextStart;
    nextStart = new Date(nextStart.getTime() + 24 * hour);
    const session = await prisma.session.create({
      data: {
        branchId: assistantMember.branchIds[0],
        classTypeId: fixtures.classTypes[0].id,
        trainerStaffMemberId: trainer.id,
        startsAt,
        endsAt: new Date(startsAt.getTime() + 50 * minute),
        capacity: 10,
      },
    });
    const booking = await prisma.booking.create({
      data: {
        sessionId: session.id,
        ...clients[0],
        createdByAccountId: assistant.accountId,
        // Before the class whatever day the suite runs: a Booking cannot be
        // cancelled before it was made.
        createdAt: new Date(classDay.getTime() - 24 * hour),
      },
    });
    return { session, booking };
  };

  const codeOf = async (work: Promise<unknown>): Promise<string> => {
    try {
      await work;
      return 'resolved';
    } catch (error) {
      return error instanceof AdministrationError ? error.code : String(error);
    }
  };

  beforeAll(async () => {
    context = await startDatabaseTestContext();
    prisma = new PrismaClient({
      adapter: createPrismaAdapter(context.databaseUrl),
    });
    await applyDevelopmentFixtures(prisma, {
      fixtures,
      passwordHash: 'not-a-real-hash',
    });
    const account = await prisma.account.findFirstOrThrow({
      where: { email: 'camila.rojas@example.com' },
    });
    assistant = {
      accountId: account.id,
      authenticationSessionId: randomUUID(),
      identity: {
        kind: 'staff',
        staffMemberId: assistantMember.id,
        role: 'assistant',
        branchIds: assistantMember.branchIds,
      },
    };
    clients = [];
    for (const email of ['lucia@example.com']) {
      const { clientId } = await prisma.account.findFirstOrThrow({
        where: { email },
        select: { clientId: true },
      });
      const subscription = await prisma.subscription.findFirstOrThrow({
        where: { clientId: clientId! },
      });
      clients.push({ clientId: clientId!, subscriptionId: subscription.id });
    }
  });

  afterAll(async () => {
    await prisma?.$disconnect();
    await context?.stop();
  });

  it('records «Llegó» once, shows it on the roster, and keeps an undone one', async () => {
    const { session, booking } = await bookedSession();

    await expect(
      arrivals().change(booking.id, 'record', assistant),
    ).resolves.toEqual({ arrivedAt: classDay });
    await expect(
      arrivals(new Date(classDay.getTime() + minute)).change(
        booking.id,
        'record',
        assistant,
      ),
    ).resolves.toEqual({ arrivedAt: classDay });

    const roster = await findAdministratorSessionRoster(prisma)(session.id);
    expect(roster?.bookings[0].arrivedAt).toEqual(classDay);

    const undoneAt = new Date(classDay.getTime() + 2 * minute);
    await expect(
      arrivals(undoneAt).change(booking.id, 'undo', assistant),
    ).resolves.toEqual({ arrivedAt: null });
    const afterUndo = await findAdministratorSessionRoster(prisma)(session.id);
    expect(afterUndo?.bookings[0].arrivedAt).toBeNull();

    const againAt = new Date(classDay.getTime() + 3 * minute);
    await arrivals(againAt).change(booking.id, 'record', assistant);
    const rows = await prisma.bookingArrival.findMany({
      where: { bookingId: booking.id },
      orderBy: { recordedAt: 'asc' },
    });
    expect(rows).toEqual([
      expect.objectContaining({
        recordedAt: classDay,
        deletedAt: undoneAt,
        deletedByAccountId: assistant.accountId,
      }),
      expect.objectContaining({ recordedAt: againAt, deletedAt: null }),
    ]);
  });

  it('refuses a cancelled Booking and a Booking that does not exist', async () => {
    const { booking } = await bookedSession();
    await prisma.booking.update({
      where: { id: booking.id },
      data: {
        state: 'CANCELLED',
        cancelledAt: classDay,
        cancelledByAccountId: assistant.accountId,
        cancellationCause: 'CLIENT_REQUEST',
      },
    });
    const at = new Date(classDay.getTime() + 24 * hour);

    await expect(
      codeOf(arrivals(at).change(booking.id, 'record', assistant)),
    ).resolves.toBe('arrival_not_open');
    await expect(
      codeOf(arrivals(at).change(randomUUID(), 'record', assistant)),
    ).resolves.toBe('booking_not_found');
  });
});
