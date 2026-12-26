import { randomUUID } from 'node:crypto';
import type { PrismaClient } from '../../src/generated/prisma/client';
import { applyDevelopmentFixtures } from '../../src/development-fixtures/apply-development-fixtures';
import { buildDevelopmentFixtures } from '../../src/development-fixtures/development-fixtures';
import { PrismaAccountSecurityGateway } from '../../src/system-identity/account-security/prisma-account-security-gateway';
import { boliviaDate } from '../../src/time/bolivia-time';
import {
  startRegistrationWorld,
  type RegistrationWorld,
} from './client-registration-test-support';
import { giveHostPlan } from './host-plan-test-support';

const dayMs = 24 * 60 * 60 * 1_000;
const now = new Date(Date.now() + 60_000);

// Audit finding 4-02: reception registers a friend with a host's code and
// charges her before she opens her activation link. Booking ADR-0021: she
// bought first, so she gets no free class, and her account activates.
describe('activating the account of an invited friend who already has a plan', () => {
  let world: RegistrationWorld;
  let prisma: PrismaClient;

  beforeAll(async () => {
    world = await startRegistrationWorld();
    prisma = world.prisma;
    await applyDevelopmentFixtures(prisma, {
      fixtures: buildDevelopmentFixtures({ today: boliviaDate(now) }),
      passwordHash: 'not-a-real-hash',
    });
  });
  afterAll(() => world?.stop());

  const invite = async () => {
    const code = () => `REF-${randomUUID().slice(0, 8).toUpperCase()}`;
    const host = await prisma.client.create({
      data: { name: 'Anfitriona', referralCode: code() },
    });
    await giveHostPlan(prisma, { clientId: host.id, now });
    const friend = await prisma.client.create({
      data: { name: 'Amiga', referralCode: code() },
    });
    const account = await prisma.account.create({
      data: {
        email: `friend-${randomUUID()}@example.com`,
        clientId: friend.id,
        pendingExpiresAt: new Date(now.getTime() + dayMs),
      },
    });
    await prisma.clientAcquisition.create({
      data: {
        clientId: friend.id,
        declaredChannel: 'FRIEND',
        channel: 'FRIEND',
        referralCode: host.referralCode,
        referrerClientId: host.id,
      },
    });
    const activate = async (completedAt = now) => {
      const tokenDigest = Buffer.from(randomUUID());
      await prisma.authenticationToken.create({
        data: {
          accountId: account.id,
          purpose: 'ACTIVATION',
          tokenDigest,
          issuedAt: new Date(now.getTime() - 60_000),
          expiresAt: new Date(now.getTime() + 3 * dayMs),
        },
      });
      await new PrismaAccountSecurityGateway(prisma).activateAccount({
        tokenDigest,
        passwordHash: 'argon2id-password-hash',
        completedAt,
      });
      const { activatedAt } = await prisma.account.findUniqueOrThrow({
        where: { id: account.id },
      });
      const passes = await prisma.guestPass.count({
        where: { friendClientId: friend.id },
      });
      return { activated: activatedAt !== null, passes };
    };
    return { friend, activate };
  };

  it.each([
    ['a paid plan in force', { method: 'CASH' as const }],
    ['a paid plan that starts later', { startsInDays: 3 }],
    ['a courtesy in force', { method: 'COURTESY' as const }],
  ])('activates it with no guest pass: %s', async (_name, plan) => {
    const { friend, activate } = await invite();
    await giveHostPlan(prisma, { clientId: friend.id, now, ...plan });
    await expect(activate()).resolves.toEqual({ activated: true, passes: 0 });
  });

  it('still opens the pass when what she bought was voided', async () => {
    const { friend, activate } = await invite();
    await giveHostPlan(prisma, {
      clientId: friend.id,
      now,
      voided: true,
      endsInDays: -1,
    });
    await expect(activate()).resolves.toEqual({ activated: true, passes: 1 });
  });
});
