import { createPrismaScheduleAdministration } from '../../src/booking/administration/prisma-schedule-administration';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import {
  fixtureNow,
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

const at = (time: string) => new Date(`2026-09-26T${time}:00.000-04:00`);
const staff = (key: string) => deterministicId(`staff-member:${key}`);

// Audit finding 4-06: a class that moves is told to who waits and to who
// teaches it, not only to who booked it.
describe('the notices of a class that changes its time', () => {
  let world: EvaluationTestWorld;
  const schedules = () =>
    createPrismaScheduleAdministration(world.prisma, { now: () => fixtureNow });
  const administrator = () => world.principalOf('paola.mendoza@example.com');

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
  });
  afterAll(async () => {
    await world?.stop();
  });

  const accountOfTrainer = (key: string) =>
    world.prisma.account.findUniqueOrThrow({
      where: { staffMemberId: staff(key) },
      select: { id: true },
    });

  /** A class of one seat at `time`, Ana in it and Bea waiting. */
  const fullClassAt = async (time: string) => {
    const session = await schedules().createSession(
      {
        branchId: deterministicId('branch:centro'),
        classTypeId: deterministicId('class-type:mat'),
        trainerStaffMemberId: staff('daniela'),
        startsAt: at(time),
        durationMinutes: 50,
        capacity: 1,
      },
      await administrator(),
    );
    const [ana, bea] = await Promise.all(
      ['ana', 'bea'].map((key) =>
        world.prisma.client.findUniqueOrThrow({
          where: { id: deterministicId(`test-client:${key}`) },
          select: {
            id: true,
            subscriptions: { select: { id: true } },
            account: { select: { id: true } },
          },
        }),
      ),
    );
    await world.prisma.booking.create({
      data: {
        sessionId: session.id,
        clientId: ana.id,
        subscriptionId: ana.subscriptions[0].id,
        createdByAccountId: ana.account!.id,
      },
    });
    await world.prisma.waitlistEntry.create({
      data: {
        sessionId: session.id,
        clientId: bea.id,
        joinedByAccountId: bea.account!.id,
        joinedAt: new Date('2026-09-21T16:00:00.000Z'),
      },
    });
    return {
      sessionId: session.id,
      ana: ana.account!.id,
      bea: bea.account!.id,
    };
  };

  const noticesOf = (accountId: string, sessionId: string) =>
    world.prisma.notification.findMany({
      where: { accountId, businessEventKey: { contains: sessionId } },
      select: { title: true, message: true, destinationType: true },
    });

  it('tells the waitlist and the Trainer the new time', async () => {
    const { sessionId, ana, bea } = await fullClassAt('20:00');

    await schedules().updateSession(
      { sessionId, startsAt: at('21:15') },
      await administrator(),
    );

    await expect(noticesOf(bea, sessionId)).resolves.toEqual([
      {
        title: 'Tu clase cambió de hora',
        message:
          'Mat Pilates: sáb 26 sep, 21:15. Sigues en la lista de espera.',
        destinationType: 'session',
      },
    ]);
    await expect(
      noticesOf((await accountOfTrainer('daniela')).id, sessionId),
    ).resolves.toEqual([
      {
        title: 'Cambio en tu agenda',
        message: 'Mat Pilates pasó al sáb 26 sep, 21:15.',
        destinationType: 'trainer_schedule',
      },
    ]);
    await expect(noticesOf(ana, sessionId)).resolves.toMatchObject([
      { title: 'Tu clase cambió de horario' },
    ]);
  });

  it('tells a new Trainer only that the class is hers, and nobody when the time stays', async () => {
    const { sessionId, bea } = await fullClassAt('17:30');
    await schedules().updateSession(
      { sessionId, durationMinutes: 45 },
      await administrator(),
    );
    await expect(noticesOf(bea, sessionId)).resolves.toEqual([]);

    await schedules().updateSession(
      {
        sessionId,
        startsAt: at('19:00'),
        trainerStaffMemberId: staff('emma'),
      },
      await administrator(),
    );
    await expect(
      noticesOf((await accountOfTrainer('emma')).id, sessionId),
    ).resolves.toMatchObject([{ title: 'Nueva clase asignada' }]);
  });

  it('does not tell who gets a place in the same change that she still waits', async () => {
    const { sessionId, bea } = await fullClassAt('13:00');
    await schedules().updateSession(
      { sessionId, startsAt: at('14:15'), capacity: 2 },
      await administrator(),
    );
    const told = await world.prisma.notification.findMany({
      where: { accountId: bea, type: 'session_rescheduled_by_studio' },
      select: { businessEventKey: true },
    });
    expect(
      told.filter((notice) => notice.businessEventKey.includes(sessionId)),
    ).toEqual([]);
  });
});
