import { addCivilDays, boliviaDate } from '../time/bolivia-time';
import { classesRanOutKey } from './classes-ran-out-notice';
import { dateTriggeredPushInstant } from './date-triggered-push';
import type { PrismaClient } from '../generated/prisma/client';
import {
  recordNotification as defaultNotificationRecorder,
  type NotificationRecorder,
} from './prisma-notification-store';
import {
  expiryReminderKey,
  remindExpiringSubscriptions,
} from './remind-expiring-subscriptions';

const forNewEnd = <Candidate extends { endsOn: Date }>(
  candidate: Candidate,
) => ({ ...candidate, movedEndsOn: candidate.endsOn });

export const createSubscriptionReminderJob = (
  prisma: PrismaClient,
  now: () => Date = () => new Date(),
  recordNotification: NotificationRecorder = defaultNotificationRecorder,
) => ({
  execute: () => {
    const instant = now();
    const occurredAt = dateTriggeredPushInstant(instant);
    if (occurredAt === null) return Promise.resolve({ reminded: 0 });
    return remindExpiringSubscriptions({
      today: boliviaDate(instant),
      // Already reminded Subscriptions are excluded, so a day the job misses
      // is recovered the next day instead of waiting for an exact date. A
      // Guest Pass or Courtesy Access is not renewed, and a Client whose next
      // Plan is already queued has renewed: neither is reminded.
      findSubscriptionsEndingWithin: async (today) => {
        const subscriptions = await prisma.subscription.findMany({
          where: {
            state: 'ACTIVE',
            endsOn: { gte: today, lte: addCivilDays(today, 3) },
            NOT: { payment: { is: { method: 'COURTESY' } } },
          },
          select: {
            id: true,
            endsOn: true,
            client: {
              select: {
                account: { select: { id: true } },
                // One moves its own plan and every plan after it.
                healthPauses: {
                  where: { deletedAt: null },
                  select: { id: true },
                  take: 1,
                },
                freezes: {
                  where: { deletedAt: null, state: 'APPROVED' },
                  orderBy: { decidedAt: 'desc' },
                  select: { decidedAt: true },
                  take: 1,
                },
                subscriptions: {
                  where: {
                    state: 'ACTIVE',
                    endedByVoid: false,
                    startsOn: { gt: today },
                    NOT: { payment: { is: { method: 'COURTESY' } } },
                  },
                  select: { startsOn: true },
                },
              },
            },
          },
        });
        const candidates = subscriptions.flatMap((subscription) =>
          subscription.client.account === null ||
          subscription.client.subscriptions.some(
            (next) => next.startsOn.getTime() > subscription.endsOn.getTime(),
          )
            ? []
            : [
                {
                  id: subscription.id,
                  accountId: subscription.client.account.id,
                  endsOn: subscription.endsOn,
                  frozenAt: subscription.client.freezes[0]?.decidedAt ?? null,
                  movedEndsOn:
                    subscription.client.healthPauses.length === 0
                      ? null
                      : subscription.endsOn,
                },
              ],
        );
        if (candidates.length === 0) return [];

        const alreadySent = await prisma.notification.findMany({
          where: {
            OR: [
              {
                type: 'subscription_expiring',
                deletedAt: null,
                businessEventKey: {
                  in: candidates.flatMap((candidate) => [
                    expiryReminderKey(candidate),
                    expiryReminderKey(forNewEnd(candidate)),
                  ]),
                },
              },
              // Whoever was told she has no classes left was asked to renew.
              {
                businessEventKey: {
                  in: candidates.map(({ id }) => classesRanOutKey(id)),
                },
              },
            ],
          },
          select: { businessEventKey: true, createdAt: true },
        });
        const sentAt = new Map(
          alreadySent.map((notice) => [
            notice.businessEventKey,
            notice.createdAt,
          ]),
        );

        return candidates
          .filter(({ id }) => !sentAt.has(classesRanOutKey(id)))
          .map((candidate) => {
            // With a Freeze the key says which end it was, so an approval
            // after a reminder sends one more. One already sent after an old
            // approval, without that key, is not repeated.
            const reminded = sentAt.get(expiryReminderKey(candidate));
            return candidate.frozenAt === null ||
              (reminded !== undefined && reminded >= candidate.frozenAt)
              ? candidate
              : forNewEnd(candidate);
          })
          .filter((candidate) => !sentAt.has(expiryReminderKey(candidate)));
      },
      // The push is queued in the same transaction as the inbox entry.
      record: (notification) =>
        prisma.$transaction((transaction) =>
          recordNotification(transaction, { ...notification, occurredAt }),
        ),
    });
  },
});
