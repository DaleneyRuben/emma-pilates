import { raceForPlace } from './booking-race';

const commitConflict = () =>
  Object.assign(new Error('TransactionWriteConflict'), {
    name: 'DriverAdapterError',
    cause: { originalCode: '40001', kind: 'TransactionWriteConflict' },
  });

// OBS20: a Booking that keeps losing the race for a place answers 409
// session_full instead of a 500.
describe('raceForPlace', () => {
  const sleep = jest.fn().mockResolvedValue(undefined);

  it('returns the Booking once a retry commits', async () => {
    const execute = jest
      .fn()
      .mockRejectedValueOnce(commitConflict())
      .mockResolvedValueOnce({ id: 'booking-id' });

    await expect(raceForPlace(execute, { sleep })).resolves.toEqual({
      id: 'booking-id',
    });
  });

  // Each round commits only one racer for a Session, so a Client can lose
  // more rounds than the shared five attempts while places remain.
  it('keeps racing while other Clients take places ahead of it', async () => {
    const execute = jest.fn();
    for (let lost = 0; lost < 11; lost += 1) {
      execute.mockRejectedValueOnce(commitConflict());
    }
    execute.mockResolvedValueOnce({ id: 'booking-id' });

    await expect(raceForPlace(execute, { sleep })).resolves.toEqual({
      id: 'booking-id',
    });
    expect(execute).toHaveBeenCalledTimes(12);
  });

  it('reports a full Session when every retry conflicts', async () => {
    const execute = jest.fn().mockRejectedValue(commitConflict());

    await expect(raceForPlace(execute, { sleep })).rejects.toThrow(
      'Session is full',
    );
    expect(execute).toHaveBeenCalledTimes(20);
  });

  it('passes any other failure through', async () => {
    const failure = new Error('No eligible Subscription');
    const execute = jest.fn().mockRejectedValue(failure);

    await expect(raceForPlace(execute, { sleep })).rejects.toBe(failure);
  });
});
