import { createDatabasePrisma } from './database-clients';
import { prismaTransactionOptions } from './prisma-transaction-options';

const constructed: unknown[] = [];

jest.mock('../generated/prisma/client', () => ({
  PrismaClient: jest.fn().mockImplementation((options: unknown) => {
    constructed.push(options);
    const client = { $extends: () => client };
    return client;
  }),
}));

describe('database clients', () => {
  it('gives every transaction the shared start and run time limits', () => {
    createDatabasePrisma('worker', {
      DATABASE_URL: 'postgresql://localhost/unused',
      DATABASE_POOL_MAX: 4,
    });

    expect(constructed).toEqual([
      expect.objectContaining({ transactionOptions: prismaTransactionOptions }),
    ]);
  });
});
