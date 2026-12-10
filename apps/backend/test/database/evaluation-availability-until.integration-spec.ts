import { randomUUID } from 'node:crypto';
import { parseAvailabilityBlockInput } from '../../src/booking/evaluations/evaluations.dto';
import { createPrismaEvaluationCommands } from '../../src/booking/evaluations/prisma-evaluation-commands';
import {
  branchIdOf,
  codeOf,
  EvaluationTestWorld,
  fixtureNow,
  startEvaluationTestWorld,
} from './evaluation-test-support';

const civil = (date: string): Date => new Date(`${date}T00:00:00.000Z`);

// BG-6 (boards E-N07, N07a, N07b): «Hasta (opcional)» creates or replaces a
// block with its end in one step. effectiveUntil is exclusive, as on the
// block the API returns.
describe('Prisma evaluation availability with an end date', () => {
  let world: EvaluationTestWorld;
  const commands = () =>
    createPrismaEvaluationCommands(world.prisma, { now: () => fixtureNow });

  const mondayMorning = {
    branchId: branchIdOf('centro'),
    weekday: 1,
    startsAtLocal: '09:00',
    endsAtLocal: '13:00',
    effectiveFrom: civil('2026-09-21'),
  };

  const publishedCount = (availabilityBlockId: string) =>
    world.prisma.evaluationSlot.count({
      where: { availabilityBlockId, state: 'PUBLISHED' },
    });

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
  });

  afterAll(async () => {
    await world?.stop();
  });

  it('reads an optional effectiveUntil from the request body', () => {
    const body = {
      branchId: branchIdOf('centro'),
      weekday: 1,
      startsAtLocal: '09:00',
      endsAtLocal: '13:00',
      effectiveFrom: '2026-09-21',
    };
    expect(parseAvailabilityBlockInput(body)).toMatchObject({
      effectiveFrom: civil('2026-09-21'),
      effectiveUntil: null,
    });
    expect(
      parseAvailabilityBlockInput({ ...body, effectiveUntil: '2026-10-05' }),
    ).toMatchObject({ effectiveUntil: civil('2026-10-05') });
    expect(
      parseAvailabilityBlockInput({ ...body, effectiveUntil: null }),
    ).toMatchObject({ effectiveUntil: null });
    expect(
      parseAvailabilityBlockInput({ ...body, effectiveUntil: 'lunes' }),
    ).toBeNull();
  });

  it('creates a block that ends on its own and only materializes up to the end', async () => {
    const carla = await world.principalOf('carla@example.com');

    const block = await commands().createAvailabilityBlock(
      { ...mondayMorning, effectiveUntil: civil('2026-10-05') },
      carla,
      randomUUID(),
    );

    expect(block).toMatchObject({
      effectiveFrom: civil('2026-09-21'),
      effectiveUntil: civil('2026-10-05'),
      slotsPerWeek: 5,
    });
    // Today's two slots left after 11:00 and the five of September 28.
    await expect(publishedCount(block.id)).resolves.toBe(7);

    await expect(
      codeOf(
        commands().createAvailabilityBlock(
          {
            ...mondayMorning,
            weekday: 2,
            effectiveFrom: civil('2026-09-29'),
            effectiveUntil: civil('2026-09-29'),
          },
          carla,
          randomUUID(),
        ),
      ),
    ).resolves.toBe('availability_block_invalid_range');
  });

  it('replaces a block from a date with an end, in one step', async () => {
    const carla = await world.principalOf('carla@example.com');
    const wednesday = await commands().createAvailabilityBlock(
      { ...mondayMorning, weekday: 3, effectiveFrom: civil('2026-09-23') },
      carla,
      randomUUID(),
    );

    const result = await commands().replaceAvailabilityBlock(
      {
        ...mondayMorning,
        weekday: 3,
        startsAtLocal: '14:00',
        endsAtLocal: '16:15',
        effectiveFrom: civil('2026-09-30'),
        effectiveUntil: civil('2026-10-14'),
        blockId: wednesday.id,
      },
      carla,
      randomUUID(),
    );

    expect(result).toMatchObject({
      ended: { id: wednesday.id, effectiveUntil: civil('2026-09-30') },
      replacement: {
        startsAtLocal: '14:00',
        effectiveFrom: civil('2026-09-30'),
        effectiveUntil: civil('2026-10-14'),
        slotsPerWeek: 3,
      },
    });
    // September 30 and October 7, three slots each.
    await expect(publishedCount(result.replacement.id)).resolves.toBe(6);

    await expect(
      codeOf(
        commands().replaceAvailabilityBlock(
          {
            ...mondayMorning,
            weekday: 3,
            startsAtLocal: '17:00',
            endsAtLocal: '18:00',
            effectiveFrom: civil('2026-10-07'),
            effectiveUntil: civil('2026-10-01'),
            blockId: result.replacement.id,
          },
          carla,
          randomUUID(),
        ),
      ),
    ).resolves.toBe('availability_block_invalid_range');
  });
});
