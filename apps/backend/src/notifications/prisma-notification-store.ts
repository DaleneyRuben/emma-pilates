import type { PgBoss } from 'pg-boss';
import type { Prisma, PrismaClient } from '../generated/prisma/client';
import { currentStoreReviewScope } from '../database/store-review-scope';
import {
  schedulePushDispatch,
  schedulePushDispatches,
} from '../jobs/push-dispatch/schedule-push-dispatch';
import { NotificationCategory as PrismaNotificationCategory } from '../generated/prisma/enums';
import type {
  NotificationCategory,
  NotificationRecord,
} from './list-notifications';
import type { NotificationCursor } from './notification-cursor';

export type NewNotification = {
  accountId: string;
  category: NotificationCategory;
  type: string;
  businessEventKey: string;
  title: string;
  message: string;
  destination: { type: string; id: string | null } | null;
  occurredAt: Date;
};

export type NotificationRecorder = (
  transaction: Prisma.TransactionClient,
  notification: NewNotification,
) => Promise<void>;

const categories: Record<NotificationCategory, PrismaNotificationCategory> = {
  booking_schedule: PrismaNotificationCategory.BOOKING_SCHEDULE,
  reminder: PrismaNotificationCategory.REMINDER,
  subscription_payment: PrismaNotificationCategory.SUBSCRIPTION_PAYMENT,
  announcement: PrismaNotificationCategory.ANNOUNCEMENT,
};

const categoryNames = Object.fromEntries(
  Object.entries(categories).map(([name, value]) => [value, name]),
) as Record<PrismaNotificationCategory, NotificationCategory>;

const notificationSelect = {
  id: true,
  category: true,
  type: true,
  title: true,
  message: true,
  destinationType: true,
  destinationId: true,
  createdAt: true,
  readAt: true,
} as const;

// AFT-039: a notice never crosses the store-review wall. A store-review
// Client's receipt reaches no Administrator's bell, and nothing from the
// studio reaches a store-review Account outside its own work.
const crossesStoreReviewWall = async (
  transaction: Prisma.TransactionClient,
  accountId: string,
): Promise<boolean> => {
  const scope = currentStoreReviewScope();
  if (scope === 'all') return false;
  const account = await transaction.account.findUnique({
    where: { id: accountId },
    select: { storeReview: true },
  });
  return account !== null && account.storeReview !== (scope === 'review');
};

const rowOf = (
  notification: NewNotification,
): Prisma.NotificationCreateManyInput => ({
  accountId: notification.accountId,
  category: categories[notification.category],
  type: notification.type,
  businessEventKey: notification.businessEventKey,
  title: notification.title,
  message: notification.message,
  destinationType: notification.destination?.type ?? null,
  destinationId: notification.destination?.id ?? null,
  createdAt: notification.occurredAt,
});

const insertNotification = async (
  transaction: Prisma.TransactionClient,
  notification: NewNotification,
): Promise<number> =>
  (await crossesStoreReviewWall(transaction, notification.accountId))
    ? 0
    : transaction.notification
        .createMany({
          data: rowOf(notification),
          skipDuplicates: true,
        })
        .then((result) => result.count);

// Notifications are addressed to an Account and deduplicated per business event,
// so an at-least-once producer can record the same event twice safely. This
// recorder keeps the inbox entry only; production wires the pushing recorder.
export const recordNotification: NotificationRecorder = async (
  transaction,
  notification,
) => {
  await insertNotification(transaction, notification);
};

// ADR-0024: the push is queued in the transaction that records the entry, and
// only when this call created it, so a repeated event sends nothing twice.
export const createNotificationRecorder =
  (boss: Pick<PgBoss, 'send'>): NotificationRecorder =>
  async (transaction, notification) => {
    if ((await insertNotification(transaction, notification)) === 0) return;

    await schedulePushDispatch(boss, transaction, {
      version: 1,
      accountId: notification.accountId,
      businessEventKey: notification.businessEventKey,
    });
  };

export type NotificationsRecorder = (
  transaction: Prisma.TransactionClient,
  notifications: readonly NewNotification[],
) => Promise<void>;

/**
 * Many entries at once, each for its own Account, with the same rules as the
 * recorder above: closing the studio tells every Client, and one query for
 * each would hold the sales meanwhile.
 */
