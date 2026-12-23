import type { PrismaClient } from '../../generated/prisma/client';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import { createSubscriptionReminderJob } from '../../notifications/subscription-reminder-job';
import { createClassesRanOutJob } from './classes-ran-out-job';

/**
 * The two notices that ask her to renew. Whoever ran out of classes is told
 * first, so on a morning when both are due she gets that one alone.
 */
export const createRenewalRemindersJob = (
  prisma: PrismaClient,
  now: () => Date,
  recordNotification: NotificationRecorder,
) => {
  const classesRanOut = createClassesRanOutJob(prisma, now, recordNotification);
  const expiring = createSubscriptionReminderJob(
    prisma,
    now,
    recordNotification,
  );
  return {
    execute: async (): Promise<{ reminded: number }> => {
      const { sent } = await classesRanOut.execute();
      const { reminded } = await expiring.execute();
      return { reminded: sent + reminded };
    },
  };
};
