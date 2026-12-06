import { ObservationError } from './observation-errors';
import { AdministratorObservationController } from './observation.controller';

const bearer = 'Bearer AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
const paymentId = '11111111-1111-4111-8111-111111111111';
const principal = {
  accountId: 'administrator-account',
  authenticationSessionId: 'authentication-session-id',
  identity: {
    kind: 'staff',
    staffMemberId: 'administrator-id',
    role: 'administrator',
    branchIds: [],
  },
};
const observed = {
  paymentId,
  observationId: '22222222-2222-4222-8222-222222222222',
  reason: 'El banco no muestra la transferencia.',
  observedAt: new Date('2026-12-04T15:20:00.000Z'),
};

// Booking ADR-0015: «Observar pago» from the Staff app's read-only review.
describe('AdministratorObservationController.observe', () => {
  const controllerWith = (observe: jest.Mock) =>
    new AdministratorObservationController(
      {
        observe,
        submitRegularization: jest.fn(),
        decideRegularization: jest.fn(),
      },
      jest.fn().mockResolvedValue(principal),
    );

  it('observes with the reason and answers the Observation', async () => {
    const observe = jest.fn().mockResolvedValue(observed);
    await expect(
      controllerWith(observe).observe(paymentId, bearer, {
        reason: observed.reason,
      }),
    ).resolves.toEqual({
      ...observed,
      observedAt: '2026-12-04T15:20:00.000Z',
    });
    expect(observe).toHaveBeenCalledWith(
      { paymentId, reason: observed.reason },
      principal,
    );
  });

  it.each([
    ['a bad identifier', 'nope', { reason: 'No llegó' }],
    ['no reason', paymentId, {}],
    ['a reason over 300 characters', paymentId, { reason: 'x'.repeat(301) }],
  ])('answers 400 for %s', async (_case, id, body) => {
    const observe = jest.fn();
    await expect(
      controllerWith(observe).observe(id, bearer, body),
    ).rejects.toMatchObject({ status: 400 });
    expect(observe).not.toHaveBeenCalled();
  });

  it('answers the refusal with its code', async () => {
    const observe = jest
      .fn()
      .mockRejectedValue(new ObservationError('payment_already_observed'));
    await expect(
      controllerWith(observe).observe(paymentId, bearer, { reason: 'No' }),
    ).rejects.toMatchObject({
      status: 409,
      response: { code: 'payment_already_observed' },
    });
  });
});