export const createNotificationsRecorder =
  (boss: Pick<PgBoss, 'insert'> | null): NotificationsRecorder =>
  async (transaction, notifications) => {
    if (notifications.length === 0) return;
    const scope = currentStoreReviewScope();
    const across = new Set(
      scope === 'all'
        ? []
        : (
            await transaction.account.findMany({
              where: {
                id: { in: notifications.map(({ accountId }) => accountId) },
                storeReview: scope !== 'review',
              },
              select: { id: true },
            })
          ).map(({ id }) => id),
    );
    const recorded = await transaction.notification.createManyAndReturn({
      data: notifications
        .filter(({ accountId }) => !across.has(accountId))
        .map(rowOf),
      skipDuplicates: true,
      select: { accountId: true, businessEventKey: true },
    });
    if (boss !== null) {
      await schedulePushDispatches(
        boss,
        transaction,
        recorded.map((entry) => ({ version: 1, ...entry })),
      );
    }
  };

// A «to review» notice stops asking once its subject is decided (walkthrough
// n.º 13): every unread copy of that business event is marked read, so no
// teammate's bell keeps counting a receipt or a Freeze someone else settled.
export const settleReviewNotices = (
  transaction: Prisma.TransactionClient,
  input: { businessEventKey: string; settledAt: Date },
): Promise<unknown> =>
  transaction.notification.updateMany({
    where: {
      businessEventKey: input.businessEventKey,
      readAt: null,
      deletedAt: null,
      createdAt: { lte: input.settledAt },
    },
    data: { readAt: input.settledAt },
  });

// Owner, 2026-11-28: a payout QR no longer expires, so TestFlight 1.3.0's
// expiry notices asked for something no longer needed. Their rows stay
// (ADR-0086); the list and its count leave them out.
const retiredTypes = { notIn: ['payout_qr_expiring', 'payout_qr_expired'] };

export const createNotificationStore = (prisma: PrismaClient) => ({
  record: recordNotification,
  findPage: (input: {
    accountId: string;
    after: NotificationCursor | null;
    limit: number;
    /** Only notifications created from then on (walkthrough n.º 10). */
    since?: Date;
  }): Promise<NotificationRecord[]> =>
    prisma.notification
      .findMany({
        where: {
          accountId: input.accountId,
          deletedAt: null,
          type: retiredTypes,
          ...(input.since === undefined
            ? {}
            : { createdAt: { gte: input.since } }),
          ...(input.after === null
            ? {}
            : {
                OR: [
                  { createdAt: { lt: input.after.createdAt } },
                  {
                    createdAt: input.after.createdAt,
                    id: { lt: input.after.id },
                  },
                ],
              }),
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: input.limit,
        select: notificationSelect,
      })
      .then((rows) =>
        rows.map((row) => ({ ...row, category: categoryNames[row.category] })),
      ),
  countUnread: (accountId: string, since?: Date): Promise<number> =>
    prisma.notification.count({
      where: {
        accountId,
        readAt: null,
        deletedAt: null,
        type: retiredTypes,
        ...(since === undefined ? {} : { createdAt: { gte: since } }),
      },
    }),
  // Walkthrough n.º 10: removing hides one of her own notifications; nothing
  // is deleted (ADR-0086), and «Deshacer» clears the mark while it is fresh.
  remove: (input: {
    notificationId: string;
    accountId: string;
    removedAt: Date;
  }): Promise<number> =>
    prisma.notification
      .updateMany({
        where: {
          id: input.notificationId,
          accountId: input.accountId,
          deletedAt: null,
        },
        data: { deletedAt: input.removedAt },
      })
      .then((result) => result.count),
  restore: (input: {
    notificationId: string;
    accountId: string;
    removedSince: Date;
  }): Promise<number> =>
    prisma.notification
      .updateMany({
        where: {
          id: input.notificationId,
          accountId: input.accountId,
          deletedAt: { gte: input.removedSince },
        },
        data: { deletedAt: null },
      })
      .then((result) => result.count),
  /**
   * Counts one she had read already, and leaves the hour she did: the phone
   * keeps the notice, and the app opens nothing for one it cannot find.
   */
  markRead: async (input: {
    notificationId: string;
    accountId: string;
    readAt: Date;
  }): Promise<number> => {
    const own = { id: input.notificationId, accountId: input.accountId };
    await prisma.notification.updateMany({
      where: { ...own, readAt: null },
      data: { readAt: input.readAt },
    });
    return prisma.notification.count({ where: own });
  },
  markAllRead: (input: { accountId: string; readAt: Date }): Promise<number> =>
    prisma.notification
      .updateMany({
        where: { accountId: input.accountId, readAt: null },
        data: { readAt: input.readAt },
      })
      .then((result) => result.count),
});

export type NotificationStore = ReturnType<typeof createNotificationStore>;
