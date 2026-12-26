import { randomUUID } from 'node:crypto';
import { PgBoss } from 'pg-boss';
import { PrismaClient } from '../../src/generated/prisma/client';
import { createPrismaAdapter } from '../../src/database/prisma-adapter';
import { toPrismaBytes } from '../../src/database/prisma-bytes';
import { AUTHENTICATION_EMAIL_QUEUE } from '../../src/jobs/authentication-email/authentication-email-job';
import { createPrismaEmailChangeGateway } from '../../src/system-identity/email-change/prisma-email-change-gateway';
import { startDatabaseTestContext } from './database-test-context';

export const now = new Date('2026-09-24T15:00:00.000Z');
export const later = (minutes: number) =>
  new Date(now.getTime() + minutes * 60_000);
const digestEmail = (email: string) => Buffer.from(`digest:${email}`);

export const startEmailChangeWorld = async () => {
  const context = await startDatabaseTestContext();
  const prisma = new PrismaClient({
    adapter: createPrismaAdapter(context.databaseUrl),
  });
  const boss = new PgBoss({
    db: {
      executeSql: async (text, values) => {
        const result = await context.pool.query(text, values);
        return { rows: result.rows };
      },
    },
    schema: 'pgboss',
    migrate: false,
  });
  const gateway = createPrismaEmailChangeGateway(prisma, { boss, digestEmail });

  const activeAccount = async (active = true) => {
    const accountId = randomUUID();
    await prisma.client.create({
      data: {
        name: 'Lucía Fernández',
        referralCode: `ref-${accountId.slice(0, 8)}`,
        account: {
          create: {
            id: accountId,
            email: `${accountId}@example.com`,
            passwordHash: 'hash',
            emailVerifiedAt: active ? later(-60) : null,
            activatedAt: active ? later(-60) : null,
            pendingExpiresAt: active ? null : later(60),
          },
        },
      },
    });
    return { accountId, email: `${accountId}@example.com` };
  };

  const link = (secret = randomUUID()) => {
    const id = randomUUID();
    const job = (
      purpose: 'email_change' | 'email_change_notice',
      accountId: string,
    ) => ({
      version: 1 as const,
      accountId,
      authenticationTokenId: id,
      purpose,
      encryptedLinkSecret: 'ciphertext',
      encryptionKeyId: 'local-key',
    });
    return {
      secret,
      digest: Buffer.from(secret),
      token: { id, digest: Buffer.from(secret), expiresAt: later(24 * 60) },
      job,
    };
  };

  const request = (accountId: string, newEmail: string, at = now) => {
    const issued = link();
    return {
      issued,
      outcome: gateway.request({
        accountId,
        newEmail,
        now: at,
        token: issued.token,
        linkJob: issued.job('email_change', accountId),
        noticeJob: issued.job('email_change_notice', accountId),
      }),
    };
  };

  const jobsFor = async (tokenId: string) =>
    (await boss.findJobs(AUTHENTICATION_EMAIL_QUEUE))
      .filter(
        (job) =>
          (job.data as { authenticationTokenId?: string })
            .authenticationTokenId === tokenId,
      )
      .map((job) => (job.data as { purpose: string }).purpose)
      .sort();

  const throttleEvents = (email: string) =>
    prisma.authenticationThrottleEvent.count({
      where: { recipientDigest: toPrismaBytes(digestEmail(email)) },
    });

  const audits = (accountId: string) =>
    prisma.auditRecord.findMany({
      where: { targetType: 'account', targetId: accountId },
      orderBy: { occurredAt: 'asc' },
    });

  return {
    context,
    prisma,
    boss,
    gateway,
    activeAccount,
    link,
    request,
    jobsFor,
    throttleEvents,
    audits,
    stop: async () => {
      await prisma.$disconnect();
      await context.stop();
    },
  };
};

export type EmailChangeWorld = Awaited<
  ReturnType<typeof startEmailChangeWorld>
>;
