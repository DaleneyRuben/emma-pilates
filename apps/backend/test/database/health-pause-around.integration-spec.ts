import { randomUUID } from 'node:crypto';
import { createAssistantClientOperations } from '../../src/booking/assistant/assistant-operations';
import { createPrismaAdministratorClients } from '../../src/booking/clients/prisma-administrator-clients';
import { boliviaDate } from '../../src/time/bolivia-time';
import { createPersonalDataSteps } from '../../src/booking/account-closure/closure-personal-data-steps';
import { clientSubscriptionFreezeReads } from '../../src/booking/client/client-subscription-freeze-reads';
import { createPrismaContactAlerts } from '../../src/booking/first-90-days/prisma-contact-alerts';
import { createFirst90DaysJob } from '../../src/booking/first-90-days/prisma-first-90-days';
import { createFreezeReads } from '../../src/booking/payments/prisma-freeze-reads';
import { createPrismaVoidPayment } from '../../src/booking/payments/prisma-void-payment';
import { createFounderMembershipJob } from '../../src/booking/payments/founder-membership-job';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import { createSubscriptionReminderJob } from '../../src/notifications/subscription-reminder-job';
import {
  at,
  day,
  pauseCodeOf,
  startHealthPauseWorld,
  today,
  type HealthPauseWorld,
} from './health-pause-test-support';
import { plan as eightClasses } from './payment-lifecycle-test-support';

