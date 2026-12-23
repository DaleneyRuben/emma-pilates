import type { PrismaClient } from '../../generated/prisma/client';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import { createSubscriptionReminderJob } from '../../notifications/subscription-reminder-job';
import { createClassesRanOutJob } from './classes-ran-out-job';
import { createLeftBehindClassesJob } from './left-behind-classes-job';

/**
 * The two notices that ask her to renew. Whoever ran out of classes is told
 * first, so on a morning when both are due she gets that one alone. Before
 * them, the classes left on a Plan that ended pass to its renewal, so nobody
 * who still has one is told she has none.
 */
export const createRenewalRemindersJob = (
  prisma: PrismaClient,
  now: () => Date,
  recordNotification: NotificationRecorder,
) => {
  const classesRanOut = createClassesRanOutJob(prisma, now, recordNotification);
  const leftBehind = createLeftBehindClassesJob(prisma, now);
  const expiring = createSubscriptionReminderJob(
    prisma,
    now,
    recordNotification,
  );
  return {
    execute: async (): Promise<{ reminded: number }> => {
      // What fails for one Client is reported once the others are done.
      const [passed] = await Promise.allSettled([leftBehind.execute()]);
      const [first] = await Promise.allSettled([classesRanOut.execute()]);
      const { reminded } = await expiring.execute();
      if (passed.status === 'rejected') throw passed.reason;
      if (first.status === 'rejected') throw first.reason;
      return { reminded: first.value.sent + reminded };
    },
  };
};
