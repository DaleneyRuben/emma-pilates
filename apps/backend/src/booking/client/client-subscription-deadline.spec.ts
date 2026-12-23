import { loadClientSubscription } from './client-subscription';

const today = new Date('2026-09-21T00:00:00.000Z');
const day = 24 * 60 * 60 * 1_000;
const principal = {
  accountId: 'account-id',
  authenticationSessionId: 'authentication-session-id',
  identity: { kind: 'client' as const, clientId: 'client-id' },
};
const subscription = (endsInDays: number) => ({
  id: 'subscription-id',
  planName: 'Paquete de 8 clases',
  originalClassAllowance: 8,
  remainingClassAllowance: 5,
  startsOn: new Date(today.getTime() - 10 * day),
  endsOn: new Date(today.getTime() + endsInDays * day),
});

describe('the last day that keeps her discount', () => {
  it('names the founder renewal deadline from the current Subscription real end', async () => {
    const active = subscription(4);

    await expect(
      loadClientSubscription({
        principal,
        today,
        findActiveSubscription: jest.fn().mockResolvedValue(active),
        findLatestSubscription: jest.fn(),
        findFutureSubscription: jest.fn().mockResolvedValue(null),
        readFounderRenewalDeadline: jest.fn().mockResolvedValue('2026-10-03'),
      }),
    ).resolves.toEqual({
      status: 'active',
      subscription: active,
      nextSubscription: null,
      founderRenewalDeadline: '2026-10-03',
      freeze: null,
      canRequestFreeze: false,
    });
  });

  it('keeps naming the deadline once the Plan ended', async () => {
    const ended = subscription(-2);

    await expect(
      loadClientSubscription({
        principal,
        today,
        findActiveSubscription: jest.fn().mockResolvedValue(null),
        findLatestSubscription: jest.fn().mockResolvedValue(ended),
        findFutureSubscription: jest.fn().mockResolvedValue(null),
        readFounderRenewalDeadline: jest.fn().mockResolvedValue('2026-09-27'),
      }),
    ).resolves.toMatchObject({
      status: 'expired',
      founderRenewalDeadline: '2026-09-27',
    });
  });
});
