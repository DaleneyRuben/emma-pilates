import { randomUUID } from 'node:crypto';
import { boliviaWeek } from '../../src/booking/commands/bolivia-week';
import { PrismaClient } from '../../src/generated/prisma/client';
import { createCatalogRepository } from '../../src/booking/catalog/prisma-catalog-repository';
import { PrismaBookingCommands } from '../../src/booking/commands/prisma-booking-commands';
import { promoteWaitlistInTransaction } from '../../src/booking/commands/waitlist-promotion';
import { listSessionAvailability } from '../../src/booking/session-availability';
import { createSessionDetail } from '../../src/booking/client/session-detail';
import {
  createPrismaStudioSettings,
  readCurrentStudioSettings,
} from '../../src/booking/studio-settings/prisma-studio-settings';
import { createPrismaAdapter } from '../../src/database/prisma-adapter';
import { applyDevelopmentFixtures } from '../../src/development-fixtures/apply-development-fixtures';
import { buildDevelopmentFixtures } from '../../src/development-fixtures/development-fixtures';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import type { AuthenticatedPrincipal } from '../../src/system-identity/authentication/resolve-authenticated-principal';
import {
  addCivilDays,
  boliviaDate,
  boliviaInstant,
} from '../../src/time/bolivia-time';
import {
  DatabaseTestContext,
  startDatabaseTestContext,
} from './database-test-context';

const now = new Date();
const today = boliviaDate(now);
const closed = 'Booking is not open yet';

