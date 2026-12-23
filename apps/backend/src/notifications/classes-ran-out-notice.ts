import type { NewNotification } from './prisma-notification-store';

/** One for each Plan. The expiry reminder looks for it too: she gets one of the two. */
export const classesRanOutKey = (subscriptionId: string): string =>
  `classes-ran-out:${subscriptionId}`;

// Owner, 2026-12-23 (idea 13). It never says that she used them all: a late
// cancellation may have taken the last one.
export const classesRanOutNotice = (input: {
  accountId: string;
  subscriptionId: string;
  occurredAt: Date;
}): NewNotification => ({
  accountId: input.accountId,
  category: 'reminder',
  type: 'classes_ran_out',
  businessEventKey: classesRanOutKey(input.subscriptionId),
  title: 'Ya no te quedan clases en tu plan',
  message: 'Renueva y elige cuándo empezar.',
  destination: { type: 'subscription', id: input.subscriptionId },
  occurredAt: input.occurredAt,
});
