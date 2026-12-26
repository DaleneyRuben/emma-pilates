import { randomUUID } from 'node:crypto';
import { createPrismaCourtesyAccess } from '../../src/booking/payments/prisma-courtesy-access';
import { createBookingAnnouncement } from '../../src/booking/studio-settings/booking-announcement';
import {
  createPrismaStudioSettings,
  readCurrentStudioSettings,
} from '../../src/booking/studio-settings/prisma-studio-settings';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import { boliviaInstant } from '../../src/time/bolivia-time';
import {
  fixtures,
  plan,
  startPaymentWorld,
  type PaymentWorld,
} from './payment-lifecycle-test-support';

const at = (day: string) => new Date(`${day}T15:00:00.000Z`);
const civil = (day: string) => new Date(`${day}T00:00:00.000Z`);
const opening = '2026-10-12';
const centro = fixtures.branches.find((branch) => branch.name === 'Centro')!;
const told = {
  title: 'Ya puedes reservar tu primera clase',
  message: 'Abrimos el lun 12 oct. Elige tu horario.',
};

// Owner, 2026-12-23 (booking ADR-0022): one Administrator opens booking and
// tells everybody who bought, once.
describe('announcing that booking is open', () => {
  let world: PaymentWorld;

  beforeEach(async () => {
    world = await startPaymentWorld();
    await setOpening(opening, '2026-09-21');
  });
  afterEach(async () => {
    await world?.stop();
  });

  const administrator = () => world.staffPrincipal('paola.mendoza@example.com');
  const announcement = (day = '2026-10-08') =>
    createBookingAnnouncement(world.prisma, {
      now: () => at(day),
      recordNotification,
    });
  const setOpening = async (
    openingDate: string | null,
    day: string,
    bookingWindowDays?: number,
  ) => {
    const current = await readCurrentStudioSettings(world.prisma);
    return createPrismaStudioSettings(world.prisma, {
      now: () => at(day),
    }).update(
      {
        expectedVersion: current.version,
        values: {
          minimumBookings: current.minimumBookings === 2 ? 3 : 2,
          taxRatePercent: current.taxRatePercent,
          renewalTargetMonths1To6Percent:
            current.renewalTargetMonths1To6Percent,
          renewalTargetMonths7To12Percent:
            current.renewalTargetMonths7To12Percent,
          renewalTargetFromMonth13Percent:
            current.renewalTargetFromMonth13Percent,
          openingDate,
          ...(bookingWindowDays === undefined ? {} : { bookingWindowDays }),
        },
      },
      await administrator(),
    );
  };
  const isOpen = async (day = '2026-10-08') =>
    (
      await createPrismaStudioSettings(world.prisma, {
        now: () => at(day),
      }).rules()
    ).bookingOpen;
  const classOn = (day: string, minute = 8 * 60) => {
    const startsAt = boliviaInstant(civil(day), minute);
    const base = fixtures.sessions[0];
    return world.prisma.session.create({
      data: {
        branchId: centro.id,
        classTypeId: base.classTypeId,
        trainerStaffMemberId: base.trainerStaffMemberId,
        capacity: 8,
        startsAt,
        endsAt: new Date(startsAt.getTime() + 50 * 60_000),
      },
    });
  };
  const cash = async (name: string, startsOn = opening) => {
    const buyer = await world.newClient(name);
    await world.commands(at('2026-09-22')).recordCashPayment(
      {
        clientId: buyer.clientId,
        planId: plan.id,
        branchId: centro.id,
        startsOn,
      },
      await world.staffPrincipal('camila.rojas@example.com'),
      randomUUID(),
    );
    return buyer;
  };
  const withPhone = (accountId: string) =>
    world.prisma.accountDevice.create({
      data: {
        accountId,
        installationIdDigest: Buffer.from(
          randomUUID().replaceAll('-', '').repeat(2),
          'hex',
        ),
        expoPushToken: `ExponentPushToken[${randomUUID()}]`,
        platform: 'IOS',
        sessions: {
          create: {
            accountId,
            surface: 'MOBILE',
            createdAt: at('2026-10-01'),
            lastMeaningfulActivityAt: at('2026-10-01'),
            credentialDigest: Buffer.from(
              randomUUID().replaceAll('-', '').repeat(2),
              'hex',
            ),
            idleExpiresAt: at('2026-11-15'),
            absoluteExpiresAt: at('2026-11-15'),
          },
        },
      },
    });
  const notices = () =>
    world.prisma.notification.findMany({
      where: { type: 'booking_opened' },
      select: { accountId: true, title: true, message: true },
    });
  const noticeOf = ({ accountId }: { accountId: string }) =>
    world.prisma.notification.findFirstOrThrow({
      where: { type: 'booking_opened', accountId },
      select: { title: true, message: true, destinationType: true },
    });
  const codeOf = (work: Promise<unknown>) =>
    work.then(
      () => 'done',
      (error: Error & { code?: string }) => error.code ?? error.message,
    );

  it('opens booking and tells each buyer once, naming who gets no phone notice', async () => {
    const paula = await cash('Paula');
    const carla = await cash('Carla');
    const curious = await world.newClient('Sin plan');
    await withPhone(paula.accountId);
    const { firstWeekClasses } = await announcement().read(
      await administrator(),
    );
    await classOn(opening);
    await classOn('2026-10-18', 23 * 60);
    await classOn('2026-10-19', 0);

    const before = await announcement().read(await administrator());
    expect(before).toMatchObject({
      openingDate: opening,
      announcedAt: null,
      firstWeekClasses: firstWeekClasses + 2,
      buyers: 2,
      withoutNotices: [{ clientId: carla.clientId, name: 'Carla' }],
    });
    await expect(isOpen()).resolves.toBe(false);

    const after = await announcement().announce(await administrator());

    expect(after).toEqual({ ...before, announcedAt: at('2026-10-08') });
    await expect(isOpen()).resolves.toBe(true);
    const sent = await notices();
    expect(sent.map(({ accountId }) => accountId).sort()).toEqual(
      [paula.accountId, carla.accountId].sort(),
    );
    expect(sent[0]).toMatchObject(told);
    expect(sent.map(({ accountId }) => accountId)).not.toContain(
      curious.accountId,
    );
    await expect(
      world.prisma.auditRecord.findMany({
        where: { actionCode: 'studio_settings.booking_announced' },
        select: { actorAccountId: true, metadata: true },
      }),
    ).resolves.toEqual([
      {
        actorAccountId: (await administrator()).accountId,
        metadata: { version: 3, openingDate: opening, clientsNotified: 2 },
      },
    ]);
  });

  // Owner, 2026-12-23: seven days count today, so on the 8th the 14th is the
  // last day anybody books.
  it('gives her own date to who cannot book yet', async () => {
    const today = await cash('Reserva hoy', '2026-10-14');
    const tomorrow = await cash('Reserva mañana', '2026-10-15');
    const both = await cash('Con acceso y plan', '2026-10-15');
    await createPrismaCourtesyAccess(world.prisma, {
      now: () => at('2026-10-01'),
      recordNotification,
    }).grant(
      { clientId: both.clientId, endsOn: civil('2026-10-13') },
      await administrator(),
      randomUUID(),
    );
    await classOn(opening);

    await expect(
      announcement().announce(await administrator()),
    ).resolves.toMatchObject({ buyers: 3 });

    const canBook = { ...told, destinationType: 'booking' };
    await expect(noticeOf(today)).resolves.toEqual(canBook);
    await expect(noticeOf(both)).resolves.toEqual(canBook);
    await expect(noticeOf(tomorrow)).resolves.toEqual({
      title: 'Podrás reservar desde el vie 9 oct',
      message: 'Abrimos el lun 12 oct. Tu plan empieza el jue 15 oct.',
      destinationType: 'subscription',
    });
  });

  it('counts that date with the days to book in advance the studio set', async () => {
    await setOpening(opening, '2026-09-22', 8);
    const buyer = await cash('Con ocho días', '2026-10-15');
    await classOn(opening);
    await announcement().announce(await administrator());

    await expect(noticeOf(buyer)).resolves.toMatchObject(told);
  });

  it('is sent once when two administrators press at the same time, or one again', async () => {
    await cash('Paula');
    await classOn(opening);
    const { version } = await readCurrentStudioSettings(world.prisma);
    const actor = await administrator();

    const [one, other] = await Promise.all([
      announcement().announce(actor),
      announcement().announce(actor),
    ]);
    const again = await announcement('2026-10-09').announce(actor);

    expect(one.announcedAt).toEqual(at('2026-10-08'));
    expect(other).toEqual(one);
    expect(again.announcedAt).toEqual(at('2026-10-08'));
    await expect(notices()).resolves.toHaveLength(1);
    await expect(
      readCurrentStudioSettings(world.prisma),
    ).resolves.toMatchObject({ version: version + 1 });
  });

  it('stays announced when a rule or the opening day changes afterwards', async () => {
    const paula = await cash('Paula');
    await classOn(opening);
    await announcement().announce(await administrator());

    await setOpening(opening, '2026-10-08');
    await expect(isOpen()).resolves.toBe(true);
    await setOpening('2026-10-26', '2026-10-09');

    await expect(isOpen('2026-10-09')).resolves.toBe(true);
    await expect(
      announcement('2026-10-09').announce(await administrator()),
    ).resolves.toMatchObject({
      openingDate: '2026-10-26',
      announcedAt: at('2026-10-08'),
      buyers: 1,
    });
    await expect(notices()).resolves.toHaveLength(1);
    await expect(
      world.prisma.subscription.findFirstOrThrow({
        where: { clientId: paula.clientId },
      }),
    ).resolves.toMatchObject({ startsOn: civil('2026-10-26') });
  });

  it('is never lost to a rule saved at the same moment', async () => {
    await classOn(opening);
    const [, saved] = await Promise.all([
      announcement().announce(await administrator()),
      codeOf(setOpening(opening, '2026-10-08')),
    ]);

    expect(['done', 'studio_settings_version_conflict']).toContain(saved);
    await expect(isOpen()).resolves.toBe(true);
  });

  it('leaves out a transfer in review, a voided sale and a Plan already running', async () => {
    const inReview = await world.newClient('En revisión');
    const intent = await world
      .commands(at('2026-09-24'))
      .createPurchaseIntent(
        { planId: plan.id, startsOn: opening },
        inReview,
        randomUUID(),
      );
    const receipt = await world.readyReceipt(inReview.accountId);
    await world
      .commands(at('2026-09-24'))
      .attachReceipt(
        { purchaseIntentId: intent.id, imageAssetId: receipt.id },
        inReview,
        randomUUID(),
      );
    await world
      .commands(at('2026-09-24'))
      .submitTransfer({ purchaseIntentId: intent.id }, inReview, randomUUID());
    const voided = await cash('Anulada');
    await world.prisma.subscription.updateMany({
      where: { clientId: voided.clientId },
      data: { endedByVoid: true },
    });
    await classOn(opening);

    await expect(
      announcement().announce(await administrator()),
    ).resolves.toMatchObject({ buyers: 0, withoutNotices: [] });
    await expect(notices()).resolves.toEqual([]);
  });

  it('says nothing and refuses without classes, without a day, or once the day arrived', async () => {
    const actor = await administrator();
    const nothing = {
      openingDate: null,
      announcedAt: null,
      firstWeekClasses: 0,
      buyers: 0,
      withoutNotices: [],
    };
    await world.prisma.session.updateMany({
      data: {
        state: 'CANCELLED',
        cancelledAt: at('2026-10-01'),
        cancelledByAccountId: actor.accountId,
        cancellationCause: 'SCHEDULE_CHANGED',
      },
    });
    await expect(announcement().read(actor)).resolves.toMatchObject({
      openingDate: opening,
      firstWeekClasses: 0,
    });
    await expect(codeOf(announcement().announce(actor))).resolves.toBe(
      'no_classes_in_first_week',
    );
    await classOn(opening);

    // The last instant of the day before, and the first of the day itself.
    const midnight = boliviaInstant(civil(opening), 0);
    const moment = (now: Date) =>
      createBookingAnnouncement(world.prisma, {
        now: () => now,
        recordNotification,
      });
    await expect(
      moment(new Date(midnight.getTime() - 1)).read(actor),
    ).resolves.toMatchObject({ openingDate: opening, firstWeekClasses: 1 });
    await expect(moment(midnight).read(actor)).resolves.toEqual(nothing);
    await expect(codeOf(moment(midnight).announce(actor))).resolves.toBe(
      'booking_already_open',
    );
    await setOpening(null, '2026-10-08');
    await expect(announcement().read(actor)).resolves.toEqual(nothing);
    await expect(codeOf(announcement().announce(actor))).resolves.toBe(
      'booking_already_open',
    );
    await expect(notices()).resolves.toEqual([]);
  });

  it.each(['coordinator', 'assistant', 'trainer', 'nutritionist', 'client'])(
    'is refused to a %s, to see and to send',
    async (role) => {
      await cash('Paula');
      await classOn(opening);
      const paola = await administrator();
      const actor = {
        ...paola,
        identity:
          role === 'client'
            ? { kind: 'client' as const, clientId: randomUUID() }
            : { ...paola.identity, role: role as 'coordinator' },
      };

      await expect(codeOf(announcement().read(actor))).resolves.toBe(
        'administration_access_denied',
      );
      await expect(codeOf(announcement().announce(actor))).resolves.toBe(
        'administration_access_denied',
      );
      await expect(isOpen()).resolves.toBe(false);
      await expect(notices()).resolves.toEqual([]);
    },
  );

  it('tells a whole presale in one press', async () => {
    for (let index = 0; index < 60; index += 1)
      await cash(`Compradora ${index}`);
    await classOn(opening);

    await expect(
      announcement().announce(await administrator()),
    ).resolves.toMatchObject({ buyers: 60 });
    await expect(notices()).resolves.toHaveLength(60);
  });
});
