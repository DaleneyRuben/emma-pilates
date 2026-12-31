import { randomUUID } from 'node:crypto';
import { PrismaBookingCommands } from '../../src/booking/commands/prisma-booking-commands';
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

const hours = (count: number) => new Date(now.getTime() + count * 3_600_000);

const as = ({ accountId, clientId }: Booker) => ({
  accountId,
  authenticationSessionId: randomUUID(),
  identity: { kind: 'client' as const, clientId },
});

// V02-12 (owner, 2026-12-30): what the studio books or cancels for a Client
// reaches her. The clock reads Tuesday 15 September 2026, 10:00 in Bolivia.
describe('What a Client hears when the studio acts on her Bookings', () => {
  let context: DatabaseTestContext;
  let prisma: PrismaClient;
  let commands: PrismaBookingCommands;

  beforeAll(async () => {
    context = await startDatabaseTestContext();
    prisma = new PrismaClient({
      adapter: createPrismaAdapter(context.databaseUrl),
    });
    commands = new PrismaBookingCommands(prisma, () => now);
  });

  afterAll(async () => {
    await prisma?.$disconnect();
    await context?.stop();
  });

  const createClass = async (name: string, capacity?: number) => {
    const fixture = await createFixture(prisma, {
      now,
      startsAt: hours(32.5),
      ...(capacity === undefined ? {} : { capacity }),
    });
    const { classTypeId } = await prisma.session.findUniqueOrThrow({
      where: { id: fixture.sessionId },
      select: { classTypeId: true },
    });
    await prisma.classType.update({
      where: { id: classTypeId },
      data: { name, archivedAt: now },
    });
    return fixture;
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

  const noticesOf = (accountId: string) =>
    prisma.notification.findMany({
      where: { accountId },
      orderBy: { type: 'asc' },
      select: {
        type: true,
        title: true,
        message: true,
        destinationType: true,
        destinationId: true,
      },
    });

  it('tells her which class the studio booked for her, once however often it is sent', async () => {
    const client = await createClass('Reformer Pilates');
    const staff = await administrator();
    const command = { sessionId: client.sessionId, clientId: client.clientId };
    const key = randomUUID();

    const { id } = await commands.createIdempotent(command, staff, key);
    await commands.createIdempotent(command, staff, key);

    await expect(noticesOf(client.accountId)).resolves.toEqual([
      {
        type: 'booking_made_by_studio',
        title: 'Te reservamos una clase',
        message: 'Reformer Pilates, mié 16 sep, 18:30.',
        destinationType: 'booking',
        destinationId: id,
      },
    ]);
  });

  it('tells her which Booking the studio cancelled', async () => {
    const client = await createClass('Mat Pilates');
    const { id } = await commands.create(
      { sessionId: client.sessionId },
      as(client),
    );

    await commands.cancel({ bookingId: id }, await administrator());

    await expect(noticesOf(client.accountId)).resolves.toEqual([
      {
        type: 'booking_cancelled_by_studio',
        title: 'Cancelamos tu reserva',
        message: 'Mat Pilates, mié 16 sep, 18:30.',
        destinationType: 'session',
        destinationId: client.sessionId,
      },
    ]);
  });

  it('says nothing about what she books or cancels herself', async () => {
    const client = await createClass('Cadillac');
    const { id } = await commands.create(
      { sessionId: client.sessionId },
      as(client),
    );
    await commands.cancel({ bookingId: id }, as(client));

    await expect(noticesOf(client.accountId)).resolves.toEqual([]);
  });

  it('gives her one notice when booking her promotes her from the Waitlist', async () => {
    const holder = await createClass('Barre', 1);
    const waiting = await createClientWithSubscription(prisma);
    await prisma.waitlistEntry.create({
      data: {
        sessionId: holder.sessionId,
        clientId: waiting.clientId,
        joinedByAccountId: waiting.accountId,
      },
    });

    await commands.create(
      { sessionId: holder.sessionId, clientId: waiting.clientId },
      await administrator(),
    );

    await expect(noticesOf(waiting.accountId)).resolves.toMatchObject([
      { type: 'waitlist_promoted' },
    ]);
  });
});
