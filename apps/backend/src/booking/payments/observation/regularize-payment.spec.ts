import type { AuthenticatedPrincipal } from '../../../system-identity/authentication/resolve-authenticated-principal';
import {
  decideRegularization,
  submitRegularization,
  type RegularizationGateway,
} from './regularize-payment';

const client: AuthenticatedPrincipal = {
  accountId: 'client-account',
  authenticationSessionId: 'session',
  identity: { kind: 'client', clientId: 'client-id' },
};
const staff = (
  role: 'assistant' | 'administrator' | 'coordinator',
): AuthenticatedPrincipal => ({
  accountId: `${role}-account`,
  authenticationSessionId: 'session',
  identity: {
    kind: 'staff',
    staffMemberId: `${role}-staff`,
    role,
    branchIds: [],
  },
});
const now = new Date('2026-12-04T16:00:00.000Z');
const gateway = (): jest.Mocked<RegularizationGateway> => ({
  submit: jest.fn().mockResolvedValue({
    paymentId: 'payment-id',
    regularizationId: 'regularization-id',
    state: 'pending',
    submittedAt: now,
  }),
  approve: jest.fn().mockResolvedValue(undefined),
  reject: jest.fn().mockResolvedValue(undefined),
});

// Booking ADR-0015: the Client sends the receipt; the Administrator decides.
describe('regularization commands', () => {
  it('lets the Client send a receipt and refuses Staff', async () => {
    const deps = { gateway: gateway(), now };
    await submitRegularization(
      { paymentId: 'payment-id', imageAssetId: 'asset-id' },
      client,
      deps,
    );
    expect(deps.gateway.submit).toHaveBeenCalledWith({
      paymentId: 'payment-id',
      imageAssetId: 'asset-id',
      principal: client,
      now,
    });
    expect(() =>
      submitRegularization(
        { paymentId: 'payment-id', imageAssetId: 'asset-id' },
        staff('administrator'),
        deps,
      ),
    ).toThrow('Booking access is denied');
  });

  it.each(['assistant', 'coordinator'] as const)(
    'refuses a decision by a %s',
    async (role) => {
      const deps = { gateway: gateway(), now };
      await expect(
        decideRegularization(
          { paymentId: 'payment-id', decision: 'approved' },
          staff(role),
          deps,
        ),
      ).rejects.toMatchObject({ code: 'administration_access_denied' });
      expect(deps.gateway.approve).not.toHaveBeenCalled();
    },
  );

  it('approves, and rejects only with a reason', async () => {
    const deps = { gateway: gateway(), now };
    await decideRegularization(
      { paymentId: 'payment-id', decision: 'approved' },
      staff('administrator'),
      deps,
    );
    expect(deps.gateway.approve).toHaveBeenCalledTimes(1);

    await expect(
      decideRegularization(
        { paymentId: 'payment-id', decision: 'rejected', reason: ' ' },
        staff('administrator'),
        deps,
      ),
    ).rejects.toMatchObject({ code: 'observation_reason_required' });
    await decideRegularization(
      {
        paymentId: 'payment-id',
        decision: 'rejected',
        reason: ' El monto no coincide. ',
      },
      staff('administrator'),
      deps,
    );
    expect(deps.gateway.reject.mock.calls[0]?.[0]).toMatchObject({
      paymentId: 'payment-id',
      reason: 'El monto no coincide.',
    });
  });
});
