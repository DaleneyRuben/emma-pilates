import type { NewNotification } from './prisma-notification-store';

// The renewal reminder goes out once while 3 days or fewer remain.
const reminderLeadDays = 3;
const dayMilliseconds = 24 * 60 * 60 * 1_000;

export const subscriptionEndsWithinReminderWindow = (
  endsOn: Date,
  today: Date,
): boolean => {
  const latest = new Date(today.getTime() + reminderLeadDays * dayMilliseconds);

  return endsOn >= today && endsOn <= latest;
};

export const expiryReminderPrefix = (subscriptionId: string): string =>
  `subscription-expiring:${subscriptionId}`;

// A plan that a health pause, a Freeze or a closure moved has a new end, so it
// is reminded again, once for each end (booking ADR-0010, ADR-0017, ADR-0024).
export const expiryReminderKey = (subscription: {
  id: string;
  movedEndsOn: Date | null;
}): string =>
  subscription.movedEndsOn === null
    ? expiryReminderPrefix(subscription.id)
    : `${expiryReminderPrefix(subscription.id)}:${subscription.movedEndsOn.toISOString().slice(0, 10)}`;

type RemindExpiringSubscriptionsDependencies = {
  today: Date;
  findSubscriptionsEndingWithin(
    today: Date,
  ): Promise<
    { id: string; accountId: string; endsOn: Date; movedEndsOn: Date | null }[]
  >;
  record(notification: NewNotification): Promise<void>;
};

// A plan reminded again for a new end, or on a day after the job failed, may
// have fewer than the 3 days left.
const daysLeft = (endsOn: Date, today: Date): string => {
  const days = Math.round(
    (endsOn.getTime() - today.getTime()) / dayMilliseconds,
  );
  if (days <= 0) return 'hoy';
  return days === 1 ? 'mañana' : `en ${days} días`;
};

export const remindExpiringSubscriptions = async (
  dependencies: RemindExpiringSubscriptionsDependencies,
): Promise<{ reminded: number }> => {
  const subscriptions = await dependencies.findSubscriptionsEndingWithin(
    dependencies.today,
  );

  for (const subscription of subscriptions) {
    await dependencies.record({
      accountId: subscription.accountId,
      category: 'reminder',
      type: 'subscription_expiring',
      businessEventKey: expiryReminderKey(subscription),
      title: 'Plan por vencer',
      message: `Tu plan vence ${daysLeft(subscription.endsOn, dependencies.today)}. Renueva cuando quieras y elige tu fecha de inicio.`,
      destination: { type: 'subscription', id: subscription.id },
      occurredAt: dependencies.today,
    });
  }

  return { reminded: subscriptions.length };
};
