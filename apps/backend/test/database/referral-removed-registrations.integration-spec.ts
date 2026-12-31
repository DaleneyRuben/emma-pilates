import { randomUUID } from 'node:crypto';
import { createPrismaOversight } from '../../src/booking/administration/prisma-oversight';
import { createPrismaPaymentCommands } from '../../src/booking/payments/prisma-payment-commands';
import type { AuthenticatedPrincipal } from '../../src/system-identity/authentication/resolve-authenticated-principal';
import { CancelPendingClientRegistration } from '../../src/system-identity/registration/cancel-pending-client-registration';
import { CleanupExpiredPendingAccounts } from '../../src/system-identity/registration/cleanup-expired-pending-accounts';
import { PrismaClientRegistrationUnitOfWork } from '../../src/system-identity/registration/prisma-client-registration-unit-of-work';
import { RegisterClient } from '../../src/system-identity/registration/register-client';
import { AuthenticationLinkCipher } from '../../src/system-identity/security/authentication-link-cipher';
import { authenticationTokens } from '../../src/system-identity/security/authentication-token-service';
import {
  digestTestEmail,
  startRegistrationWorld,
  type RegistrationWorld,
} from './client-registration-test-support';

describe('the friends a host invited', () => {
  let world: RegistrationWorld;
  const start = Date.now() + 120_000;
  const minutes = (n: number) => new Date(start + n * 60_000);
  const gateway = (now: Date) =>
    new PrismaClientRegistrationUnitOfWork({
      prisma: world.prisma,
      boss: world.boss,
      digestEmail: digestTestEmail,
      now: () => now,
    });
  beforeAll(async () => {
    world = await startRegistrationWorld();
  });
  afterAll(async () => {
    await world?.stop();
  });

  const newHost = async () => {
    const { id, referralCode, account } = await world.prisma.client.create({
      data: {
        name: 'Lucía',
        referralCode: `LUCIA${randomUUID().slice(0, 6).toUpperCase()}`,
        account: {
          create: {
            email: `${randomUUID()}@example.com`,
            activatedAt: minutes(0),
          },
        },
      },
      select: {
        id: true,
        referralCode: true,
        account: { select: { id: true } },
      },
    });
    const principal: AuthenticatedPrincipal = {
      accountId: account!.id,
      authenticationSessionId: randomUUID(),
      identity: { kind: 'client', clientId: id },
    };
    return { id, referralCode, principal };
  };
  const register = (email: string, referralCode: string, now: Date) =>
    new RegisterClient({
      unitOfWork: gateway(now),
      passwordHasher: { hash: () => Promise.resolve('argon2id-hash') },
      tokenIssuer: authenticationTokens,
      linkCipher: new AuthenticationLinkCipher(
        'local-test-key',
        Buffer.alloc(32, 7),
      ),
      now: () => now,
      newId: randomUUID,
    }).execute({
      name: 'Carla Rojas',
      email,
      password: 'correct horse battery',
      referralCode,
    });
  const listed = async (
    host: Awaited<ReturnType<typeof newHost>>,
    now: Date,
  ) => {
    const mine = await createPrismaPaymentCommands(world.prisma, {
      now: () => now,
    }).readReferrals(host.principal);
    const desk = await createPrismaOversight(world.prisma, {
      now: () => now,
    }).listReferrals(
      { page: 1, pageSize: 100 },
      {
        accountId: randomUUID(),
        authenticationSessionId: randomUUID(),
        identity: {
          kind: 'staff',
          staffMemberId: randomUUID(),
          role: 'administrator',
          branchIds: [],
        },
      },
    );
    const live = await world.prisma.referral.findMany({
      where: { referrerClientId: host.id },
      select: { id: true },
    });
    const ids = new Set(live.map(({ id }) => id));
    return {
      app: mine.referrals.map(
        ({ referredName, invitationStatus }) =>
          `${referredName} ${invitationStatus}`,
      ),
      web: desk.items.filter(({ referralId }) => ids.has(referralId)).length,
    };
  };

  it('who is still to confirm is listed once', async () => {
    const host = await newHost();
    await register(
      `${randomUUID()}@example.com`,
      host.referralCode,
      minutes(0),
    );
    await expect(listed(host, minutes(1))).resolves.toEqual({
      app: ['Carla R. registered'],
      web: 1,
    });
  });

  it('a registration cancelled before confirming is in neither list', async () => {
    const host = await newHost();
    const { registrationContinuation } = await register(
      `${randomUUID()}@example.com`,
      host.referralCode,
      minutes(0),
    );
    await new CancelPendingClientRegistration({
      gateway: gateway(minutes(1)),
      tokens: authenticationTokens,
      now: () => minutes(1),
      newId: randomUUID,
    }).execute({ registrationContinuation });
    await expect(listed(host, minutes(2))).resolves.toEqual({
      app: [],
      web: 0,
    });
  });

  it('one that expired and was made again is listed once', async () => {
    const host = await newHost();
    const email = `${randomUUID()}@example.com`;
    await register(email, host.referralCode, minutes(0));
    const later = minutes(8 * 24 * 60);
    const { cleaned } = await new CleanupExpiredPendingAccounts({
      gateway: gateway(later),
      now: () => later,
      newId: randomUUID,
    }).execute();
    expect(cleaned).toBeGreaterThan(0);
    const twoWeeks = minutes(14 * 24 * 60);
    await register(email, host.referralCode, twoWeeks);
    await expect(listed(host, twoWeeks)).resolves.toEqual({
      app: ['Carla R. registered'],
      web: 1,
    });
  });
});
