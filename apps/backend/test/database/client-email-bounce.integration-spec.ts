import { jest } from '@jest/globals';
import { createClientEmailBounces } from '../../src/system-identity/email-suppression/bounced-client-email';
import { createPrismaEmailSuppressions } from '../../src/system-identity/email-suppression/prisma-email-suppressions';
import {
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

const digestEmail = (email: string) => Buffer.from(`digest:${email}`);
const bouncedAt = new Date('2026-11-20T15:00:00.000Z');
const now = new Date('2026-11-27T15:00:00.000Z');

// V09-6 (owner, 2026-12-31): an address that bounced is allowed again only by
// the Administrator, and only once the provider would send to it.
describe('allowing a bounced address again', () => {
  let world: EvaluationTestWorld;
  const provider = { remove: jest.fn<(email: string) => Promise<void>>() };
  const bounces = () =>
    createClientEmailBounces({
      prisma: world.prisma,
      digestEmail,
      providerList: provider,
      now: () => now,
    });
  const suppressions = () =>
    createPrismaEmailSuppressions(world.prisma, digestEmail);
  const admin = () => world.principalOf('paola.mendoza@example.com');
  const clientOf = async (email: string) => {
    const { identity } = await world.principalOf(email);
    if (identity.kind !== 'client') throw new Error('Not a Client');
    return { clientId: identity.clientId };
  };
  const suppress = (
    email: string,
    reason: 'HARD_BOUNCE' | 'COMPLAINT',
    providerEventId: string,
  ) =>
    suppressions().record([
      { email, reason, providerEventId, providerOccurredAt: bouncedAt },
    ]);

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
  });
  beforeEach(() => {
    provider.remove.mockReset().mockResolvedValue(undefined);
  });
  afterAll(async () => {
    await world?.stop();
  });

  it('shows the bounce of an active Client and lets email reach her again', async () => {
    const email = 'lucia@example.com';
    const lucia = await clientOf(email);
    await expect(bounces().read(lucia, await admin())).resolves.toEqual({
      ...lucia,
      email,
      bouncedAt: null,
    });
    await suppress(email, 'HARD_BOUNCE', 'msg_lucia');
    await expect(bounces().read(lucia, await admin())).resolves.toMatchObject({
      bouncedAt,
    });

    // Nothing changes while the provider still refuses the address.
    provider.remove.mockRejectedValueOnce(new Error('provider'));
    await expect(bounces().allow(lucia, await admin())).rejects.toThrow(
      'provider',
    );
    await expect(suppressions().isSuppressed(email)).resolves.toBe(true);

    await expect(bounces().allow(lucia, await admin())).resolves.toMatchObject({
      bouncedAt: null,
    });
    expect(provider.remove).toHaveBeenLastCalledWith(email);
    await expect(suppressions().isSuppressed(email)).resolves.toBe(false);
    const { accountId } = await admin();
    await expect(
      world.prisma.auditRecord.findMany({
        where: { actionCode: 'client_email.allowed_after_bounce' },
        select: { actorAccountId: true, targetId: true },
      }),
    ).resolves.toEqual([
      { actorAccountId: accountId, targetId: lucia.clientId },
    ]);

    // The same delivery event again does not block her; a new bounce does.
    await suppress(email, 'HARD_BOUNCE', 'msg_lucia');
    await expect(suppressions().isSuppressed(email)).resolves.toBe(false);
    await suppress(email, 'HARD_BOUNCE', 'msg_lucia_again');
    await expect(suppressions().isSuppressed(email)).resolves.toBe(true);
  });

  it('never offers it to who marked an email as unwanted', async () => {
    const { email, id } = await world.prisma.account.findFirstOrThrow({
      where: { clientId: { not: null }, email: { not: 'lucia@example.com' } },
      select: { email: true, id: true },
    });
    expect(id).toBeDefined();
    await suppress(email, 'COMPLAINT', 'msg_complaint');
    const other = await clientOf(email);
    await expect(bounces().read(other, await admin())).resolves.toMatchObject({
      bouncedAt: null,
    });
    await bounces().allow(other, await admin());
    expect(provider.remove).not.toHaveBeenCalled();
    await expect(suppressions().isSuppressed(email)).resolves.toBe(true);
  });

  it('is only for the Administrator', async () => {
    const lucia = await clientOf('lucia@example.com');
    const others = await world.prisma.account.findMany({
      where: {
        staffMember: { role: { not: 'ADMINISTRATOR' } },
        activatedAt: { not: null },
        disabledAt: null,
      },
      select: { email: true },
    });
    expect(others.length).toBeGreaterThan(0);
    for (const { email } of [...others, { email: 'lucia@example.com' }]) {
      const principal = await world.principalOf(email);
      await expect(bounces().read(lucia, principal)).rejects.toThrow(
        'restricted',
      );
      await expect(bounces().allow(lucia, principal)).rejects.toThrow(
        'restricted',
      );
    }
  });
});
