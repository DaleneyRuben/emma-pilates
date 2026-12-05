import {
  type ClientPause,
  loadClientSubscription,
} from './client-subscription';

const today = new Date('2026-12-04T00:00:00.000Z');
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
const pause: ClientPause = {
  paymentId: 'payment-id',
  reason: 'El banco no muestra la transferencia.',
  observedAt: '2026-12-03T15:00:00.000Z',
  amountDueCentavos: 56_000,
  regularization: 'awaiting_receipt',
};

// Booking ADR-0015 (follow-up 331, C2–C8): Mi plan shows the hold and asks
// her to regularize; a voided sale says when it was voided.
describe('loadClientSubscription with an Observation or a void', () => {
  it('shows the hold and offers no Freeze while it lasts', async () => {
    const readPause = jest.fn().mockResolvedValue(pause);

    await expect(
      loadClientSubscription({
        principal,
        today,
        findActiveSubscription: jest.fn().mockResolvedValue(subscription(80)),
        findLatestSubscription: jest.fn(),
        findFutureSubscription: jest.fn().mockResolvedValue(null),
        readPlanDurationDays: jest.fn().mockResolvedValue(90),
        readFreeze: jest.fn().mockResolvedValue(null),
        readPause,
      }),
    ).resolves.toMatchObject({
      status: 'active',
      pause,
      canRequestFreeze: false,
    });
    expect(readPause).toHaveBeenCalledWith('subscription-id');
  });

  it('leaves the hold out when there is none', async () => {
    const view = await loadClientSubscription({
      principal,
      today,
      findActiveSubscription: jest.fn().mockResolvedValue(subscription(80)),
      findLatestSubscription: jest.fn(),
      findFutureSubscription: jest.fn().mockResolvedValue(null),
      readPlanDurationDays: jest.fn().mockResolvedValue(90),
      readPause: jest.fn().mockResolvedValue(null),
    });
    expect(view).not.toHaveProperty('pause');
    expect(view.canRequestFreeze).toBe(true);
  });

  it('says when her latest Plan was voided', async () => {
    const readVoidedOn = jest.fn().mockResolvedValue('2026-12-04');

    await expect(
      loadClientSubscription({
        principal,
        today,
        findActiveSubscription: jest.fn().mockResolvedValue(null),
        findLatestSubscription: jest.fn().mockResolvedValue(subscription(-1)),
        findFutureSubscription: jest.fn(),
        readVoidedOn,
      }),
    ).resolves.toMatchObject({ status: 'expired', voidedOn: '2026-12-04' });
    expect(readVoidedOn).toHaveBeenCalledWith('subscription-id');
  });
});
