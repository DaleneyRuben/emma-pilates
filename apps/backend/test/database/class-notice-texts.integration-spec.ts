import { randomUUID } from 'node:crypto';
import { PrismaBookingCommands } from '../../src/booking/commands/prisma-booking-commands';
import { openGuestPass } from '../../src/booking/payments/open-guest-pass';
import { createPrismaSessionStartChecks } from '../../src/booking/sessions/prisma-session-start-checks';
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
const hours = (count: number) => new Date(now.getTime() + count * 60 * minute);

const as = ({ accountId, clientId }: Booker) => ({
  accountId,
  authenticationSessionId: randomUUID(),
  identity: { kind: 'client' as const, clientId },
});

// Idea 6 (owner, 2026-12-23): a Client's class notice says which class it is.
// The clock reads Tuesday 15 September 2026, 10:00 in Bolivia.
describe('What the class notices say to a Client', () => {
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

  const createClass = async (
    name: string,
    options: { startsAt: Date; capacity?: number },
  ) => {
    const fixture = await createFixture(prisma, { now, ...options });
    const { classTypeId } = await prisma.session.findUniqueOrThrow({
      where: { id: fixture.sessionId },
      select: { classTypeId: true },
    });
    await prisma.classType.update({
      where: { id: classTypeId },
      // Archived, so the next test may use the same name.
      data: { name, archivedAt: now },
    });
    const trainer = await prisma.account.create({
      data: {
        email: `${randomUUID()}@example.com`,
        staffMemberId: fixture.trainerId,
      },
    });
    return { ...fixture, trainerAccountId: trainer.id };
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

  const wait = (sessionId: string, client: Booker) =>
    prisma.waitlistEntry.create({
      data: {
        sessionId,
        clientId: client.clientId,
        joinedByAccountId: client.accountId,
      },
    });

  // Rows take the database clock; a cancellation cannot come before them.
  const backdate = async (sessionId: string) => {
    await prisma.booking.updateMany({
      where: { sessionId },
      data: { createdAt: now },
    });
    await prisma.waitlistEntry.updateMany({
      where: { sessionId },
      data: { joinedAt: now },
    });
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
      select: {
        type: true,
        title: true,
        message: true,
        destinationType: true,
      },
    });

  it('names the class the studio cancelled to who booked it, a guest and who waited', async () => {
    const booked = await createClass('Reformer Pilates', {
      startsAt: hours(32.5),
    });
    const guest = await createGuest(booked);
    const waiting = await createClientWithSubscription(prisma);
    await at(now).create({ sessionId: booked.sessionId }, as(booked));
    await at(now).create({ sessionId: booked.sessionId }, as(guest));
    await wait(booked.sessionId, waiting);
    await backdate(booked.sessionId);

    await at(now).cancelSession(
      { sessionId: booked.sessionId },
      await administrator(),
    );

    const cancelled = {
      type: 'session_cancelled',
      title: 'Clase cancelada: mié 16 sep, 18:30',
      destinationType: 'session',
    };
    await expect(noticesOf(booked.accountId)).resolves.toEqual([
      {
        ...cancelled,
        message: 'Reformer Pilates. La clase volvió a tu plan.',
      },
    ]);
    await expect(noticesOf(guest.accountId)).resolves.toEqual([
      {
        ...cancelled,
        message: 'Reformer Pilates. Tu clase de invitada sigue disponible.',
      },
    ]);
    await expect(noticesOf(waiting.accountId)).resolves.toEqual([
      {
        ...cancelled,
        message: 'Reformer Pilates. Estabas en la lista de espera.',
      },
    ]);
    await expect(noticesOf(booked.trainerAccountId)).resolves.toEqual([
      {
        ...cancelled,
        title: 'Clase cancelada',
        message:
          'Tu clase de Reformer Pilates fue cancelada por administración.',
        // Audit finding 2-170: her app opens her schedule, not a class.
        destinationType: 'trainer_schedule',
      },
    ]);
  });

  it('says that a class did not reach the minimum, without that day’s other classes', async () => {
    const startsAt = hours(5);
    const booked = await createClass('Mat Pilates', { startsAt });
    const waiting = await createClientWithSubscription(prisma);
    const own = await createClass('Cadillac', { startsAt });
    const guest = await createGuest(own);
    await at(now).create({ sessionId: booked.sessionId }, as(booked));
    await at(now).create({ sessionId: own.sessionId }, as(guest));
    await wait(booked.sessionId, waiting);
    await backdate(booked.sessionId);
    await backdate(own.sessionId);

    await createPrismaSessionStartChecks(prisma, {
      now: () => hours(2),
    }).checkMinimumBookings();

    const title = 'Clase cancelada: mar 15 sep, 15:00';
    await expect(noticesOf(booked.accountId)).resolves.toMatchObject([
      {
        title,
        message: 'Mat Pilates. No llegó al mínimo. La clase volvió a tu plan.',
      },
    ]);
    await expect(noticesOf(guest.accountId)).resolves.toMatchObject([
      {
        title,
        message:
          'Cadillac. No llegó al mínimo. Tu clase de invitada sigue disponible.',
      },
    ]);
    await expect(noticesOf(waiting.accountId)).resolves.toMatchObject([
      { title, message: 'Mat Pilates. Estabas en la lista de espera.' },
    ]);
  });

  it('tells who got a place until when she can cancel', async () => {
    const leaving = await createClass('Mat Pilates', {
      startsAt: hours(25),
      capacity: 1,
    });
    const waiting = await createClientWithSubscription(prisma);
    const booking = await at(now).create(
      { sessionId: leaving.sessionId },
      as(leaving),
    );
    await at(now).joinWaitlist({ sessionId: leaving.sessionId }, as(waiting));

    await at(now).cancel({ bookingId: booking.id }, as(leaving));

    await expect(noticesOf(waiting.accountId)).resolves.toEqual([
      {
        type: 'waitlist_promoted',
        title: 'Ya tienes lugar: mié 16 sep, 11:00',
        message:
          'Mat Pilates. Si no puedes, cancela hasta las 08:30 de ese día.',
        destinationType: 'booking',
      },
    ]);
  });

  it('tells who got the place of a class moved after the deadline that cancelling spends it', async () => {
    const mover = await createClass('Mat Pilates', {
      startsAt: hours(4),
      capacity: 1,
    });
    const target = await createClass('Cadillac', { startsAt: hours(5) });
    const waiting = await createClientWithSubscription(prisma);
    const booking = await at(now).create(
      { sessionId: mover.sessionId },
      as(mover),
    );
    await at(now).joinWaitlist({ sessionId: mover.sessionId }, as(waiting));

    await at(hours(3)).reschedule(
      { bookingId: booking.id, targetSessionId: target.sessionId },
      as(mover),
    );

    await expect(noticesOf(waiting.accountId)).resolves.toMatchObject([
      {
        title: 'Ya tienes lugar: mar 15 sep, 14:00',
        message: 'Mat Pilates. Si cancelas ahora, se descuenta la clase.',
      },
    ]);
  });

  it('tells a guest who got a place after the deadline that cancelling loses her guest class, and it does', async () => {
    const leaving = await createClass('Mat Pilates', {
      startsAt: hours(4),
      capacity: 2,
    });
    const other = await createClientWithSubscription(prisma);
    const guest = await createGuest(leaving);
    const bookings = [];
    for (const client of [leaving, other]) {
      const { id } = await at(now).create(
        { sessionId: leaving.sessionId },
        as(client),
      );
      bookings.push({ id, client });
    }
    await at(now).joinWaitlist({ sessionId: leaving.sessionId }, as(guest));

    // The second cancellation leaves two places: a guest never gets the last.
    for (const { id, client } of bookings) {
      await at(hours(2)).cancel(
        { bookingId: id, acceptsSpentClass: true },
        as(client),
      );
    }

    await expect(noticesOf(guest.accountId)).resolves.toMatchObject([
      {
        title: 'Ya tienes lugar: mar 15 sep, 14:00',
        message:
          'Mat Pilates. Si cancelas ahora, pierdes tu clase de invitada.',
      },
    ]);
    const booking = await prisma.booking.findFirstOrThrow({
      where: { clientId: guest.clientId, state: 'BOOKED' },
      select: { id: true },
    });
    await at(hours(2)).cancel(
      { bookingId: booking.id, acceptsSpentClass: true },
      as(guest),
    );
    const next = await createClass('Cadillac', { startsAt: hours(50) });
    await expect(
      at(hours(2)).create({ sessionId: next.sessionId }, as(guest)),
    ).rejects.toThrow('guest_pass_already_used');
  });

  // Last: the new version of the settings stays in force for this database.
  it('takes the deadline from Studio Settings', async () => {
    const leaving = await createClass('Mat Pilates', {
      startsAt: hours(25),
      capacity: 1,
    });
    const waiting = await createClientWithSubscription(prisma);
    const booking = await at(now).create(
      { sessionId: leaving.sessionId },
      as(leaving),
    );
    await at(now).joinWaitlist({ sessionId: leaving.sessionId }, as(waiting));
    const { id, createdAt, ...settings } =
      await prisma.studioSettingsVersion.findFirstOrThrow({
        orderBy: { version: 'desc' },
      });
    void id;
    void createdAt;
    await prisma.studioSettingsVersion.create({
      data: {
        ...settings,
        version: settings.version + 1,
        cancellationWindowMinutes: 240,
        createdByAccountId: leaving.trainerAccountId,
      },
    });

    await at(now).cancel({ bookingId: booking.id }, as(leaving));

    await expect(noticesOf(waiting.accountId)).resolves.toMatchObject([
      {
        message:
          'Mat Pilates. Si no puedes, cancela hasta las 07:00 de ese día.',
      },
    ]);
  });
});
