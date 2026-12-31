import { randomUUID } from 'node:crypto';
import { createPrismaEvaluationCommands } from '../../src/booking/evaluations/prisma-evaluation-commands';
import {
  branchIdOf,
  fixtureNow,
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

const civil = (date: string): Date => new Date(`${date}T00:00:00.000Z`);

describe('the reserved count of a changed block', () => {
  let world: EvaluationTestWorld;
  const commands = () =>
    createPrismaEvaluationCommands(world.prisma, { now: () => fixtureNow });

  beforeEach(async () => {
    world = await startEvaluationTestWorld();
  });
  afterEach(async () => {
    await world?.stop();
  });

  it('counts the evaluation kept from the hours it replaced', async () => {
    const carla = await world.principalOf('carla@example.com');
    const hours = {
      branchId: branchIdOf('centro'),
      weekday: 5,
      startsAtLocal: '09:00',
      endsAtLocal: '12:00',
      effectiveFrom: civil('2026-09-21'),
    };
    const friday = await commands().createAvailabilityBlock(
      hours,
      carla,
      randomUUID(),
    );
    const slot = await world.prisma.evaluationSlot.findFirstOrThrow({
      where: { availabilityBlockId: friday.id },
      orderBy: { startsAt: 'asc' },
    });
    const ana = await world.principalOf('ana@example.com');
    await commands().bookEvaluation(slot.id, ana, randomUUID());

    const { replacement } = await commands().replaceAvailabilityBlock(
      { ...hours, endsAtLocal: '13:30', blockId: friday.id },
      carla,
      randomUUID(),
    );

    expect(replacement.upcomingBookedCount).toBe(1);
    const other = await commands().createAvailabilityBlock(
      { ...hours, startsAtLocal: '15:00', endsAtLocal: '17:00' },
      carla,
      randomUUID(),
    );
    expect(other.upcomingBookedCount).toBe(0);
  });

  it('counts it in one block only when the hours change later', async () => {
    const carla = await world.principalOf('carla@example.com');
    const hours = {
      branchId: branchIdOf('centro'),
      weekday: 4,
      startsAtLocal: '09:00',
      endsAtLocal: '12:00',
      effectiveFrom: civil('2026-09-21'),
    };
    const thursday = await commands().createAvailabilityBlock(
      hours,
      carla,
      randomUUID(),
    );
    const last = await world.prisma.evaluationSlot.findFirstOrThrow({
      where: { availabilityBlockId: thursday.id },
      orderBy: { startsAt: 'desc' },
    });
    const ana = await world.principalOf('ana@example.com');
    await commands().bookEvaluation(last.id, ana, randomUUID());

    await commands().replaceAvailabilityBlock(
      {
        ...hours,
        endsAtLocal: '13:30',
        blockId: thursday.id,
        effectiveFrom: civil(last.startsAt.toISOString().slice(0, 10)),
      },
      carla,
      randomUUID(),
    );

    const blocks = await commands().listAvailabilityBlocks(carla);
    expect(
      blocks
        .filter((block) => block.weekday === 4)
        .map((block) => block.upcomingBookedCount),
    ).toEqual([1, 0]);
  });

  // Device walk, 2026-12-31 (check 32): replaced before its first day, the old
  // block is left without days and no list shows it.
  it('counts it when a block that has not started yet changes, even twice', async () => {
    const carla = await world.principalOf('carla@example.com');
    const hours = {
      branchId: branchIdOf('centro'),
      weekday: 5,
      startsAtLocal: '09:00',
      endsAtLocal: '12:00',
      effectiveFrom: civil('2026-10-01'),
    };
    const friday = await commands().createAvailabilityBlock(
      hours,
      carla,
      randomUUID(),
    );
    const slot = await world.prisma.evaluationSlot.findFirstOrThrow({
      where: { availabilityBlockId: friday.id },
      orderBy: { startsAt: 'asc' },
    });
    const ana = await world.principalOf('ana@example.com');
    await commands().bookEvaluation(slot.id, ana, randomUUID());

    let blockId = friday.id;
    for (const endsAtLocal of ['13:00', '14:00']) {
      const { replacement } = await commands().replaceAvailabilityBlock(
        {
          ...hours,
          endsAtLocal,
          blockId,
          effectiveFrom: civil('2026-09-21'),
        },
        carla,
        randomUUID(),
      );
      expect(replacement.upcomingBookedCount).toBe(1);
      blockId = replacement.id;
    }

    const blocks = await commands().listAvailabilityBlocks(carla);
    expect(
      blocks
        .filter((block) => block.weekday === 5)
        .map((block) => block.upcomingBookedCount),
    ).toEqual([1]);
  });
});
