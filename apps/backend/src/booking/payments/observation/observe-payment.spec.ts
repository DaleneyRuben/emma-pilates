import type { AuthenticatedPrincipal } from '../../../system-identity/authentication/resolve-authenticated-principal';
import { observePayment, type ObservedPayment } from './observe-payment';

type ObserveInput = Parameters<
  Parameters<typeof observePayment>[1]['observe']
>[0];

const staff = (
  role:
    'assistant' | 'administrator' | 'trainer' | 'nutritionist' | 'coordinator',
): AuthenticatedPrincipal => ({
  accountId: `${role}-account`,
  authenticationSessionId: 'session',
  identity: {
    kind: 'staff',
    staffMemberId: `${role}-staff`,
    role,
    branchIds: role === 'administrator' ? [] : ['branch'],
  },
});

const now = new Date('2026-12-04T15:20:00.000Z');

const dependencies = (principal: AuthenticatedPrincipal) => ({
  principal,
  now,
  observe: jest
    .fn<Promise<ObservedPayment>, [ObserveInput]>()
    .mockResolvedValue({
      paymentId: 'payment-id',
      observationId: 'observation-id',
      reason: 'El banco no muestra la transferencia.',
      observedAt: now,
    }),
});

// Booking ADR-0015: the Administrator, who approves transfers, observes one
// whose money did not arrive, with a reason the Client reads.
describe('observePayment', () => {
  it.each(['assistant', 'trainer', 'nutritionist', 'coordinator'] as const)(
    'refuses a %s',
    async (role) => {
      const deps = dependencies(staff(role));
      await expect(
        observePayment({ paymentId: 'payment-id', reason: 'No llegó' }, deps),
      ).rejects.toMatchObject({ code: 'administration_access_denied' });
      expect(deps.observe).not.toHaveBeenCalled();
    },
  );

  it.each(['', '   ', 'x'.repeat(301)])(
    'asks for a reason of 1 to 300 characters (%j)',
    async (reason) => {
      const deps = dependencies(staff('administrator'));
      await expect(
        observePayment({ paymentId: 'payment-id', reason }, deps),
      ).rejects.toMatchObject({
        code: 'observation_reason_required',
        status: 400,
      });
      expect(deps.observe).not.toHaveBeenCalled();
    },
  );

  it('observes with the tidied reason and the Administrator as actor', async () => {
    const deps = dependencies(staff('administrator'));
    await observePayment(
      {
        paymentId: 'payment-id',
        reason: '  El banco   no muestra la transferencia.  ',
      },
      deps,
    );
    expect(deps.observe.mock.calls[0]?.[0]).toMatchObject({
      paymentId: 'payment-id',
      reason: 'El banco no muestra la transferencia.',
      actor: { accountId: 'administrator-account', role: 'ADMINISTRATOR' },
      now,
    });
  });
});
