import { randomUUID } from 'node:crypto';
import { createPrismaEvaluationCommands } from '../../src/booking/evaluations/prisma-evaluation-commands';
import { createPrismaSessionMaterializer } from '../../src/booking/sessions/prisma-session-materializer';
import { createPrismaAccountDevices } from '../../src/notifications/devices/prisma-account-devices';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import type { AuthenticatedPrincipal } from '../../src/system-identity/authentication/resolve-authenticated-principal';
import { boliviaInstant } from '../../src/time/bolivia-time';
import {
  closureCodeOf,
  startCloseDaysWorld,
  type CloseDaysWorld,
} from './close-days-test-support';
import { day, today } from './health-pause-test-support';

const title = 'Cerramos del lun 5 oct al mié 7 oct';

describe('what closing some days does to the agenda', () => {
  let world: CloseDaysWorld;

  beforeEach(async () => {
    world = await startCloseDaysWorld();
  });
  afterEach(async () => {
    await world?.stop();
  });

  const inside = () => ({
    gte: boliviaInstant(day('2026-10-05'), 0),
    lt: boliviaInstant(day('2026-10-08'), 0),
  });
  const booked = async (name: string, ...on: string[]) => {
    const client = await world.newClient(name);
    const plan = await world.sell(client.clientId, '2026-09-10', '2026-10-20');
    for (const date of on) await world.book(plan, date);
    return { ...client, plan };
  };
  const close = () => world.close('2026-10-05', '2026-10-07');

  it('cancels only that Branch and those days, and gives the classes back', async () => {
    const { prisma } = world;
    const client = await booked('Dos clases', '2026-10-05', '2026-10-07');
    await world.book(client.plan, '2026-10-08');
    const before = await world
      .closures()
      .preview(world.closing('2026-10-05', '2026-10-07'), world.administrator);
    const result = await close();
    expect(result).toMatchObject({
      startsOn: '2026-10-05',
      endsOn: '2026-10-07',
      cancelledClasses: before.classes,
      returnedBookings: before.bookings,
      cancelledEvaluations: before.evaluations,
      daysAdded: 3,
      plansGainingDays: before.plansGainingDays,
    });
    await expect(
      prisma.session.count({
        where: {
          branchId: world.branchId,
          state: 'SCHEDULED',
          startsAt: inside(),
        },
      }),
    ).resolves.toBe(0);
    await expect(
      prisma.session.count({
        where: {
          branchId: { not: world.branchId },
          state: 'CANCELLED',
          startsAt: inside(),
        },
      }),
    ).resolves.toBe(0);
    const plan = await prisma.subscription.findUniqueOrThrow({
      where: { id: client.plan.id },
    });
    expect(plan.remainingClassAllowance).toBe(7);
    await expect(
      prisma.booking.count({
        where: { clientId: client.clientId, state: 'BOOKED' },
      }),
    ).resolves.toBe(1);
  });

  it('sends each Client one notice, and none for each class', async () => {
    const two = await booked('Dos', '2026-10-05', '2026-10-07');
    const none = await booked('Ninguna');
    const waiting = await world.newClient('En espera');
    const session = await world.session('2026-10-06');
    await world.prisma.waitlistEntry.create({
      data: {
        sessionId: session.id,
        clientId: waiting.clientId,
        joinedByAccountId: waiting.accountId,
        joinedAt: day('2026-09-20'),
      },
    });
    const result = await close();
    await expect(world.textsOf(two.accountId)).resolves.toEqual([
      `studio_closed: ${title}. Por bloqueos. Tus 2 clases y 3 días volvieron a tu plan.`,
    ]);
    await expect(world.textsOf(none.accountId)).resolves.toEqual([
      `studio_closed: ${title}. Por bloqueos. Tu plan gana 3 días.`,
    ]);
    await expect(world.textsOf(waiting.accountId)).resolves.toEqual([
      `studio_closed: ${title}. Por bloqueos. Estabas en la lista de espera.`,
    ]);
    await expect(
      world.prisma.notification.count({ where: { type: 'session_cancelled' } }),
    ).resolves.toBe(0);
    const trainers = await world.prisma.notification.groupBy({
      by: ['accountId'],
      where: {
        type: 'studio_closed',
        destinationType: 'trainer_schedule',
      },
      _count: true,
    });
    expect(trainers.length).toBeGreaterThan(0);
    expect(trainers.every(({ _count }) => _count === 1)).toBe(true);
    // None of them has a phone the notice can reach; classes come first.
    const unreached = result.unreachedClients.map(({ clientId }) => clientId);
    expect(unreached).toEqual(
      expect.arrayContaining([two.clientId, none.clientId, waiting.clientId]),
    );
    expect(unreached.indexOf(two.clientId)).toBeLessThan(
      unreached.indexOf(none.clientId),
    );
    expect(
      result.unreachedClients.find(({ clientId }) => clientId === two.clientId)
        ?.message,
    ).toBe(
      `${title}. Por bloqueos. Tus 2 clases y 3 días volvieron a tu plan.`,
    );
  });

  it('leaves out of the WhatsApp list whoever has the app with notices on', async () => {
    const client = await booked('Con avisos', '2026-10-05');
    const authenticationSessionId = randomUUID();
    const expiresAt = day('2027-01-01');
    await world.prisma.authenticationSession.create({
      data: {
        id: authenticationSessionId,
        accountId: client.accountId,
        surface: 'MOBILE',
        credentialDigest: Buffer.from(randomUUID()),
        createdAt: day('2026-09-01'),
        lastMeaningfulActivityAt: day('2026-09-01'),
        idleExpiresAt: expiresAt,
        absoluteExpiresAt: expiresAt,
      },
    });
    await createPrismaAccountDevices(
      world.prisma,
      () => today,
    ).registerCurrentDevice({
      accountId: client.accountId,
      authenticationSessionId,
      installationId: randomUUID(),
      expoPushToken: `ExponentPushToken[${randomUUID()}]`,
      platform: 'android',
    });
    const { unreachedClients } = await close();
    expect(unreachedClients.map(({ clientId }) => clientId)).not.toContain(
      client.clientId,
    );
  });

  it('cancels an Evaluation with its own notice, and closes the free slots', async () => {
    const { prisma } = world;
    const client = await booked('Clase y evaluación', '2026-10-05');
    const nutritionist = await prisma.staffMember.findFirstOrThrow({
      where: { role: 'NUTRITIONIST', account: { isNot: null } },
      select: { id: true, account: { select: { id: true } } },
    });
    const idle = await prisma.staffMember.create({
      data: {
        name: 'Sin evaluaciones',
        role: 'NUTRITIONIST',
        account: { create: { email: `${randomUUID()}@example.com` } },
      },
      select: { account: { select: { id: true } } },
    });
    const block = await prisma.availabilityBlock.create({
      data: {
        nutritionistStaffMemberId: nutritionist.id,
        branchId: world.branchId,
        weekday: 2,
        startsAtLocal: new Date('1970-01-01T03:00:00.000Z'),
        endsAtLocal: new Date('1970-01-01T05:00:00.000Z'),
        effectiveFrom: day('2026-09-22'),
        createdByAccountId: world.administrator.accountId,
      },
    });
    const commands = createPrismaEvaluationCommands(prisma, {
      now: () => today,
      recordNotification,
    });
    await commands.materializeAvailability();
    const slots = await prisma.evaluationSlot.findMany({
      where: { availabilityBlockId: block.id, startsAt: inside() },
      orderBy: { startsAt: 'asc' },
      select: { id: true },
      take: 2,
    });
    const another = await booked('Otra evaluación');
    for (const [index, { id }] of slots.entries()) {
      const booker = index === 0 ? client : another;
      await prisma.evaluation.create({
        data: {
          clientId: booker.clientId,
          evaluationSlotId: id,
          subscriptionId: booker.plan.id,
          eligibilityMonth: day('2026-10-01'),
          createdAt: day('2026-09-20'),
          createdByAccountId: booker.accountId,
        },
      });
    }
    const hers = await prisma.evaluation.count({
      where: {
        state: 'BOOKED',
        slot: {
          branchId: world.branchId,
          nutritionistStaffMemberId: nutritionist.id,
          startsAt: inside(),
        },
      },
    });
    expect(hers).toBeGreaterThanOrEqual(2);
    const result = await close();
    // The Nutritionist is told once, with the count; one with none, nothing.
    await expect(world.textsOf(nutritionist.account!.id)).resolves.toEqual([
      `studio_closed: Tus ${hers} evaluaciones se cancelaron. ${title} por bloqueos.`,
    ]);
    await expect(world.textsOf(idle.account!.id)).resolves.toEqual([]);
    expect(result.cancelledEvaluations).toBeGreaterThanOrEqual(1);
    const texts = await world.textsOf(client.accountId);
    expect(texts).toHaveLength(2);
    expect(texts).toContain(
      `studio_closed: ${title}. Por bloqueos. Tu clase y 3 días volvieron a tu plan.`,
    );
    expect(texts.join()).toContain(
      'evaluation_cancelled_by_studio: Evaluación cancelada.',
    );
    expect(
      result.unreachedClients.find(
        ({ clientId }) => clientId === client.clientId,
      )?.message,
    ).toMatch(
      /volvieron a tu plan\. Evaluación cancelada\. El estudio canceló la del mar 6 oct, 03:00/u,
    );
    await commands.materializeAvailability();
    await expect(
      prisma.evaluationSlot.count({
        where: {
          branchId: world.branchId,
          state: 'PUBLISHED',
          startsAt: inside(),
        },
      }),
    ).resolves.toBe(0);
  });

  it('publishes no class on a closed day afterwards', async () => {
    const { prisma } = world;
    const source = await prisma.session.findFirstOrThrow({
      where: { branchId: world.branchId },
      select: { branchId: true, classTypeId: true, trainerStaffMemberId: true },
    });
    await close();
    const schedule = await prisma.sessionSchedule.create({
      data: {
        ...source,
        weekday: 2,
        startsAtLocal: new Date('1970-01-01T02:00:00.000Z'),
        durationMinutes: 30,
        capacity: 6,
        effectiveFrom: day('2026-09-22'),
      },
    });
    await createPrismaSessionMaterializer(prisma, {
      now: () => today,
    }).materializeSessions();
    const created = await prisma.session.findMany({
      where: { sessionScheduleId: schedule.id },
      select: { startsAt: true },
      orderBy: { startsAt: 'asc' },
    });
    const days = created.map(({ startsAt }) =>
      startsAt.toISOString().slice(0, 10),
    );
    expect(days).toContain('2026-09-29');
    expect(days).toContain('2026-10-13');
    expect(days).not.toContain('2026-10-06');
  });

  it('does nothing at all when something fails halfway', async () => {
    const client = await booked('Todo o nada', '2026-10-05');
    // The notices come last, once everything else is written.
    const failing = world.closures(today, async (transaction, notices) => {
      await recordNotification(transaction, notices[0]);
      throw new Error('halfway');
    });
    await expect(
      failing.close(
        world.closing('2026-10-05', '2026-10-07'),
        world.administrator,
      ),
    ).rejects.toThrow('halfway');
    await expect(world.termsOf(client.clientId)).resolves.toEqual([
      '2026-09-10 → 2026-10-20',
    ]);
    await expect(world.textsOf(client.accountId)).resolves.toEqual([]);
    await expect(world.prisma.studioClosure.count()).resolves.toBe(0);
    await expect(
      world.prisma.booking.count({
        where: { clientId: client.clientId, state: 'BOOKED' },
      }),
    ).resolves.toBe(1);
  });

  it('answers a repeated request with the same closure', async () => {
    const client = await booked('Repetida', '2026-10-05');
    const command = world.closing('2026-10-05', '2026-10-07');
    const once = await world.closures().close(command, world.administrator);
    await expect(
      world.closures().close(command, world.administrator),
    ).resolves.toEqual(once);
    await expect(world.termsOf(client.clientId)).resolves.toEqual([
      '2026-09-10 → 2026-10-23',
    ]);
    await expect(
      closureCodeOf(
        world
          .closures()
          .close({ ...command, reason: 'holiday' }, world.administrator),
      ),
    ).resolves.toBe('idempotency_key_reused');
  });

  it('sends the typed reason, and records who closed', async () => {
    const client = await booked('Motivo propio', '2026-10-05');
    const { id } = await world.close('2026-10-05', '2026-10-05', {
      reason: 'other',
      customReason: ' aniversario de La Paz. ',
      addsDays: false,
    });
    await expect(world.textsOf(client.accountId)).resolves.toEqual([
      'studio_closed: Cerramos el lun 5 oct. Por aniversario de La Paz. Tu clase volvió a tu plan.',
    ]);
    await expect(
      world.prisma.auditRecord.findFirstOrThrow({
        where: { actionCode: 'studio.days_closed', targetId: id },
        select: { actorAccountId: true, branchId: true },
      }),
    ).resolves.toEqual({
      actorAccountId: world.administrator.accountId,
      branchId: world.branchId,
    });
  });

  it('lets only the Administrator close, or see what it would do', async () => {
    const before = await world.prisma.session.count({
      where: { state: 'SCHEDULED' },
    });
    const roles = [
      'coordinator',
      'assistant',
      'trainer',
      'nutritionist',
    ] as const;
    const others: AuthenticatedPrincipal[] = [
      world.coordinator,
      await world.newClient('Clienta').then(({ accountId, clientId }) => ({
        accountId,
        authenticationSessionId: randomUUID(),
        identity: { kind: 'client' as const, clientId },
      })),
      ...roles.map((role) => ({
        ...world.assistant,
        identity: { ...world.assistant.identity, role },
      })),
    ] as AuthenticatedPrincipal[];
    const command = world.closing('2026-10-05', '2026-10-07');
    for (const principal of others) {
      await expect(
        closureCodeOf(world.closures().preview(command, principal)),
      ).resolves.toBe('studio_closure_access_denied');
      await expect(
        closureCodeOf(world.closures().close(command, principal)),
      ).resolves.toBe('studio_closure_access_denied');
    }
    await expect(world.prisma.studioClosure.count()).resolves.toBe(0);
    await expect(
      world.prisma.session.count({ where: { state: 'SCHEDULED' } }),
    ).resolves.toBe(before);
  });

  it('refuses what cannot be closed', async () => {
    const code = (
      startsOn: string,
      endsOn: string,
      options: Parameters<CloseDaysWorld['closing']>[2] = {},
    ) =>
      closureCodeOf(
        world
          .closures()
          .close(world.closing(startsOn, endsOn, options), world.administrator),
      );
    await expect(code('2026-10-07', '2026-10-05')).resolves.toBe(
      'studio_closure_invalid',
    );
    await expect(code('2026-09-20', '2026-09-22')).resolves.toBe(
      'studio_closure_in_past',
    );
    await expect(code('2026-10-20', '2026-10-22')).resolves.toBe(
      'studio_closure_too_far',
    );
    await expect(
      code('2026-10-05', '2026-10-05', { reason: 'other' }),
    ).resolves.toBe('studio_closure_reason_required');
    await expect(
      code('2026-10-05', '2026-10-05', {
        reason: 'other',
        customReason: 'x'.repeat(41),
      }),
    ).resolves.toBe('studio_closure_reason_required');
    await expect(
      code('2026-10-05', '2026-10-05', { branchId: randomUUID() }),
    ).resolves.toBe('studio_closure_branch_not_found');
    await expect(code('2026-10-05', '2026-10-07')).resolves.toBe('resolved');
    await expect(code('2026-10-06', '2026-10-06')).resolves.toBe(
      'studio_closure_already_closed',
    );
  });
});
