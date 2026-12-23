import { sendLifecycleMessages } from './send-lifecycle-messages';

const startsOn = new Date('2026-10-01T00:00:00.000Z');
const today = new Date('2026-10-31T00:00:00.000Z');
// 09:00 on the same day in La Paz, when date-triggered pushes go out.
const occurredAt = new Date('2026-10-31T13:00:00.000Z');

const noBranch = () => Promise.resolve(null);

describe('sendLifecycleMessages', () => {
  it('asks for the review in the notice of the month, and looks for a branch only then', async () => {
    const record = jest.fn().mockResolvedValue(true);
    const findReviewBranch = jest.fn().mockResolvedValue('centro');
    const send = (sinceStart: string) =>
      sendLifecycleMessages({
        today: new Date(sinceStart),
        occurredAt,
        findReviewBranch,
        findFirstRealPlans: () =>
          Promise.resolve([
            {
              clientId: 'client-1',
              accountId: 'account-1',
              startsOn,
              sentMilestones: [],
            },
          ]),
        record,
      });

    await send('2026-10-08T00:00:00.000Z');
    await send('2026-12-30T00:00:00.000Z');
    expect(findReviewBranch).not.toHaveBeenCalled();

    await send('2026-10-31T00:00:00.000Z');
    expect(findReviewBranch).toHaveBeenCalledWith('client-1');
    expect(record).toHaveBeenLastCalledWith(
      expect.objectContaining({
        milestone: 'day_30',
        notification: expect.objectContaining({
          type: 'google_review',
          destination: { type: 'branch', id: 'centro' },
        }) as unknown,
      }),
    );
  });

  it('records each due milestone once with destination none', async () => {
    const record = jest.fn().mockResolvedValue(true);

    await expect(
      sendLifecycleMessages({
        today,
        occurredAt,
        findReviewBranch: noBranch,
        findFirstRealPlans: jest.fn().mockResolvedValue([
          {
            clientId: 'client-1',
            accountId: 'account-1',
            startsOn,
            sentMilestones: [],
          },
        ]),
        record,
      }),
    ).resolves.toEqual({ sent: 1 });

    expect(record).toHaveBeenCalledTimes(2);
    expect(record).toHaveBeenCalledWith({
      clientId: 'client-1',
      accountId: 'account-1',
      milestone: 'week_1',
      notification: null,
    });
    expect(record).toHaveBeenNthCalledWith(2, {
      clientId: 'client-1',
      accountId: 'account-1',
      milestone: 'day_30',
      notification: {
        accountId: 'account-1',
        category: 'reminder',
        type: 'lifecycle_day_30',
        businessEventKey: 'lifecycle:day_30:client-1',
        title: 'Tu primer mes',
        message:
          '¿Qué te gustaría trabajar ahora? Cuéntalo en tu próxima clase.',
        destination: null,
        occurredAt,
      },
    });
  });

  it('skips milestones already sent so a rerun sends nothing twice', async () => {
    const record = jest.fn().mockResolvedValue(true);

    await expect(
      sendLifecycleMessages({
        today,
        occurredAt,
        findReviewBranch: noBranch,
        findFirstRealPlans: jest.fn().mockResolvedValue([
          {
            clientId: 'client-1',
            accountId: 'account-1',
            startsOn,
            sentMilestones: ['week_1', 'day_30'],
          },
        ]),
        record,
      }),
    ).resolves.toEqual({ sent: 0 });
    expect(record).not.toHaveBeenCalled();
  });

  it('counts only inserts that actually recorded a row', async () => {
    const record = jest.fn().mockResolvedValue(false);

    await expect(
      sendLifecycleMessages({
        today,
        occurredAt,
        findReviewBranch: noBranch,
        findFirstRealPlans: jest.fn().mockResolvedValue([
          {
            clientId: 'client-1',
            accountId: 'account-1',
            startsOn,
            sentMilestones: [],
          },
        ]),
        record,
      }),
    ).resolves.toEqual({ sent: 0 });
  });

  it('records the other Clients when one fails, then reports the one that failed', async () => {
    const record = jest.fn(({ clientId }: { clientId: string }) =>
      clientId === 'broken'
        ? Promise.reject(new Error('insert failed'))
        : Promise.resolve(true),
    );
    const plan = (clientId: string) => ({
      clientId,
      accountId: `account-${clientId}`,
      startsOn,
      sentMilestones: ['week_1'],
    });

    await expect(
      sendLifecycleMessages({
        today,
        occurredAt,
        findReviewBranch: noBranch,
        findFirstRealPlans: jest
          .fn()
          .mockResolvedValue([plan('broken'), plan('fine')]),
        record,
      }),
    ).rejects.toThrow('first_90_days failed for 1 item: broken');
    expect(record).toHaveBeenLastCalledWith(
      expect.objectContaining({ clientId: 'fine', milestone: 'day_30' }),
    );
  });
});
