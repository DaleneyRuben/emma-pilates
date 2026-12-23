import { retrySerializable } from '../../database/retry-serializable';
import type { PrismaClient } from '../../generated/prisma/client';
import { sweepEach } from '../../jobs/sweep-each';
import {
  classesRanOutKey,
  classesRanOutNotice,
} from '../../notifications/classes-ran-out-notice';
import { dateTriggeredPushInstant } from '../../notifications/date-triggered-push';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import { expiryReminderPrefix } from '../../notifications/remind-expiring-subscriptions';
import { boliviaDate } from '../../time/bolivia-time';
import { findPlansOutOfClasses } from './classes-ran-out';

/** «Ya no te quedan clases en tu plan»: once, the morning after the last one. */
export const createClassesRanOutJob = (
  prisma: PrismaClient,
  now: () => Date,
  recordNotification: NotificationRecorder,
) => ({
  execute: async (): Promise<{ sent: number }> => {
    const instant = now();
    const occurredAt = dateTriggeredPushInstant(instant);
    if (occurredAt === null) return { sent: 0 };
    const today = boliviaDate(instant);
    const due = (await findPlansOutOfClasses(prisma, { now: instant })).filter(
      (plan) => boliviaDate(plan.ranOutAt) < today,
    );
    let sent = 0;

    await sweepEach(
      'classes_ran_out',
      due,
      (plan) => plan.id,
      async (plan) => {
        sent += await retrySerializable(() =>
          prisma.$transaction(
            async (transaction) => {
              // Counted even once deleted, as the unique key is.
              const asked = await transaction.notification.count({
                where: {
                  accountId: plan.accountId,
                  OR: [
                    { businessEventKey: classesRanOutKey(plan.id) },
                    {
                      businessEventKey: {
                        startsWith: expiryReminderPrefix(plan.id),
                      },
                    },
                  ],
                },
              });
              if (asked > 0) return 0;
              const [still] = await findPlansOutOfClasses(transaction, {
                now: instant,
                subscriptionId: plan.id,
              });
              if (still === undefined) return 0;
              await recordNotification(
                transaction,
                classesRanOutNotice({
                  accountId: plan.accountId,
                  subscriptionId: plan.id,
                  occurredAt,
                }),
              );
              return 1;
            },
            { isolationLevel: 'Serializable' },
          ),
        );
      },
    );

    return { sent };
  },
});
