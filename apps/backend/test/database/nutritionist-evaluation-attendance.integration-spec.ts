import { randomUUID } from 'node:crypto';
import { createPrismaEvaluationCommands } from '../../src/booking/evaluations/prisma-evaluation-commands';
import {
  civil,
  createCarlaBlocks,
  slotIdAt,
} from './evaluation-bookings-test-support';
import {
  codeOf,
  fixtureNow,
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

// BG-5, owner decision OQ-10 (b, 2026-12-10): the Nutritionist marks
// «Asistió» or «Faltó» from the start time on, with no time limit, and can
// switch or clear the mark. «Asistió» is stored apart (attended_at).
describe('nutritionist evaluation attendance', () => {
  let world: EvaluationTestWorld;
  let mondayBlockId: string;
  let anaEvaluationId: string;
  let beaEvaluationId: string;
  const startsAt = '2026-09-28T13:00:00.000Z';
  const during = new Date('2026-09-28T13:05:00.000Z');
  const afterBeaStarts = new Date('2026-09-28T14:00:00.000Z');
  const commands = (now: Date = fixtureNow) =>
    createPrismaEvaluationCommands(world.prisma, { now: () => now });
  const principal = (email: string) => world.principalOf(email);
  const carla = () => principal('carla@example.com');
  const slotAt = (instant: string) =>
    slotIdAt(world.prisma, mondayBlockId, instant);
  const stored = (id: string) =>
    world.prisma.evaluation.findUniqueOrThrow({
      where: { id },
      select: { state: true, attendedAt: true },
    });
  const agendaAttendance = async (
    now: Date,
    query: { from?: Date; includeEnded?: boolean },
  ) =>
    (
      await commands(now).listNutritionistAgenda(query, await carla())
    ).items.map((item) => [item.evaluationId, item.attendance]);

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
    ({ mondayBlockId } = await createCarlaBlocks(world, commands()));
    anaEvaluationId = (
      await commands().bookEvaluation(
        await slotAt(startsAt),
        await principal('ana@example.com'),
        randomUUID(),
      )
    ).id;
    beaEvaluationId = (
      await commands().bookEvaluation(
        await slotAt('2026-09-28T13:45:00.000Z'),
        await principal('bea@example.com'),
        randomUUID(),
      )
    ).id;
  });

  afterAll(async () => {
    await world?.stop();
  });

  it('refuses a mark before the start time', async () => {
    await expect(
      codeOf(
        commands().recordEvaluationAttended(anaEvaluationId, await carla()),
      ),
    ).resolves.toBe('evaluation_started');
    await expect(
      codeOf(
        commands().clearEvaluationAttendance(anaEvaluationId, await carla()),
      ),
    ).resolves.toBe('evaluation_started');
  });

  it('refuses another Nutritionist', async () => {
    await expect(
      codeOf(
        commands(during).recordEvaluationAttended(
          anaEvaluationId,
          await principal('noa@example.com'),
        ),
      ),
    ).resolves.toBe('booking_access_denied');
  });

  it('stores «Asistió» from the start time and shows it on the agenda', async () => {
    await commands(during).recordEvaluationAttended(
      anaEvaluationId,
      await carla(),
    );
    await commands(
      new Date('2026-09-28T13:20:00.000Z'),
    ).recordEvaluationAttended(anaEvaluationId, await carla());

    await expect(stored(anaEvaluationId)).resolves.toEqual({
      state: 'BOOKED',
      attendedAt: during,
    });
    await expect(agendaAttendance(during, {})).resolves.toEqual([
      [anaEvaluationId, 'attended'],
      [beaEvaluationId, null],
    ]);
  });

  it('switches to «Faltó», which an older build’s agenda drops as before', async () => {
    await commands(during).recordEvaluationNoShow(
      anaEvaluationId,
      await carla(),
    );

    await expect(stored(anaEvaluationId)).resolves.toEqual({
      state: 'NO_SHOW',
      attendedAt: null,
    });
    await expect(agendaAttendance(during, {})).resolves.toEqual([
      [beaEvaluationId, null],
    ]);
    await expect(
      agendaAttendance(during, { includeEnded: true }),
    ).resolves.toEqual([
      [anaEvaluationId, 'no_show'],
      [beaEvaluationId, null],
    ]);
  });

  it('keeps today’s ended Evaluations when asked to include ended ones', async () => {
    const afternoon = new Date('2026-09-28T20:00:00.000Z');

    await expect(agendaAttendance(afternoon, {})).resolves.toEqual([]);
    await expect(
      agendaAttendance(afternoon, { includeEnded: true }),
    ).resolves.toEqual([
      [anaEvaluationId, 'no_show'],
      [beaEvaluationId, null],
    ]);
  });

  it('marks and clears weeks later, with no time limit', async () => {
    const later = new Date('2026-11-15T15:00:00.000Z');
    await commands(later).recordEvaluationAttended(
      anaEvaluationId,
      await carla(),
    );
    await expect(stored(anaEvaluationId)).resolves.toEqual({
      state: 'BOOKED',
      attendedAt: later,
    });
    await expect(
      agendaAttendance(later, {
        from: civil('2026-09-28'),
        includeEnded: true,
      }),
    ).resolves.toEqual([
      [anaEvaluationId, 'attended'],
      [beaEvaluationId, null],
    ]);

    await commands(later).clearEvaluationAttendance(
      anaEvaluationId,
      await carla(),
    );
    await commands(later).clearEvaluationAttendance(
      anaEvaluationId,
      await carla(),
    );
    await expect(stored(anaEvaluationId)).resolves.toEqual({
      state: 'BOOKED',
      attendedAt: null,
    });
  });

  it('lets the Administrator mark too', async () => {
    await commands(afterBeaStarts).recordEvaluationAttended(
      beaEvaluationId,
      await principal('paola.mendoza@example.com'),
    );
    await expect(stored(beaEvaluationId)).resolves.toEqual({
      state: 'BOOKED',
      attendedAt: afterBeaStarts,
    });
  });

  it('refuses a cancelled Evaluation', async () => {
    const lucia = await principal('lucia@example.com');
    const booked = await commands().bookPaidEvaluation(
      await slotAt('2026-10-05T13:00:00.000Z'),
      lucia,
      randomUUID(),
    );
    await commands().cancelClientEvaluation(booked.id, lucia);
    const afterStart = new Date('2026-10-05T13:30:00.000Z');

    for (const mark of [
      'recordEvaluationAttended',
      'recordEvaluationNoShow',
      'clearEvaluationAttendance',
    ] as const) {
      await expect(
        codeOf(commands(afterStart)[mark](booked.id, await carla())),
      ).resolves.toBe('evaluation_not_booked');
    }
  });

  it('keeps an attended instant off a no-show, which never becomes cancelled', async () => {
    await commands(afterBeaStarts).recordEvaluationNoShow(
      beaEvaluationId,
      await carla(),
    );

    await expect(
      world.prisma.evaluation.update({
        where: { id: beaEvaluationId },
        data: { attendedAt: afterBeaStarts },
      }),
    ).rejects.toThrow(/evaluations_attended_only_when_booked/);
    await expect(
      world.prisma.evaluation.update({
        where: { id: beaEvaluationId },
        data: { state: 'CANCELLED', cancelledAt: afterBeaStarts },
      }),
    ).rejects.toThrow(/evaluation outcome is final/);
  });
});
