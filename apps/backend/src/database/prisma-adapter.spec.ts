import { prismaPoolConfig, prismaSessionOptions } from './prisma-adapter';
import { warmPoolOptions } from './warm-pool';

describe('Prisma adapter pool', () => {
  it('caps the pool at the configured size, pins UTC sessions and keeps connections warm', () => {
    expect(prismaPoolConfig('postgresql://localhost/pilates', 2)).toEqual({
      connectionString: 'postgresql://localhost/pilates',
      max: 2,
      options: prismaSessionOptions,
      ...warmPoolOptions,
    });
  });

  it('tags connections with the owning process', () => {
    expect(
      prismaPoolConfig(
        'postgresql://localhost/pilates',
        3,
        'pilates-api-prisma',
      ),
    ).toMatchObject({ max: 3, application_name: 'pilates-api-prisma' });
  });
});
