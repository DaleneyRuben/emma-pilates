import { loadClientSubscription } from './client-subscription';

const today = new Date('2026-09-21T00:00:00.000Z');

const load = (remainingClassAllowance: number, ranOut: boolean) =>
  loadClientSubscription({
    principal: {
      accountId: 'account-id',
      authenticationSessionId: 'authentication-session-id',
      identity: { kind: 'client', clientId: 'client-id' },
    },
    today,
    findActiveSubscription: jest.fn().mockResolvedValue({
      id: 'subscription-id',
      planName: 'Paquete de 8 clases',
      originalClassAllowance: 8,
      remainingClassAllowance,
      startsOn: new Date('2026-09-11T00:00:00.000Z'),
      endsOn: new Date('2026-10-03T00:00:00.000Z'),
    }),
    findLatestSubscription: jest.fn(),
    findFutureSubscription: jest.fn().mockResolvedValue(null),
    readClassesRanOut: jest.fn().mockResolvedValue(ranOut),
  });

describe('a Plan in force whose classes ran out', () => {
  it('is said only when it is so', async () => {
    await expect(load(0, true)).resolves.toMatchObject({ classesRanOut: true });
    await expect(load(0, false)).resolves.not.toHaveProperty('classesRanOut');
    await expect(load(3, false)).resolves.not.toHaveProperty('classesRanOut');
  });
});
