import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../src/generated/prisma/client';
import {
  markWelcomeSeen,
  readClientHome,
  requestPresaleInterest,
} from '../../src/booking/client/home/prisma-client-home';
import { createFixture } from './booking-command-test-support';
import {
  DatabaseTestContext,
  startDatabaseTestContext,
} from './database-test-context';

// Thursday 17 September 2026, 10:00 in Bolivia; the week runs Monday 14 to
// Sunday 20.
const now = new Date('2026-09-17T14:00:00.000Z');

// Follow-up 332: what Inicio's plan card and the welcome screen need.
describe('the client home on PostgreSQL', () => {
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

  const bookAt = async (
    fixture: Awaited<ReturnType<typeof createFixture>>,
    startsAt: string,
    attendance?: 'ATTENDED' | 'NO_SHOW',
    state: 'BOOKED' | 'CANCELLED' = 'BOOKED',
  ) => {
    const template = await prisma.session.findUniqueOrThrow({
      where: { id: fixture.sessionId },
      select: { classTypeId: true },
    });
    const start = new Date(startsAt);
    const session = await prisma.session.create({
      data: {
        branchId: fixture.branchId,
        classTypeId: template.classTypeId,
        trainerStaffMemberId: fixture.trainerId,
        startsAt: start,
        endsAt: new Date(start.getTime() + 60 * 60 * 1_000),
        capacity: 8,
      },
    });
    const booking = await prisma.booking.create({
      data: {
        sessionId: session.id,
        clientId: fixture.clientId,
        subscriptionId: fixture.subscriptionId,
        createdByAccountId: fixture.accountId,
        state,
        ...(state === 'CANCELLED'
          ? {
              cancelledAt: new Date(Date.now() + 1_000),
              cancelledByAccountId: fixture.accountId,
              cancellationCause: 'CLIENT_REQUEST' as const,
            }
          : {}),
      },
    });
    if (attendance !== undefined) {
      await prisma.attendanceRecord.create({
        data: {
          bookingId: booking.id,
          outcome: attendance,
          recordedByAccountId: fixture.accountId,
          recordedAt: new Date(start.getTime() + 60 * 60 * 1_000),
        },
      });
    }
    return booking;
  };

  it('welcomes a new client once', async () => {
    const fixture = await createFixture(prisma, { now });

    await expect(
      readClientHome(prisma, fixture.clientId, now),
    ).resolves.toEqual({
      welcomeSeen: false,
      attendedThisWeek: 0,
      hasBooked: false,
      firstClass: null,
      presaleInterestRequested: false,
    });

    await markWelcomeSeen(prisma, fixture.clientId, now);
    await markWelcomeSeen(prisma, fixture.clientId, new Date());

    await expect(
      prisma.client.findUniqueOrThrow({
        where: { id: fixture.clientId },
        select: { welcomeSeenAt: true },
      }),
    ).resolves.toEqual({ welcomeSeenAt: now });
    await expect(
      readClientHome(prisma, fixture.clientId, now),
    ).resolves.toMatchObject({ welcomeSeen: true });
  });

  // Follow-up 338b: «Avísame cuando empiece la preventa», once per Client;
  // asking again keeps the first time.
  it('records her presale request once and says she asked', async () => {
    const fixture = await createFixture(prisma, { now });

    await requestPresaleInterest(prisma, fixture.clientId, now);
    await requestPresaleInterest(
      prisma,
      fixture.clientId,
      new Date(now.getTime() + 60_000),
    );

    await expect(
      prisma.presaleInterest.findMany({
        where: { clientId: fixture.clientId },
        select: { requestedAt: true, notifiedAt: true, deletedAt: true },
      }),
    ).resolves.toEqual([
      { requestedAt: now, notifiedAt: null, deletedAt: null },
    ]);
    await expect(
      readClientHome(prisma, fixture.clientId, now),
    ).resolves.toMatchObject({ presaleInterestRequested: true });
  });

  it('names the first class of a client who booked but never had one', async () => {
    const fixture = await createFixture(prisma, { now });
    await bookAt(fixture, '2026-09-16T14:00:00.000Z', undefined, 'CANCELLED');
    const first = await bookAt(fixture, '2026-09-19T14:00:00.000Z');
    await bookAt(fixture, '2026-09-22T14:00:00.000Z');

    await expect(
      readClientHome(prisma, fixture.clientId, now),
    ).resolves.toMatchObject({
      hasBooked: true,
      firstClass: {
        bookingId: first.id,
        startsAt: new Date('2026-09-19T14:00:00.000Z'),
      },
    });
  });

  // AFT-017c (owner, 2026-12-16): the welcome is for a client who never
  // booked; one who only cancelled reads Inicio's usual lines.
  it('no longer welcomes a client who only cancelled', async () => {
    const fixture = await createFixture(prisma, { now });
    await bookAt(fixture, '2026-09-19T14:00:00.000Z', undefined, 'CANCELLED');

    await expect(
      readClientHome(prisma, fixture.clientId, now),
    ).resolves.toMatchObject({ hasBooked: true, firstClass: null });
  });

  it('counts only the classes attended this Bolivia week', async () => {
    const fixture = await createFixture(prisma, { now });
    // Sunday 13 at 23:00 in Bolivia still belongs to last week.
    await bookAt(fixture, '2026-09-14T03:00:00.000Z', 'ATTENDED');
    await bookAt(fixture, '2026-09-14T14:00:00.000Z', 'ATTENDED');
    await bookAt(fixture, '2026-09-15T14:00:00.000Z', 'NO_SHOW');
    await bookAt(fixture, '2026-09-16T14:00:00.000Z', 'ATTENDED');
    await bookAt(fixture, '2026-09-19T14:00:00.000Z');

    await expect(
      readClientHome(prisma, fixture.clientId, now),
    ).resolves.toEqual({
      welcomeSeen: false,
      attendedThisWeek: 2,
      hasBooked: true,
      firstClass: null,
      presaleInterestRequested: false,
    });
  });
});
