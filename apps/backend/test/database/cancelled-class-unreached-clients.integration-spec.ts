import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaBookingCommands } from '../../src/booking/commands/prisma-booking-commands';
import { PrismaClient } from '../../src/generated/prisma/client';
import { createPrismaAccountDevices } from '../../src/notifications/devices/prisma-account-devices';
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

const days = (count: number) =>
  new Date(now.getTime() + count * 24 * 60 * 60 * 1_000);

// Idea 7 (owner, 2026-12-23): whoever cancels a class sees which booked
// Clients have no phone that can receive the notice, to write to them.
describe('Clients a cancelled class does not reach', () => {
  let context: DatabaseTestContext;
  let prisma: PrismaClient;
  let commands: PrismaBookingCommands;

  beforeAll(async () => {
    context = await startDatabaseTestContext();
    prisma = new PrismaClient({ adapter: new PrismaPg(context.pool) });
    commands = new PrismaBookingCommands(prisma, () => now);
  });

  afterAll(async () => {
    await prisma?.$disconnect();
    await context?.stop();
  });

  const devices = () => createPrismaAccountDevices(prisma, () => now);

  const named = async (name: string, phone: string | null = null) => {
    const booker = await createClientWithSubscription(prisma);
    await prisma.client.update({
      where: { id: booker.clientId },
      data: { name, phone },
    });
    return booker;
  };

  /** Signed in on a phone that allowed the notices. */
  const signIn = async ({ accountId }: Booker, expiresAt = days(30)) => {
    const sessionId = randomUUID();
    const installationId = randomUUID();
    await prisma.authenticationSession.create({
      data: {
        id: sessionId,
        accountId,
        surface: 'MOBILE',
        credentialDigest: Buffer.from(randomUUID()),
        createdAt: days(-10),
        lastMeaningfulActivityAt: days(-10),
        idleExpiresAt: expiresAt,
        absoluteExpiresAt: expiresAt,
      },
    });
    await devices().registerCurrentDevice({
      accountId,
      authenticationSessionId: sessionId,
      installationId,
      expoPushToken: `ExponentPushToken[${randomUUID()}]`,
      platform: 'android',
    });
    return { installationId, sessionId };
  };

  // The database clock dates a Booking, and this one runs ahead of the test's:
  // each Booking is dated just before the cancellation, in the order made.
  let booked = 0;
  const book = async (sessionId: string, { accountId, clientId }: Booker) => {
    const { id } = await commands.create(
      { sessionId },
      {
        accountId,
        authenticationSessionId: randomUUID(),
        identity: { kind: 'client', clientId },
      },
    );
    booked += 1;
    await prisma.booking.update({
      where: { id },
      data: { createdAt: new Date(days(-1).getTime() + booked * 1_000) },
    });
    return { id };
  };

  const cancel = async (sessionId: string) => {
    const staffMember = await prisma.staffMember.create({
      data: { name: 'Paola', role: 'ADMINISTRATOR' },
    });
    const account = await prisma.account.create({
      data: {
        email: `${randomUUID()}@example.com`,
        staffMemberId: staffMember.id,
      },
    });
    return commands.cancelSession(
      { sessionId },
      {
        accountId: account.id,
        authenticationSessionId: randomUUID(),
        identity: {
          kind: 'staff',
          staffMemberId: staffMember.id,
          role: 'administrator',
          branchIds: [],
        },
      },
    );
  };

  it('lists whoever never signed in, turned the notices off, or signed out, and nobody else', async () => {
    const { sessionId } = await createFixture(prisma, { now });
    const reached = await named('Ana');
    const neverSignedIn = await named('Rosa', '+591 70061234');
    const noticesOff = await named('Carla', '+591 70077007');
    const signedOut = await named('Julia');
    const expired = await named('Lucía', '7006');
    const revoked = await named('Marta');
    const anotherPhone = await named('Nora');

    await signIn(reached);
    await devices().deactivateCurrentDevice({
      accountId: noticesOff.accountId,
      installationId: (await signIn(noticesOff)).installationId,
      reason: 'permission_revoked',
    });
    await devices().deactivateCurrentDevice({
      accountId: signedOut.accountId,
      installationId: (await signIn(signedOut)).installationId,
      reason: 'logout',
    });
    await signIn(expired, days(-1));
    await prisma.authenticationSession.update({
      where: { id: (await signIn(revoked)).sessionId },
      data: { revokedAt: now, revocationReason: 'LOGOUT' },
    });
    // One phone lost its notices, another one still has them.
    await devices().deactivateCurrentDevice({
      accountId: anotherPhone.accountId,
      installationId: (await signIn(anotherPhone)).installationId,
      reason: 'permission_revoked',
    });
    await signIn(anotherPhone);

    for (const booker of [
      reached,
      neverSignedIn,
      noticesOff,
      signedOut,
      expired,
      revoked,
      anotherPhone,
    ]) {
      await book(sessionId, booker);
    }

    const result = await cancel(sessionId);

    expect(result.affectedBookings).toBe(7);
    expect(result.unreachedClients).toEqual([
      {
        clientId: neverSignedIn.clientId,
        name: 'Rosa',
        phone: '+591 70061234',
        photo: null,
        guest: false,
      },
      expect.objectContaining({ name: 'Carla', phone: '+591 70077007' }),
      expect.objectContaining({ name: 'Julia', phone: null }),
      expect.objectContaining({ name: 'Lucía', phone: '7006' }),
      expect.objectContaining({ name: 'Marta' }),
    ]);
  });

  it('leaves out who cancelled before and who was only waiting', async () => {
    const { sessionId } = await createFixture(prisma, { now, capacity: 1 });
    const left = await named('Eva');
    const holder = await named('Inés');
    const waiting = await named('Olga');
    const booking = await book(sessionId, left);
    await commands.cancel(
      { bookingId: booking.id },
      {
        accountId: left.accountId,
        authenticationSessionId: randomUUID(),
        identity: { kind: 'client', clientId: left.clientId },
      },
    );
    await book(sessionId, holder);
    await prisma.waitlistEntry.create({
      data: {
        sessionId,
        clientId: waiting.clientId,
        joinedByAccountId: waiting.accountId,
        joinedAt: days(-1),
      },
    });

    const { unreachedClients } = await cancel(sessionId);

    expect(unreachedClients.map(({ name }) => name)).toEqual(['Inés']);
  });

  it('says whose class came from a Guest Pass', async () => {
    const { sessionId } = await createFixture(prisma, { now });
    const host = await named('Host');
    const guest = await named('Abril');
    await book(sessionId, guest);
    await prisma.guestPass.create({
      data: {
        hostClientId: host.clientId,
        friendClientId: guest.clientId,
        courtesySubscriptionId: guest.subscriptionId,
      },
    });

    const { unreachedClients } = await cancel(sessionId);

    expect(unreachedClients).toEqual([
      expect.objectContaining({ name: 'Abril', guest: true }),
    ]);
  });
});