// Owner, 2026-12-23: before the opening the schedule is the team's only.
describe('classes before the opening', () => {
  let context: DatabaseTestContext;
  let prisma: PrismaClient;
  let client: AuthenticatedPrincipal & { identity: { kind: 'client' } };
  let assistant: AuthenticatedPrincipal;
  let clientId: string;
  const fixtures = buildDevelopmentFixtures({ today });
  let session: (typeof fixtures.sessions)[number];

  const account = (email: string) =>
    prisma.account.findFirstOrThrow({
      where: { email, deletedAt: null },
      select: {
        id: true,
        clientId: true,
        staffMember: {
          select: {
            id: true,
            branchAssignments: { select: { branchId: true } },
          },
        },
      },
    });
  const setOpening = async (openingDate: Date | null, createdAt = now) => {
    const { id } = await account('paola.mendoza@example.com');
    const current = await readCurrentStudioSettings(prisma);
    await prisma.studioSettingsVersion.create({
      data: {
        ...current,
        version: current.version + 1,
        openingDate,
        createdByAccountId: id,
        createdAt,
      },
    });
  };
  const list = (forClient: boolean, at = now) =>
    listSessionAvailability(
      prisma,
      () => at,
    )({
      branchId: session.branchId,
      from: now,
      until: boliviaInstant(addCivilDays(today, 7), 0),
      limit: 100,
      forClient,
    });
  const detail = (viewer: string | null, sessionId = session.id, at = now) =>
    createSessionDetail(
      prisma,
      createCatalogRepository(prisma),
      () => at,
    )(sessionId, viewer);
  const outcome = (work: Promise<unknown>) =>
    work.then(
      () => 'done',
      (error: Error) => error.message,
    );

  beforeEach(async () => {
    context = await startDatabaseTestContext();
    prisma = new PrismaClient({
      adapter: createPrismaAdapter(context.databaseUrl),
    });
    await applyDevelopmentFixtures(prisma, {
      fixtures,
      passwordHash: 'not-a-real-hash',
    });
    const lucia = await account('lucia@example.com');
    const camila = await account('camila.rojas@example.com');
    clientId = lucia.clientId!;
    client = {
      accountId: lucia.id,
      authenticationSessionId: randomUUID(),
      identity: { kind: 'client', clientId },
    };
    const branchIds = camila.staffMember!.branchAssignments.map(
      (assignment) => assignment.branchId,
    );
    assistant = {
      accountId: camila.id,
      authenticationSessionId: randomUUID(),
      identity: {
        kind: 'staff',
        staffMemberId: camila.staffMember!.id,
        role: 'assistant',
        branchIds,
      },
    };
    session = fixtures.sessions
      .filter(
        ({ branchId, startsAt }) =>
          branchIds.includes(branchId) &&
          boliviaDate(startsAt) > today &&
          boliviaDate(startsAt) < addCivilDays(today, 7),
      )
      .sort((one, other) => +one.startsAt - +other.startsAt)[0];
  });
  afterEach(async () => {
    await prisma?.$disconnect();
    await context?.stop();
  });

  it('shows a Client none and refuses every booking, while the team sees them all', async () => {
    const all = (await list(false)).length;
    expect(all).toBeGreaterThan(0);
    await setOpening(addCivilDays(today, 3));

    await expect(list(true)).resolves.toEqual([]);
    await expect(list(false)).resolves.toHaveLength(all);
    const unseen = await prisma.session.findFirstOrThrow({
      where: {
        bookings: { none: { clientId } },
        waitlistEntries: { none: { clientId } },
      },
      select: { id: true },
    });
    await expect(detail(clientId, unseen.id)).resolves.toBeNull();
    await expect(detail(null, unseen.id)).resolves.not.toBeNull();

    const commands = new PrismaBookingCommands(prisma, () => new Date());
    const byTeam = { sessionId: session.id, clientId };
    await expect(
      outcome(commands.create({ sessionId: session.id }, client)),
    ).resolves.toBe(closed);
    await expect(outcome(commands.create(byTeam, assistant))).resolves.toBe(
      closed,
    );
    await expect(
      outcome(commands.joinWaitlist({ sessionId: session.id }, client)),
    ).resolves.toBe(closed);
    await expect(
      outcome(commands.joinWaitlist(byTeam, assistant)),
    ).resolves.toBe(closed);
  });

  it('opens at midnight in Bolivia of the opening day, by itself', async () => {
    const opening = addCivilDays(today, 1);
    await setOpening(opening);
    const midnight = boliviaInstant(opening, 0);
    const before = new Date(midnight.getTime() - 1);

    await expect(list(true, before)).resolves.toEqual([]);
    expect((await list(true, midnight)).length).toBeGreaterThan(0);
    await expect(
      detail(clientId, session.id, midnight),
    ).resolves.not.toBeNull();
    const settings = createPrismaStudioSettings(prisma, { now: () => before });
    await expect(settings.rules()).resolves.toMatchObject({
      bookingOpen: false,
    });
    await expect(
      createPrismaStudioSettings(prisma, { now: () => midnight }).rules(),
    ).resolves.toMatchObject({ bookingOpen: true });
  });

  it('stays closed while it has no opening date, and open once it had arrived', async () => {
    const all = (await list(false)).length;
    const day = (days: number) => addCivilDays(today, days);
    const visible = () => list(true).then(({ length }) => length);

    // Owner, 2026-12-26: without a day the studio is not open yet.
    await setOpening(null);
    await expect(visible()).resolves.toBe(0);
    await setOpening(day(-1));
    await expect(visible()).resolves.toBe(all);
    // A day in the past by mistake never opened the studio.
    await setOpening(day(3));
    await expect(visible()).resolves.toBe(0);

    await setOpening(day(-2), boliviaInstant(day(-9), 0));
    await setOpening(day(5));
    await expect(visible()).resolves.toBe(all);
    // Nor does taking the day away close a studio that opened.
    await setOpening(null);
    await expect(visible()).resolves.toBe(all);
  });

  it('stays open once the opening was brought forward to the same day', async () => {
    const day = (days: number) => addCivilDays(today, days);
    const midday = (days: number) => boliviaInstant(day(days), 12 * 60);
    await setOpening(day(3), midday(-2));
    await setOpening(day(-1), midday(-1));
    await setOpening(day(5));

    expect((await list(true)).length).toBeGreaterThan(0);
  });

  it('hides again a class whose booking she cancelled, and promotes nobody', async () => {
    await prisma.subscription.updateMany({
      where: { clientId },
      data: { remainingClassAllowance: 8 },
    });
    const commands = new PrismaBookingCommands(prisma, () => new Date());
    const { id } = await commands.create({ sessionId: session.id }, client);
    await commands.cancel({ bookingId: id }, client);
    await prisma.waitlistEntry.create({
      data: {
        sessionId: session.id,
        clientId,
        joinedByAccountId: client.accountId,
      },
    });
    const promote = () =>
      prisma.$transaction((transaction) =>
        promoteWaitlistInTransaction(transaction, session.id, {
          now: () => new Date(),
          recordNotification,
        }),
      );
    await setOpening(addCivilDays(today, 3));

    await expect(promote()).resolves.toEqual([]);
    await expect(detail(clientId)).resolves.not.toBeNull();
    await prisma.waitlistEntry.updateMany({
      where: { clientId },
      data: {
        closedAt: new Date(),
        closureReason: 'LEFT',
        closedByAccountId: client.accountId,
      },
    });
    await expect(detail(clientId)).resolves.toBeNull();
  });

  it('refuses to move a booking to another class', async () => {
    await prisma.subscription.updateMany({
      where: { clientId },
      data: { remainingClassAllowance: 8 },
    });
    // Two classes of one week, whatever day the suite runs.
    const weekOf = ({ startsAt }: { startsAt: Date }) =>
      +boliviaWeek(startsAt).startsOn;
    const laterThan = (one: (typeof fixtures.sessions)[number]) =>
      fixtures.sessions.find(
        (other) => other.startsAt > one.endsAt && weekOf(other) === weekOf(one),
      );
    const booked = fixtures.sessions.find(
      (one) =>
        boliviaDate(one.startsAt) > today &&
        boliviaDate(one.startsAt) < addCivilDays(today, 7) &&
        laterThan(one) !== undefined,
    )!;
    const target = laterThan(booked)!;
    const commands = new PrismaBookingCommands(
      prisma,
      // An hour before, when a class may be changed for another.
      () => new Date(booked.startsAt.getTime() - 60 * 60_000),
    );
    const booking = await commands.create({ sessionId: booked.id }, client);
    await setOpening(addCivilDays(boliviaDate(booked.startsAt), 3));

    await expect(
      outcome(
        commands.reschedule(
          { bookingId: booking.id, targetSessionId: target.id },
          client,
        ),
      ),
    ).resolves.toBe(closed);
  });

  it('still opens a class she has already booked', async () => {
    await prisma.subscription.updateMany({
      where: { clientId },
      data: { remainingClassAllowance: 8 },
    });
    await new PrismaBookingCommands(prisma, () => new Date()).create(
      { sessionId: session.id },
      client,
    );
    await setOpening(addCivilDays(today, 3));

    await expect(detail(clientId)).resolves.not.toBeNull();
  });
});
