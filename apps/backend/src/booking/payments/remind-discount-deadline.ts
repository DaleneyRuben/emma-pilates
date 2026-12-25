import type { PrismaClient } from '../../generated/prisma/client';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import type { ActiveFounderFacts } from './end-lapsed-founder-memberships';
import {
  founderRenewalDeadline,
  type FounderRules,
} from './founder-membership';
import { discountEndingNotice } from './founder-notices';

const noticeDays = 2;
const dayMilliseconds = 24 * 60 * 60 * 1_000;

type Moment = {
  today: Date;
  /** The 09:00 morning the notice is stamped and pushed with. */
  occurredAt: Date;
};

/**
 * Owner, 2026-12-23 (idea 9): two days before the last start that keeps her
 * discount she is told, once for each deadline. A day whose pass was missed,
 * or a purchase that expired since, still tells her while there is time. A
 * next plan is `nextStart`; one in review or still open is `undecided`.
 */
export const remindDiscountDeadline =
  (
    prisma: PrismaClient,
    recordNotification: NotificationRecorder,
    rules: FounderRules,
    { today, occurredAt }: Moment,
  ) =>
  async (membership: ActiveFounderFacts): Promise<void> => {
    const { accountId, clientId, latestRealEnd, nextStart } = membership;
    if (accountId === null || latestRealEnd === null || nextStart !== null) {
      return;
    }
    if ((membership.undecided ?? []).length > 0) return;
    const deadline = founderRenewalDeadline(latestRealEnd, rules);
    const daysLeft = (deadline.getTime() - today.getTime()) / dayMilliseconds;
    if (daysLeft > noticeDays || daysLeft < 0) return;
    const runningPauses = await prisma.healthPause.count({
      where: {
        clientId,
        deletedAt: null,
        startsOn: { lte: today },
        endsOn: { gte: today },
      },
    });
    if (runningPauses > 0) return;
    await prisma.$transaction((transaction) =>
      recordNotification(transaction, {
        accountId,
        category: 'reminder',
        type: 'founder_discount_ending',
        businessEventKey: `founder-discount-ending:${membership.id}:${deadline.toISOString().slice(0, 10)}`,
        ...discountEndingNotice(rules, deadline),
        destination: { type: 'subscription', id: null },
        occurredAt,
      }),
    );
  };
