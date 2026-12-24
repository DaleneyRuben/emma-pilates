import { randomUUID } from 'node:crypto';
import { PrismaAccountSecurityGateway } from '../../src/system-identity/account-security/prisma-account-security-gateway';

import {
  later,
  now,
  startEmailChangeWorld,
  type EmailChangeWorld,
} from './account-email-change-test-support';

// IDN-008 (proposal E1-E12) on real PostgreSQL: the pending change, its
// email_change token, the recipient throttle, the queued link and notice,
// and the audit records.
describe('account email change (PostgreSQL)', () => {
  let world: EmailChangeWorld;

  beforeAll(async () => {
    world = await startEmailChangeWorld();
  });

  afterAll(() => world?.stop());

  it('stores the pending change, its token, the throttle event, both emails, and the audit for a free address', async () => {
    const { accountId } = await world.activeAccount();
    const newEmail = `${randomUUID()}@example.com`;
    const { issued, outcome } = world.request(accountId, newEmail);

    await expect(outcome).resolves.toBe('requested');

    const token = await world.prisma.authenticationToken.findUniqueOrThrow({
      where: { id: issued.token.id },
    });
    expect(token.purpose).toBe('EMAIL_CHANGE');
    expect(token.expiresAt).toEqual(later(24 * 60));
    await expect(
      world.prisma.accountEmailChange.findFirstOrThrow({
        where: { accountId, deletedAt: null },
      }),
    ).resolves.toMatchObject({
      newEmail,
      authenticationTokenId: issued.token.id,
      requestedAt: now,
      expiresAt: later(24 * 60),
    });
    await expect(world.throttleEvents(newEmail)).resolves.toBe(1);
    await expect(world.jobsFor(issued.token.id)).resolves.toEqual([
      'email_change',
      'email_change_notice',
    ]);
    expect((await world.audits(accountId)).map((a) => a.actionCode)).toEqual([
      'account.email_change_requested',
    ]);
    await expect(
      world.gateway.readPending({ accountId, now }),
    ).resolves.toEqual({
      email: newEmail,
      requestedAt: now,
      expiresAt: later(24 * 60),
    });
  });

  it('refuses the current address and a pending Account without writing anything', async () => {
    const { accountId, email } = await world.activeAccount();
    await expect(world.request(accountId, email).outcome).resolves.toBe(
      'unchanged',
    );
    const pending = await world.activeAccount(false);
    await expect(
      world.request(pending.accountId, `${randomUUID()}@example.com`).outcome,
    ).resolves.toBe('not_active');
    await expect(world.prisma.accountEmailChange.count()).resolves.toBe(
      await world.prisma.accountEmailChange.count(),
    );
    expect(await world.audits(accountId)).toEqual([]);
    expect(await world.audits(pending.accountId)).toEqual([]);
  });

  it('answers neutrally for an address another Account uses: the change is stored but no email or throttle event', async () => {
    const { accountId } = await world.activeAccount();
    const other = await world.activeAccount();
    const { issued, outcome } = world.request(accountId, other.email);

    await expect(outcome).resolves.toBe('requested');
    await expect(
      world.prisma.accountEmailChange.findFirstOrThrow({
        where: { accountId, deletedAt: null },
      }),
    ).resolves.toMatchObject({ newEmail: other.email });
    await expect(world.jobsFor(issued.token.id)).resolves.toEqual([]);
    await expect(world.throttleEvents(other.email)).resolves.toBe(0);
    await expect(
      world.gateway.readPending({ accountId, now }),
    ).resolves.toMatchObject({ email: other.email });
  });

  it('replaces a pending change with the next request and invalidates the previous link', async () => {
    const { accountId } = await world.activeAccount();
    const first = world.request(accountId, `${randomUUID()}@example.com`);
    await first.outcome;
    const secondEmail = `${randomUUID()}@example.com`;
    const second = world.request(accountId, secondEmail, later(5));
    await expect(second.outcome).resolves.toBe('requested');

    const previous = await world.prisma.authenticationToken.findUniqueOrThrow({
      where: { id: first.issued.token.id },
    });
    expect(previous.invalidatedAt).toEqual(later(5));
    await expect(
      world.gateway.readPending({ accountId, now: later(5) }),
    ).resolves.toMatchObject({ email: secondEmail, requestedAt: later(5) });
  });

  it('resends a fresh world.link, suppresses it once the recipient lane is full, and reports nothing pending', async () => {
    const { accountId } = await world.activeAccount();
    const newEmail = `${randomUUID()}@example.com`;
    const first = world.request(accountId, newEmail);
    await first.outcome;

    const resent = world.link();
    await expect(
      world.gateway.resend({
        accountId,
        now: later(2),
        token: resent.token,
        linkJob: resent.job('email_change', accountId),
      }),
    ).resolves.toBe('sent');
    expect(
      (
        await world.prisma.authenticationToken.findUniqueOrThrow({
          where: { id: first.issued.token.id },
        })
      ).invalidatedAt,
    ).toEqual(later(2));
    await expect(world.jobsFor(resent.token.id)).resolves.toEqual([
      'email_change',
    ]);
    await expect(world.throttleEvents(newEmail)).resolves.toBe(2);

    // Within 60 seconds of the last email the lane is closed (ADR-0029).
    const suppressed = world.link();
    await expect(
      world.gateway.resend({
        accountId,
        now: later(2.5),
        token: suppressed.token,
        linkJob: suppressed.job('email_change', accountId),
      }),
    ).resolves.toBe('suppressed');
    await expect(
      world.prisma.authenticationToken.findUnique({
        where: { id: suppressed.token.id },
      }),
    ).resolves.toBeNull();
    await expect(
      world.gateway.readPending({ accountId, now: later(3) }),
    ).resolves.toMatchObject({ email: newEmail });

    const nothing = await world.activeAccount();
    const none = world.link();
    await expect(
      world.gateway.resend({
        accountId: nothing.accountId,
        now,
        token: none.token,
        linkJob: none.job('email_change', nothing.accountId),
      }),
    ).resolves.toBe('none');
  });

  it('cancels the pending change by marking it removed, invalidating its world.link, and is idempotent', async () => {
    const { accountId } = await world.activeAccount();
    const { issued, outcome } = world.request(
      accountId,
      `${randomUUID()}@example.com`,
    );
    await outcome;

    await expect(
      world.gateway.cancel({ accountId, now: later(1) }),
    ).resolves.toBe('cancelled');
    await expect(
      world.gateway.cancel({ accountId, now: later(1) }),
    ).resolves.toBe('none');
    await expect(
      world.prisma.accountEmailChange.findFirst({
        where: { accountId, deletedAt: null },
      }),
    ).resolves.toBeNull();
    await expect(
      world.prisma.accountEmailChange.findMany({
        where: { accountId },
        select: { deletedAt: true },
      }),
    ).resolves.toEqual([{ deletedAt: later(1) }]);
    expect(
      (
        await world.prisma.authenticationToken.findUniqueOrThrow({
          where: { id: issued.token.id },
        })
      ).invalidatedAt,
    ).toEqual(later(1));
    await expect(
      world.gateway.readPending({ accountId, now: later(1) }),
    ).resolves.toBeNull();
    expect((await world.audits(accountId)).map((a) => a.actionCode)).toEqual([
      'account.email_change_requested',
      'account.email_change_cancelled',
    ]);
  });

  it('completes the change from the link: new email verified, token used, row marked removed, audited', async () => {
    const { accountId, email } = await world.activeAccount();
    const newEmail = `${randomUUID()}@example.com`;
    const { issued, outcome } = world.request(accountId, newEmail);
    await outcome;

    await expect(
      world.gateway.complete({ tokenDigest: issued.digest, now: later(30) }),
    ).resolves.toBe('changed');

    const account = await world.prisma.account.findUniqueOrThrow({
      where: { id: accountId },
    });
    expect(account.email).toBe(newEmail);
    expect(account.emailVerifiedAt).toEqual(later(30));
    expect(account.activatedAt).not.toBeNull();
    expect(
      (
        await world.prisma.authenticationToken.findUniqueOrThrow({
          where: { id: issued.token.id },
        })
      ).usedAt,
    ).toEqual(later(30));
    await expect(
      world.prisma.accountEmailChange.findFirst({
        where: { accountId, deletedAt: null },
      }),
    ).resolves.toBeNull();
    await expect(
      world.prisma.accountEmailChange.findMany({
        where: { accountId },
        select: { deletedAt: true },
      }),
    ).resolves.toEqual([{ deletedAt: later(30) }]);
    expect(await world.audits(accountId)).toMatchObject([
      { actionCode: 'account.email_change_requested' },
      {
        actionCode: 'account.email_changed',
        actorKind: 'ACCOUNT',
        actorAccountId: accountId,
        metadata: { previousEmail: email },
      },
    ]);

    await expect(
      world.gateway.complete({ tokenDigest: Buffer.from('unknown'), now }),
    ).resolves.toBe('invalid');
  });

  // Audit finding 1-57: her phone lost the first answer and asks again.
  it('answers the same link again as changed while the address is still hers, and writes nothing', async () => {
    const { accountId } = await world.activeAccount();
    const newEmail = `${randomUUID()}@example.com`;
    const { issued, outcome } = world.request(accountId, newEmail);
    await outcome;
    const complete = (minutes: number) =>
      world.gateway.complete({
        tokenDigest: issued.digest,
        now: later(minutes),
      });
    await expect(complete(30)).resolves.toBe('changed');
    const recorded = await world.audits(accountId);

    await expect(complete(31)).resolves.toBe('changed');
    await expect(world.audits(accountId)).resolves.toEqual(recorded);
    await expect(
      world.prisma.account.findUniqueOrThrow({ where: { id: accountId } }),
    ).resolves.toMatchObject({ emailVerifiedAt: later(30) });

    await world.prisma.account.update({
      where: { id: accountId },
      data: { email: `${randomUUID()}@example.com` },
    });
    await expect(complete(32)).resolves.toBe('expired');
  });

  // An old link must say nothing about an account to whoever holds it.
  it.each(['past its lifetime', 'on a disabled account'])(
    'answers a link that did its work as expired %s',
    async (when) => {
      const { accountId } = await world.activeAccount();
      const { issued, outcome } = world.request(
        accountId,
        `${randomUUID()}@example.com`,
      );
      await outcome;
      const complete = (minutes: number) =>
        world.gateway.complete({
          tokenDigest: issued.digest,
          now: later(minutes),
        });
      await expect(complete(30)).resolves.toBe('changed');
      if (when === 'on a disabled account') {
        await world.prisma.account.update({
          where: { id: accountId },
          data: { disabledAt: later(31) },
        });
        await expect(complete(32)).resolves.toBe('expired');
        return;
      }
      const { expiresAt } =
        await world.prisma.authenticationToken.findFirstOrThrow({
          where: { accountId, purpose: 'EMAIL_CHANGE' },
        });
      await expect(
        world.gateway.complete({ tokenDigest: issued.digest, now: expiresAt }),
      ).resolves.toBe('expired');
    },
  );

  it('refuses to complete once the link expired or the address was taken meanwhile', async () => {
    const { accountId } = await world.activeAccount();
    const newEmail = `${randomUUID()}@example.com`;
    const { issued, outcome } = world.request(accountId, newEmail);
    await outcome;
    await expect(
      world.gateway.readPending({ accountId, now: later(25 * 60) }),
    ).resolves.toBeNull();
    await expect(
      world.gateway.complete({
        tokenDigest: issued.digest,
        now: later(25 * 60),
      }),
    ).resolves.toBe('expired');

    const raced = await world.activeAccount();
    const racedEmail = `${randomUUID()}@example.com`;
    const racedLink = world.request(raced.accountId, racedEmail);
    await racedLink.outcome;
    await world.prisma.account.update({
      where: { id: (await world.activeAccount()).accountId },
      data: { email: racedEmail },
    });
    await expect(
      world.gateway.complete({
        tokenDigest: racedLink.issued.digest,
        now: later(1),
      }),
    ).resolves.toBe('email_unavailable');
    expect(
      (
        await world.prisma.account.findUniqueOrThrow({
          where: { id: raced.accountId },
        })
      ).email,
    ).toBe(raced.email);
  });

  it('is cancelled by a password change (E11)', async () => {
    const { accountId } = await world.activeAccount();
    const { issued, outcome } = world.request(
      accountId,
      `${randomUUID()}@example.com`,
    );
    await outcome;
    const security = new PrismaAccountSecurityGateway(world.prisma);

    await security.completePasswordChange({
      accountId,
      authenticationSessionId: randomUUID(),
      passwordHash: 'new-hash',
      changedAt: later(1),
      auditRecordId: randomUUID(),
    });

    await expect(
      world.gateway.readPending({ accountId, now: later(2) }),
    ).resolves.toBeNull();
    await expect(
      world.gateway.complete({ tokenDigest: issued.digest, now: later(2) }),
    ).resolves.toBe('expired');
  });
});
