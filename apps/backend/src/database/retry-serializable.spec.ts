import { retrySerializable } from './retry-serializable';

describe('retrySerializable', () => {
  it('retries a Prisma serialization conflict and returns the committed result', async () => {
    const execute = jest
      .fn()
      .mockRejectedValueOnce({ code: 'P2034' })
      .mockResolvedValueOnce('booking-id');
    const sleep = jest.fn().mockResolvedValue(undefined);

    await expect(
      retrySerializable(execute, { sleep, random: () => 0 }),
    ).resolves.toBe('booking-id');
    expect(execute).toHaveBeenCalledTimes(2);
    expect(sleep).toHaveBeenCalledWith(10);
  });

  // OBS20: racing transactions that back off in step collide again.
  it('spreads each backoff by a random share of it', async () => {
    const execute = jest
      .fn()
      .mockRejectedValueOnce({ code: 'P2034' })
      .mockRejectedValueOnce({ code: 'P2034' })
      .mockResolvedValueOnce('booking-id');
    const sleep = jest.fn().mockResolvedValue(undefined);

    await retrySerializable(execute, { sleep, random: () => 0.5 });

    expect(sleep.mock.calls).toEqual([[15], [30]]);
  });

  it('retries a serialization conflict raised by a raw locking query', async () => {
    const execute = jest
      .fn()
      .mockRejectedValueOnce({
        code: 'P2010',
        meta: {
          driverAdapterError: {
            name: 'DriverAdapterError',
            cause: {
              originalCode: '40001',
              kind: 'TransactionWriteConflict',
            },
          },
        },
      })
      .mockResolvedValueOnce('checked');
    const sleep = jest.fn().mockResolvedValue(undefined);

    await expect(retrySerializable(execute, { sleep })).resolves.toBe(
      'checked',
    );
    expect(execute).toHaveBeenCalledTimes(2);
  });

  // OBS20: a conflict detected at COMMIT reaches the caller as the bare
  // driver adapter error, without a Prisma code.
  it('retries a serialization conflict raised at commit', async () => {
    const conflict = Object.assign(new Error('TransactionWriteConflict'), {
      name: 'DriverAdapterError',
      cause: {
        originalCode: '40001',
        kind: 'TransactionWriteConflict',
      },
    });
    const execute = jest
      .fn()
      .mockRejectedValueOnce(conflict)
      .mockResolvedValueOnce('booking-id');
    const sleep = jest.fn().mockResolvedValue(undefined);

    await expect(retrySerializable(execute, { sleep })).resolves.toBe(
      'booking-id',
    );
    expect(execute).toHaveBeenCalledTimes(2);
  });

  // Prisma reports a raw query's deadlock as P2010, not P2034.
  it('retries a deadlock raised by a raw locking query', async () => {
    const execute = jest
      .fn()
      .mockRejectedValueOnce({
        code: 'P2010',
        meta: { driverAdapterError: { cause: { originalCode: '40P01' } } },
      })
      .mockResolvedValueOnce('moved');
    const sleep = jest.fn().mockResolvedValue(undefined);

    await expect(retrySerializable(execute, { sleep })).resolves.toBe('moved');
    expect(execute).toHaveBeenCalledTimes(2);
  });

  it('does not retry other raw query failures', async () => {
    const failure = {
      code: 'P2010',
      meta: { driverAdapterError: { cause: { originalCode: '23505' } } },
    };
    const execute = jest.fn().mockRejectedValue(failure);

    await expect(retrySerializable(execute)).rejects.toBe(failure);
    expect(execute).toHaveBeenCalledTimes(1);
  });

  // BKM-017: a code claimed under a snapshot taken before another commit.
  it('retries a failure the caller marks as retryable', async () => {
    const execute = jest
      .fn()
      .mockRejectedValueOnce({ code: 'P2002' })
      .mockResolvedValueOnce('staff-id');
    const sleep = jest.fn().mockResolvedValue(undefined);

    await expect(
      retrySerializable(execute, {
        sleep,
        retryAlso: (error) => (error as { code?: string }).code === 'P2002',
      }),
    ).resolves.toBe('staff-id');
    expect(execute).toHaveBeenCalledTimes(2);
  });

  it('does not retry non-transaction failures', async () => {
    const failure = new Error('Session is full');
    const execute = jest.fn().mockRejectedValue(failure);

    await expect(retrySerializable(execute)).rejects.toBe(failure);
    expect(execute).toHaveBeenCalledTimes(1);
  });

  it('stops retrying after five serialization conflicts', async () => {
    const failure = { code: 'P2034' };
    const execute = jest.fn().mockRejectedValue(failure);
    const sleep = jest.fn().mockResolvedValue(undefined);

    await expect(retrySerializable(execute, { sleep })).rejects.toBe(failure);
    expect(execute).toHaveBeenCalledTimes(5);
    expect(sleep).toHaveBeenCalledTimes(4);
  });

  it('retries as many times as the caller allows', async () => {
    const failure = { code: 'P2034' };
    const execute = jest.fn().mockRejectedValue(failure);
    const sleep = jest.fn().mockResolvedValue(undefined);

    await expect(
      retrySerializable(execute, { sleep, maxAttempts: 8 }),
    ).rejects.toBe(failure);
    expect(execute).toHaveBeenCalledTimes(8);
  });

  // A long race must not back off for seconds: the base stops doubling at
  // the fifth attempt's 160 ms.
  it('caps the backoff of a long race', async () => {
    const execute = jest.fn().mockRejectedValue({ code: 'P2034' });
    const sleep = jest.fn().mockResolvedValue(undefined);

    await expect(
      retrySerializable(execute, { sleep, random: () => 0, maxAttempts: 8 }),
    ).rejects.toEqual({ code: 'P2034' });
    expect(sleep.mock.calls).toEqual([
      [10],
      [20],
      [40],
      [80],
      [160],
      [160],
      [160],
    ]);
  });
});
