import {
  remindExpiringSubscriptions,
  subscriptionEndsWithinReminderWindow,
} from './remind-expiring-subscriptions';

const today = new Date('2026-09-21T00:00:00.000Z');

describe('remindExpiringSubscriptions', () => {
  it('records one reminder per Subscription ending within three days and not yet reminded', async () => {
    const findSubscriptionsEndingWithin = jest.fn().mockResolvedValue([
      {
        id: 'subscription-1',
        accountId: 'account-1',
        endsOn: new Date('2026-09-24T00:00:00.000Z'),
        movedEndsOn: null,
      },
      {
        id: 'subscription-2',
        accountId: 'account-2',
        endsOn: new Date('2026-09-23T00:00:00.000Z'),
        movedEndsOn: new Date('2026-09-23T00:00:00.000Z'),
      },
    ]);
    const record = jest.fn().mockResolvedValue(undefined);

    await expect(
      remindExpiringSubscriptions({
        today,
        findSubscriptionsEndingWithin,
        record,
      }),
    ).resolves.toEqual({ reminded: 2 });

    expect(findSubscriptionsEndingWithin).toHaveBeenCalledWith(today);
    expect(record).toHaveBeenCalledWith({
      accountId: 'account-1',
      category: 'reminder',
      type: 'subscription_expiring',
      businessEventKey: 'subscription-expiring:subscription-1',
      title: 'Plan por vencer',
      message:
        'Tu plan vence en 3 días. Renueva cuando quieras y elige tu fecha de inicio.',
      destination: { type: 'subscription', id: 'subscription-1' },
      occurredAt: today,
    });
    // A pause moved this one, so its new end has a reminder of its own.
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({
        businessEventKey: 'subscription-expiring:subscription-2:2026-09-23',
      }),
    );
  });

  // Audit finding 4-08: a moved end, or a day the job missed, is told late.
  it.each([
    ['2026-09-21', 'Tu plan vence hoy.'],
    ['2026-09-22', 'Tu plan vence mañana.'],
    ['2026-09-23', 'Tu plan vence en 2 días.'],
    ['2026-09-24', 'Tu plan vence en 3 días.'],
  ])('tells the days that are left when it ends on %s', async (end, first) => {
    const record = jest.fn().mockResolvedValue(undefined);
    await remindExpiringSubscriptions({
      today,
      findSubscriptionsEndingWithin: jest.fn().mockResolvedValue([
        {
          id: 'subscription-1',
          accountId: 'account-1',
          endsOn: new Date(`${end}T00:00:00.000Z`),
          movedEndsOn: null,
        },
      ]),
      record,
    });
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({
        message: `${first} Renueva cuando quieras y elige tu fecha de inicio.`,
      }),
    );
  });

  it('includes a Subscription that ends today or within three days and has no reminder yet', () => {
    const endingInThreeDays = new Date('2026-09-24T00:00:00.000Z');
    const endingTomorrow = new Date('2026-09-22T00:00:00.000Z');
    const endingToday = new Date('2026-09-21T00:00:00.000Z');
    const endingInFourDays = new Date('2026-09-25T00:00:00.000Z');
    const alreadyEnded = new Date('2026-09-20T00:00:00.000Z');

    expect(subscriptionEndsWithinReminderWindow(endingInThreeDays, today)).toBe(
      true,
    );
    expect(subscriptionEndsWithinReminderWindow(endingTomorrow, today)).toBe(
      true,
    );
    expect(subscriptionEndsWithinReminderWindow(endingToday, today)).toBe(true);
    expect(subscriptionEndsWithinReminderWindow(endingInFourDays, today)).toBe(
      false,
    );
    expect(subscriptionEndsWithinReminderWindow(alreadyEnded, today)).toBe(
      false,
    );
  });

  it('does nothing when no Subscription ends within three days', async () => {
    const record = jest.fn();

    await expect(
      remindExpiringSubscriptions({
        today,
        findSubscriptionsEndingWithin: jest.fn().mockResolvedValue([]),
        record,
      }),
    ).resolves.toEqual({ reminded: 0 });
    expect(record).not.toHaveBeenCalled();
  });
});
