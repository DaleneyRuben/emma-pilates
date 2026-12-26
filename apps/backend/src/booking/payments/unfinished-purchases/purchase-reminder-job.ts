import { retrySerializable } from '../../../database/retry-serializable';
import {
  Prisma,
  PurchaseIntentState,
  type PrismaClient,
} from '../../../generated/prisma/client';
import { sweepEach } from '../../../jobs/sweep-each';
import type { NotificationRecorder } from '../../../notifications/prisma-notification-store';
import { boliviaDate } from '../../../time/bolivia-time';
import { pausedOn } from '../../health-pause/paused-on';
import {
  isNight,
  purchaseReminderDueAt,
  purchaseReminderKey,
  purchaseReminderNotice,
} from './purchase-reminder';

// From 20:00 the evening before to a deadline just before 13:00.
const longestLeadMilliseconds = 17 * 60 * 60 * 1_000;

/** One reminder per purchase, before it expires (booking ADR-0020). */
export const createPurchaseReminderJob = (
  prisma: PrismaClient,
  now: () => Date,
  recordNotification: NotificationRecorder,
) => ({
  execute: async (): Promise<{ sent: number }> => {
    const instant = now();
    // One missed in the evening waits for the morning.
    if (isNight(instant)) return { sent: 0 };

    // The team already wrote to her, she sent her receipt, or she is paused
    // (booking ADR-0017): no reminder.
    const unfinished = {
      state: PurchaseIntentState.OPEN,
      contactedAt: null,
      client: { healthPauses: { none: pausedOn(boliviaDate(instant)) } },
      expiresAt: {
        gt: instant,
        lte: new Date(instant.getTime() + longestLeadMilliseconds),
      },
    } satisfies Prisma.PurchaseIntentWhereInput;
    const candidates = await prisma.purchaseIntent.findMany({
      where: unfinished,
      orderBy: { id: 'asc' },
      select: {
        id: true,
        expiresAt: true,
        client: {
          select: { account: { select: { id: true, deletedAt: true } } },
        },
      },
    });
    const due = candidates.flatMap(({ client, ...purchase }) => {
      const dueAt = purchaseReminderDueAt(purchase.expiresAt);
      const { account } = client;
      return account !== null && account.deletedAt === null && dueAt <= instant
        ? [{ ...purchase, accountId: account.id }]
        : [];
    });
    let sent = 0;

    await sweepEach(
      'purchase_reminders',
      due,
      (purchase) => purchase.id,
      async (purchase) => {
        sent += await retrySerializable(() =>
          prisma.$transaction(
            async (transaction) => {
              // Counted even once deleted, as the unique key is.
              const told = await transaction.notification.count({
                where: {
                  accountId: purchase.accountId,
                  businessEventKey: purchaseReminderKey(purchase.id),
                },
              });
              const live = await transaction.purchaseIntent.count({
                where: { ...unfinished, id: purchase.id },
              });
              if (told > 0 || live === 0) return 0;
              await recordNotification(
                transaction,
                purchaseReminderNotice({
                  accountId: purchase.accountId,
                  purchaseIntentId: purchase.id,
                  expiresAt: purchase.expiresAt,
                  occurredAt: instant,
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
