import { randomUUID } from 'node:crypto';
import { CancelPendingClientRegistration } from '../../src/system-identity/registration/cancel-pending-client-registration';
import { PrismaClientRegistrationUnitOfWork } from '../../src/system-identity/registration/prisma-client-registration-unit-of-work';
import { readPendingRegistrationStatus } from '../../src/system-identity/registration/prisma-pending-registration-status';
import { RegisterClient } from '../../src/system-identity/registration/register-client';
import { authenticationTokens } from '../../src/system-identity/security/authentication-token-service';
import {
  digestTestEmail,
  testLinkCipher,
  startRegistrationWorld,
  type RegistrationWorld,
} from './client-registration-test-support';

describe('what a registration tells about an address', () => {
  let world: RegistrationWorld;
  const now = new Date(Date.now() + 60_000);
  beforeAll(async () => {
    world = await startRegistrationWorld();
    await world.prisma.client.create({
      data: {
        name: 'Mariana Clienta',
        referralCode: 'MARIANALEVE',
        account: {
          create: {
            email: 'mariana.leve@example.com',
            passwordHash: 'hash',
            activatedAt: now,
            emailVerifiedAt: now,
          },
        },
      },
    });
  });
  afterAll(async () => {
    await world?.stop();
  });

  const unitOfWork = () =>
    new PrismaClientRegistrationUnitOfWork({
      prisma: world.prisma,
      boss: world.boss,
      digestEmail: digestTestEmail,
      now: () => now,
    });

  /** What anyone without an account can ask: register, then the status. */
  const probe = async (email: string) => {
    const answer = await new RegisterClient({
      unitOfWork: unitOfWork(),
      passwordHasher: { hash: () => Promise.resolve('argon2id-hash') },
      tokenIssuer: authenticationTokens,
      linkCipher: testLinkCipher(),
      now: () => now,
      newId: randomUUID,
    }).execute({ name: 'Curiosa', email, password: 'correct horse battery' });
    const statusAt = (at: Date) =>
      readPendingRegistrationStatus(world.prisma, {
        registrationContinuation: answer.registrationContinuation,
        now: at,
        digestEmail: digestTestEmail,
        openDecoy: (secret) => testLinkCipher().openDecoy(secret),
      });
    return {
      fields: Object.keys(answer).sort(),
      size: answer.registrationContinuation.length,
      statusAt,
      status: await statusAt(now),
      cancel: () =>
        new CancelPendingClientRegistration({
          gateway: unitOfWork(),
          tokens: authenticationTokens,
          now: () => now,
          newId: randomUUID,
        }).execute(answer),
    };
  };

  it('registering answers the same for both addresses', async () => {
    const known = await probe('mariana.leve@example.com');
    const free = await probe(`${randomUUID()}@example.com`);
    expect([known.fields, known.size]).toEqual([free.fields, free.size]);
  });

  it('the status answers the same whether the address has an account', async () => {
    const known = await probe('mariana.leve@example.com');
    const free = await probe(`${randomUUID()}@example.com`);
    expect(known.status).toBe(free.status);
  });

  it('answers the same after cancelling it, and once its week is over', async () => {
    const known = await probe('mariana.leve@example.com');
    const free = await probe(`${randomUUID()}@example.com`);
    await known.cancel();
    await free.cancel();
    const later = new Date(now.getTime() + 8 * 24 * 60 * 60_000);
    for (const [at, status] of [
      [now, 'pending'],
      [later, 'expired'],
    ] as const) {
      await expect(known.statusAt(at)).resolves.toBe(status);
      await expect(free.statusAt(at)).resolves.toBe(status);
    }
  });
});
