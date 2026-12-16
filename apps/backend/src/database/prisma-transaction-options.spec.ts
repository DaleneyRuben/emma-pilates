import { prismaTransactionOptions } from './prisma-transaction-options';

describe('Prisma transaction options', () => {
  it('waits up to 10 s to start a transaction, well past the 2 s default', () => {
    expect(prismaTransactionOptions.maxWait).toBe(10_000);
  });

  it('lets a started transaction run at least as long as it may wait to start', () => {
    expect(prismaTransactionOptions.timeout).toBeGreaterThanOrEqual(
      prismaTransactionOptions.maxWait,
    );
  });
});
