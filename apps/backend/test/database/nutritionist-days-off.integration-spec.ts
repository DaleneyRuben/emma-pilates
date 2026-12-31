import { randomUUID } from 'node:crypto';
import { createPrismaDaysOff } from '../../src/booking/evaluations/days-off/prisma-days-off';
import { createPrismaEvaluationCommands } from '../../src/booking/evaluations/prisma-evaluation-commands';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import {
  createCarlaBlocks,
  slotIdAt,
} from './evaluation-bookings-test-support';
import { AdministrationError } from '../../src/booking/administration/administration-errors';
import {
  fixtureNow,
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

const codeOf = (work: Promise<unknown>): Promise<string> =>
  work.then(
    () => 'resolved',
    (error: unknown) =>
      error instanceof AdministrationError ? error.code : String(error),
  );

// Staff usability 2.1 (owner, 2026-12-05/09): «Días libres».
describe('nutritionist days off on PostgreSQL', () => {
  let world: EvaluationTestWorld;
  let mondayBlockId: string;
  const commands = () =>
    createPrismaEvaluationCommands(world.prisma, { now: () => fixtureNow });
  const daysOff = () =>
    createPrismaDaysOff(world.prisma, {
      now: () => fixtureNow,
      recordNotification,
      cancelEvaluation: commands().cancelAsStaffWithin,
    });
  const carla = () => world.principalOf('carla@example.com');
  const carolina = () => world.principalOf('carolina.rivas@example.com');

  // Her published slots on Monday 28 September in La Paz.
  const mondaySlots = () =>
    world.prisma.evaluationSlot.count({
      where: {
        availabilityBlockId: mondayBlockId,
        state: 'PUBLISHED',
        startsAt: {
          gte: new Date('2026-09-28T04:00:00.000Z'),
          lt: new Date('2026-09-29T04:00:00.000Z'),
        },
      },
    });
  const notices = (type: string) =>
    world.prisma.notification.count({ where: { type } });

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
    ({ mondayBlockId } = await createCarlaBlocks(world, commands()));
  });

  afterAll(async () => {
    await world?.stop();
  });

  const unreadRequests = () =>
    world.prisma.notification.count({
      where: { type: 'day_off_requested', readAt: null },
    });

  it('approves days without Evaluations at once', async () => {
    await expect(
      daysOff().request(
        { startsOn: '2026-09-23', endsOn: '2026-09-24', reason: 'Trámite' },
        await carla(),
      ),
    ).resolves.toMatchObject({ state: 'approved', bookedEvaluations: 0 });
    await expect(
      codeOf(
        daysOff().request(
          { startsOn: '2026-09-24', endsOn: '2026-09-25', reason: 'Otro' },
          await carla(),
        ),
      ),
    ).resolves.toBe('day_off_overlaps');
  });

  it('waits for the studio on days with Evaluations, then cancels them', async () => {
    const booked = await commands().bookEvaluation(
      await slotIdAt(world.prisma, mondayBlockId, '2026-09-28T14:30:00.000Z'),
      await world.principalOf('ana@example.com'),
      randomUUID(),
    );
    expect(await mondaySlots()).toBeGreaterThan(1);

    const requested = await daysOff().request(
      { startsOn: '2026-09-28', endsOn: '2026-09-28', reason: 'Viaje' },
      await carla(),
    );
    expect(requested).toMatchObject({ state: 'pending', bookedEvaluations: 1 });
    expect(await notices('day_off_requested')).toBeGreaterThan(0);
    await expect(
      codeOf(daysOff().approve(requested.dayOffId, await carla())),
    ).resolves.toBe('administration_access_denied');

    await daysOff().approve(requested.dayOffId, await carolina());

    await expect(
      world.prisma.evaluation.findUniqueOrThrow({ where: { id: booked.id } }),
    ).resolves.toMatchObject({ state: 'CANCELLED' });
    expect(await mondaySlots()).toBe(0);
    expect(await notices('day_off_approved')).toBe(1);
    // Audit finding 2-175: what is decided asks nobody any more.
    expect(await unreadRequests()).toBe(0);
    // Approving again finishes what a failed run left, and tells no one twice.
    await daysOff().approve(requested.dayOffId, await carolina());
    expect(await notices('day_off_approved')).toBe(1);
    await expect(
      daysOff().listForOperations(await carolina()),
    ).resolves.toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          dayOffId: requested.dayOffId,
          state: 'approved',
        }),
      ]),
    );

    await commands().materializeAvailability();
    expect(await mondaySlots()).toBe(0);

    await expect(
      codeOf(daysOff().end(requested.dayOffId, await carla())),
    ).resolves.toBe('day_off_decided');
  });

  // Audit V05-25: nobody arrives to an Evaluation without a Nutritionist
  // because the approval broke halfway.
  it('approves all or nothing when the server fails halfway', async () => {
    const booked: string[] = [];
    for (const [email, startsAt] of [
      ['ana@example.com', '2026-10-12T13:00:00.000Z'],
      ['bea@example.com', '2026-10-12T13:45:00.000Z'],
    ]) {
      const { id } = await commands().bookEvaluation(
        await slotIdAt(world.prisma, mondayBlockId, startsAt),
        await world.principalOf(email),
        randomUUID(),
      );
      booked.push(id);
    }
    const asked = await daysOff().request(
      { startsOn: '2026-10-12', endsOn: '2026-10-12', reason: 'Viaje' },
      await carla(),
    );
    let calls = 0;
    const failing = createPrismaDaysOff(world.prisma, {
      now: () => fixtureNow,
      recordNotification,
      cancelEvaluation: (...input) => {
        calls += 1;
        return calls === 2
          ? Promise.reject(new Error("Can't reach database server"))
          : commands().cancelAsStaffWithin(...input);
      },
    });
    const live = () =>
      world.prisma.evaluation.count({
        where: { id: { in: booked }, state: 'BOOKED' },
      });
    const state = async () =>
      (
        await world.prisma.nutritionistDayOff.findUniqueOrThrow({
          where: { id: asked.dayOffId },
        })
      ).state;

    await expect(
      failing.approve(asked.dayOffId, await carolina()),
    ).rejects.toThrow("Can't reach database server");
    expect({ state: await state(), live: await live() }).toEqual({
      state: 'pending',
      live: 2,
    });

    await daysOff().approve(asked.dayOffId, await carolina());
    expect({ state: await state(), live: await live() }).toEqual({
      state: 'approved',
      live: 0,
    });
  });

  it('rejects with a reason she hears, and lets her withdraw a request', async () => {
    await commands().bookEvaluation(
      await slotIdAt(world.prisma, mondayBlockId, '2026-10-05T13:00:00.000Z'),
      await world.principalOf('ana@example.com'),
      randomUUID(),
    );
    const carlaNow = await carla();
    const first = await daysOff().request(
      { startsOn: '2026-10-05', endsOn: '2026-10-05', reason: 'Curso' },
      carlaNow,
    );
    expect(first.state).toBe('pending');
    expect(await unreadRequests()).toBeGreaterThan(0);
    await daysOff().end(first.dayOffId, carlaNow);
    await daysOff().end(first.dayOffId, carlaNow);
    expect(await unreadRequests()).toBe(0);

    const again = await daysOff().request(
      { startsOn: '2026-10-05', endsOn: '2026-10-05', reason: 'Curso' },
      carlaNow,
    );
    await expect(
      codeOf(daysOff().reject(again.dayOffId, ' ', await carolina())),
    ).resolves.toBe('day_off_invalid');
    await daysOff().reject(
      again.dayOffId,
      'Semana de evaluaciones',
      await carolina(),
    );
    await expect(
      world.prisma.nutritionistDayOff.findUniqueOrThrow({
        where: { id: again.dayOffId },
      }),
    ).resolves.toMatchObject({
      state: 'rejected',
      rejectionReason: 'Semana de evaluaciones',
    });
    expect(await notices('day_off_rejected')).toBe(1);
    expect(await unreadRequests()).toBe(0);

    // Tester BUG9: the request she just rejected still opens; the withdrawn
    // one does not, and the tiles count only the pending ones.
    const listed = await daysOff().listForOperations(await carolina());
    expect(listed).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          dayOffId: again.dayOffId,
          state: 'rejected',
          rejectionReason: 'Semana de evaluaciones',
        }),
      ]),
    );
    expect(listed.map((view) => view.dayOffId)).not.toContain(first.dayOffId);
    expect(listed.at(-1)?.state).toBe('rejected');
  });
});
