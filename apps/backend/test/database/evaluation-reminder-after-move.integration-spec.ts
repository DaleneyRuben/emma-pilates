import { randomUUID } from 'node:crypto';
import { createPrismaEvaluationCommands } from '../../src/booking/evaluations/prisma-evaluation-commands';
import { createPrismaPaymentCommands } from '../../src/booking/payments/prisma-payment-commands';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import {
  createCarlaBlocks,
  slotIdAt,
} from './evaluation-bookings-test-support';
import {
  fixtureNow,
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

describe('reminders of an Evaluation that was moved', () => {
  let world: EvaluationTestWorld;
  let mondayBlockId: string;
  const commands = (at: Date | string = fixtureNow) =>
    createPrismaEvaluationCommands(world.prisma, {
      now: () => new Date(at),
      recordNotification,
    });

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
    ({ mondayBlockId } = await createCarlaBlocks(world, commands()));
  });
  afterAll(async () => {
    await world?.stop();
  });

  const slot = (startsAt: string) =>
    slotIdAt(world.prisma, mondayBlockId, startsAt);

  /** Lucía pays for it on 21 September and the payment is confirmed. */
  const booked = async (startsAt: string) => {
    const lucia = await world.principalOf('lucia@example.com');
    const evaluation = await commands().bookPaidEvaluation(
      await slot(startsAt),
      lucia,
      randomUUID(),
    );
    await createPrismaPaymentCommands(world.prisma, {
      now: () => fixtureNow,
    }).confirmTransfer(
      { paymentId: evaluation.paymentId! },
      await world.principalOf('paola.mendoza@example.com'),
    );
    // The database stamps it with the real clock.
    const row = await world.prisma.evaluation.findUniqueOrThrow({
      where: { id: evaluation.id },
      select: { createdAt: true },
    });
    expect(row.createdAt).toEqual(fixtureNow);
    return evaluation.id;
  };
  const move = async (id: string, startsAt: string, at: string) =>
    commands(at).rescheduleClientEvaluation(
      id,
      await slot(startsAt),
      await world.principalOf('lucia@example.com'),
      randomUUID(),
    );
  const sweep = (at: string) => commands(at).sendDueEvaluationReminders();
  const reminders = async (id: string) =>
    (
      await world.prisma.notification.findMany({
        where: {
          businessEventKey: { contains: id },
          type: { startsWith: 'evaluation_reminder' },
        },
        orderBy: { createdAt: 'asc' },
        select: { type: true, message: true },
      })
    ).map(({ type, message }) => `${type}: ${message}`);

  it('moved at 08:00 to 12:00 the same day, nothing says «mañana»', async () => {
    const id = await booked('2026-10-05T14:30:00.000Z');
    await move(id, '2026-09-28T16:00:00.000Z', '2026-09-28T12:00:00.000Z');
    await sweep('2026-09-28T12:01:00.000Z');
    expect(await reminders(id)).toEqual([]);
  });

  it('booked at 08:00 for 12:00 the same day, nothing says «mañana»', async () => {
    const ana = await world.principalOf('ana@example.com');
    const { id } = await commands('2026-10-05T12:00:00.000Z').bookEvaluation(
      await slot('2026-10-05T16:00:00.000Z'),
      ana,
      randomUUID(),
    );
    await world.prisma.evaluation
      .findUniqueOrThrow({ where: { id }, select: { createdAt: true } })
      .then((row) =>
        expect(row.createdAt).toEqual(new Date('2026-10-05T12:00:00.000Z')),
      );
    await sweep('2026-10-05T12:01:00.000Z');
    expect(await reminders(id)).toEqual([]);
  });

  describe('a date moved after its reminder went out', () => {
    let id: string;
    beforeAll(async () => {
      id = await booked('2026-09-28T14:30:00.000Z');
      await sweep('2026-09-27T14:31:00.000Z');
    });

    it('the first date got its reminder the day before', async () => {
      const told = await reminders(id);
      expect(told).toHaveLength(1);
      expect(told[0]).toContain('evaluation_reminder_day');
    });

    it('moved a week later, the new date gets its reminder the day before too', async () => {
      await move(id, '2026-10-05T14:30:00.000Z', '2026-09-27T15:00:00.000Z');
      await sweep('2026-10-04T14:31:00.000Z');
      const dayBefore = await reminders(id);
      await sweep('2026-10-05T13:31:00.000Z');
      const all = await reminders(id);
      // The reminder of one hour before does arrive.
      expect(all.at(-1)).toContain('evaluation_reminder_hour');
      expect(dayBefore).toHaveLength(2);
    });
  });
});