describe('what the rest of the studio does with a health pause', () => {
  let world: HealthPauseWorld;

  beforeAll(async () => {
    world = await startHealthPauseWorld();
  });
  afterAll(async () => {
    await world?.stop();
  });

  const pausedClient = async (name: string) => {
    const client = await world.newClient(name);
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-11-29');
    const { id } = await world.grant(
      client.clientId,
      '2026-09-21',
      '2026-09-30',
      { note: 'Reposo absoluto' },
    );
    return { client, plan, id };
  };

  it('reads to 1.6.0 as an approved Freeze, and says nothing of her health', async () => {
    const { client, plan, id } = await pausedClient('Mi plan');
    const freezeAt = (now: Date) =>
      clientSubscriptionFreezeReads(world.prisma, () => now).readFreeze(
        plan.id,
      );

    await expect(freezeAt(today)).resolves.toEqual({
      id,
      state: 'approved',
      startsOn: '2026-09-21',
      endsOn: '2026-09-30',
    });
    await expect(freezeAt(at('2026-10-01'))).resolves.toBeNull();

    const desk = createAssistantClientOperations({
      prisma: world.prisma,
      payments: world.commands(today),
      now: () => today,
    });
    const overview = await desk.overview(
      { clientId: client.clientId },
      world.assistant,
    );
    expect(overview.subscription).toMatchObject({
      freeze: { state: 'approved', endsOn: '2026-09-30' },
      canRequestFreeze: false,
    });
    const found = await desk.search({ query: 'Mi plan' }, world.assistant);
    expect(found).toEqual([
      expect.objectContaining({ pausedUntil: '2026-09-30' }),
    ]);
    expect(JSON.stringify([overview, found])).not.toMatch(
      /salud|health|Reposo/i,
    );
  });

  it('says to the client list and the file whether a pause runs or comes', async () => {
    const health = await pausedClient('Listada salud');
    const normal = await world.newClient('Listada normal');
    const plan = await world.sell(normal.clientId, '2026-09-01', '2026-11-29');
    await world.freeze(plan, 'APPROVED', '2026-10-05', '2026-10-09');
    const clients = createPrismaAdministratorClients(world.prisma);
    const pauseOf = async (query: string, now: Date) =>
      (
        await clients.list({
          page: 1,
          pageSize: 20,
          query,
          today: boliviaDate(now),
          now,
        })
      ).items.map((item) => item.planPause);

    const running = {
      startsOn: day('2026-09-21'),
      endsOn: day('2026-09-30'),
      running: true,
    };
    await expect(pauseOf('Listada salud', today)).resolves.toEqual([running]);
    await expect(
      clients.readPlanPause(health.client.clientId, boliviaDate(today)),
    ).resolves.toEqual(running);
    await expect(pauseOf('Listada normal', today)).resolves.toEqual([
      {
        startsOn: day('2026-10-05'),
        endsOn: day('2026-10-09'),
        running: false,
      },
    ]);
    await expect(pauseOf('Listada', at('2026-10-10'))).resolves.toEqual([
      null,
      null,
    ]);
  });

  it('is one more decided row of «Pausas», without the note', async () => {
    const { client, id } = await pausedClient('En la lista');
    const reads = createFreezeReads(world.prisma);
    const row = {
      id,
      kind: 'health',
      clientId: client.clientId,
      state: 'approved',
      reason: 'Por salud',
      planEndsOn: '2026-11-29',
      planEndsOnAfter: '2026-12-09',
      decidedByName: 'Paola Mendoza',
    };

    const decided = await reads.listDecidedFreezes(world.coordinator);
    expect(decided.find((item) => item.id === id)).toMatchObject(row);
    await expect(
      reads.readFreezeReview({ freezeId: id }, world.administrator),
    ).resolves.toMatchObject(row);
    expect(JSON.stringify(decided)).not.toContain('Reposo');
    await expect(reads.listDecidedFreezes(world.assistant)).rejects.toThrow();
  });

  it('keeps her off «Para contactar», and out of the first-days messages', async () => {
    const client = await world.newClient('No la llamen');
    await world.sell(client.clientId, '2026-09-01', '2026-11-29');
    const run = (now: Date) =>
      createFirst90DaysJob(
        world.prisma,
        () => now,
        recordNotification,
      ).execute();
    const open = async (now: Date) =>
      (
        await createPrismaContactAlerts(world.prisma, () => now).findOpen(
          client.clientId,
        )
      ).map((alert) => alert.reason);
    const messages = () =>
      world.prisma.lifecycleMessage.count({
        where: { clientId: client.clientId },
      });

    await run(at('2026-09-09'));
    await expect(open(at('2026-09-09'))).resolves.toEqual([
      'no_booking_7_days',
    ]);
    const before = await messages();
    await world.grant(client.clientId, '2026-09-10', '2026-09-30', {
      now: at('2026-09-10'),
    });

    await run(at('2026-09-20'));
    await expect(open(at('2026-09-20'))).resolves.toEqual([]);
    await expect(messages()).resolves.toBe(before);

    // The day she is back, nine days of hers have gone by, not thirty.
    await run(at('2026-10-01'));
    await expect(open(at('2026-10-01'))).resolves.toEqual([
      'no_booking_7_days',
    ]);
    await expect(messages()).resolves.toBe(before);
  });

  it('reminds her again that her plan ends, once for the new end', async () => {
    const client = await world.newClient('Por vencer');
    await world.sell(client.clientId, '2026-09-01', '2026-09-23');
    const run = (now: Date) =>
      createSubscriptionReminderJob(
        world.prisma,
        () => now,
        recordNotification,
      ).execute();
    const reminders = () =>
      world.prisma.notification.count({
        where: { accountId: client.accountId, type: 'subscription_expiring' },
      });

    await run(today);
    await expect(reminders()).resolves.toBe(1);
    await world.grant(client.clientId, '2026-09-21', '2026-09-30');
    await run(at('2026-09-29'));
    await expect(reminders()).resolves.toBe(1);
    await run(at('2026-10-01'));
    await run(at('2026-10-02'));
    await expect(reminders()).resolves.toBe(2);
  });

  describe('a founder', () => {
    const founder = async (name: string, number: number) => {
      const client = await world.newClient(name);
      await world.sell(client.clientId, '2026-08-01', '2026-08-30');
      const place = await world.prisma.founderMembership.create({
        data: {
          clientId: client.clientId,
          number,
          since: at('2026-08-01'),
        },
      });
      const status = async () =>
        (
          await world.prisma.founderMembership.findUniqueOrThrow({
            where: { id: place.id },
          })
        ).status;
      return { client, status };
    };
    const nightly = (now: Date) =>
      createFounderMembershipJob(
        world.prisma,
        () => now,
        recordNotification,
      ).execute();

    it('recovers the place the gap took before the pause was granted', async () => {
      const { client, status } = await founder('Fundadora', 38);
      await nightly(at('2026-09-20'));
      await expect(status()).resolves.toBe('LOST');

      await expect(
        world.pauses(today).previewGrant(
          {
            clientId: client.clientId,
            startsOn: day('2026-08-20'),
            endsOn: day('2026-09-25'),
          },
          world.coordinator,
        ),
      ).resolves.toMatchObject({ recoversFounderPlace: true });
      await world.grant(client.clientId, '2026-08-20', '2026-09-25');

      await expect(status()).resolves.toBe('ACTIVE');
      await expect(
        world.prisma.notification.findMany({
          where: {
            accountId: client.accountId,
            type: 'founder_membership_recovered',
          },
          select: { title: true, message: true },
        }),
      ).resolves.toEqual([
        {
          title: 'Recuperaste tu 15 % de descuento',
          message: 'Vale desde tu próxima compra.',
        },
      ]);
      await nightly(at('2026-09-22'));
      await expect(status()).resolves.toBe('ACTIVE');
    });

    it('recovers it also when she bought again meanwhile', async () => {
      const { client, status } = await founder('Compró otra vez', 39);
      await nightly(at('2026-09-20'));
      await world.sell(client.clientId, '2026-09-21', '2026-10-20');

      await world.grant(client.clientId, '2026-08-20', '2026-09-25');

      await expect(status()).resolves.toBe('ACTIVE');
      await nightly(at('2026-10-20'));
      await expect(status()).resolves.toBe('ACTIVE');
    });

    it('recovers the place a late purchase took', async () => {
      const { client, status } = await founder('Compró tarde', 41);
      const branch = await world.prisma.branch.findFirstOrThrow();
      await world.commands(at('2026-09-02')).recordCashPayment(
        {
          clientId: client.clientId,
          planId: eightClasses.id,
          startsOn: '2026-09-18',
          branchId: branch.id,
        },
        world.administrator,
        randomUUID(),
      );
      await expect(status()).resolves.toBe('LOST');

      await world.grant(client.clientId, '2026-08-20', '2026-09-25');

      await expect(status()).resolves.toBe('ACTIVE');
    });

    it('stays without it when the pause is on a plan after the gap', async () => {
      const { client, status } = await founder('Hueco propio', 40);
      await nightly(at('2026-09-20'));
      await world.sell(client.clientId, '2026-09-21', '2026-10-20');

      await world.grant(client.clientId, '2026-09-25', '2026-09-30');

      await expect(status()).resolves.toBe('LOST');
    });
  });

  it('ends with the plan when its sale is voided', async () => {
    const { client, plan, id } = await pausedClient('Anulada');
    const later = await world.grant(
      client.clientId,
      '2026-10-10',
      '2026-10-12',
    );

    await createPrismaVoidPayment(world.prisma).voidPayment({
      paymentId: plan.paymentId!,
      reason: 'Error',
      actor: {
        accountId: world.administrator.accountId,
        role: 'ADMINISTRATOR',
        impersonationId: null,
      },
      now: at('2026-09-25'),
    });

    await expect(
      world.prisma.healthPause.findMany({
        where: { id: { in: [id, later.id] } },
        orderBy: { startsOn: 'asc' },
        select: { endsOn: true, deletedAt: true },
      }),
    ).resolves.toEqual([
      { endsOn: day('2026-09-24'), deletedAt: null },
      { endsOn: day('2026-10-12'), deletedAt: at('2026-09-25') },
    ]);
    await world.sell(client.clientId, '2026-09-25', '2026-10-24');
    await expect(
      pauseCodeOf(
        world.grant(client.clientId, '2026-09-26', '2026-09-30', {
          now: at('2026-09-25'),
        }),
      ),
    ).resolves.toBe('resolved');
  });

  it('loses its note when she closes her account', async () => {
    const { client, id } = await pausedClient('Cierra su cuenta');
    await world.prisma.$transaction((transaction) =>
      createPersonalDataSteps(transaction).removeClient({
        clientId: client.clientId,
        occurredAt: today,
      }),
    );
    await expect(
      world.prisma.healthPause.findUniqueOrThrow({
        where: { id },
        select: { note: true },
      }),
    ).resolves.toEqual({ note: null });
  });

  it('refuses a normal pause until she is back', async () => {
    const { client, plan } = await pausedClient('Pide la normal');
    const request = (now: Date, startsOn: string, endsOn: string) =>
      world
        .commands(now)
        .requestFreeze(
          { subscriptionId: plan.id, startsOn, endsOn, reason: 'Viaje' },
          client,
        );
    await expect(
      request(today, '2026-10-05', '2026-10-08'),
    ).rejects.toMatchObject({ code: 'freeze_not_allowed' });
    await expect(
      request(at('2026-10-01'), '2026-10-05', '2026-10-08'),
    ).resolves.toMatchObject({ state: 'requested' });
  });
});
