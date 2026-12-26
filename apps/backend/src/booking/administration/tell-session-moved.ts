import type { Prisma } from '../../generated/prisma/client';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import { listMoment } from '../../time/list-moment';

/**
 * Tells who still waits for a class, and the Trainer who gives it, that it
 * moved (owner, 2026-12-23). Called after any promotion, so nobody who just
 * got a place reads that she still waits. A new Trainer is not told here: her
 * «Nueva clase asignada» already says the time.
 */
export const tellSessionMoved = async (
  transaction: Prisma.TransactionClient,
  record: NotificationRecorder,
  input: {
    sessionId: string;
    classTypeName: string;
    startsAt: Date;
    tellTrainer: boolean;
    businessEventKey: string;
    now: Date;
  },
): Promise<void> => {
  const moment = listMoment(input.startsAt);
  const session = await transaction.session.findUniqueOrThrow({
    where: { id: input.sessionId },
    select: {
      trainer: { select: { account: { select: { id: true } } } },
      waitlistEntries: {
        where: { closedAt: null },
        select: { client: { select: { account: { select: { id: true } } } } },
      },
    },
  });
  const notice = {
    category: 'booking_schedule',
    type: 'session_rescheduled_by_studio',
    businessEventKey: input.businessEventKey,
    occurredAt: input.now,
  } as const;
  for (const { client } of session.waitlistEntries) {
    if (client.account === null) continue;
    await record(transaction, {
      ...notice,
      accountId: client.account.id,
      title: 'Tu clase cambió de hora',
      message: `${input.classTypeName}: ${moment}. Sigues en la lista de espera.`,
      destination: { type: 'session', id: input.sessionId },
    });
  }
  const trainer = session.trainer.account;
  if (!input.tellTrainer || trainer === null) return;
  await record(transaction, {
    ...notice,
    accountId: trainer.id,
    title: 'Cambio en tu agenda',
    message: `${input.classTypeName} pasó al ${moment}.`,
    destination: { type: 'trainer_schedule', id: null },
  });
};
