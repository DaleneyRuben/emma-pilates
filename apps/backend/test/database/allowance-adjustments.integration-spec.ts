import { randomUUID } from 'node:crypto';
import { PrismaClient } from '../../src/generated/prisma/client';
import { createPrismaAdapter } from '../../src/database/prisma-adapter';
import { createAllowanceAdjustmentCommand } from '../../src/booking/payments/allowance-adjustment-provider';
import { recordAllowanceAdjustment } from '../../src/booking/payments/allowance-adjustments';
import { createPrismaPaymentCommands } from '../../src/booking/payments/prisma-payment-commands';
import { applyDevelopmentFixtures } from '../../src/development-fixtures/apply-development-fixtures';
import { buildDevelopmentFixtures } from '../../src/development-fixtures/development-fixtures';
import {
  DatabaseTestContext,
  startDatabaseTestContext,
} from './database-test-context';

const today = new Date('2026-09-21T00:00:00.000Z');
const now = new Date('2026-09-21T15:00:00.000Z');

describe('allowance adjustments', () => {
  let context: DatabaseTestContext;
  let prisma: PrismaClient;

  beforeAll(async () => {
    context = await startDatabaseTestContext();
    prisma = new PrismaClient({
      adapter: createPrismaAdapter(context.databaseUrl),
    });
    await applyDevelopmentFixtures(prisma, {
      fixtures: buildDevelopmentFixtures({ today }),
      passwordHash: 'not-a-real-hash',
    });
  });

  afterAll(async () => {
    await prisma?.$disconnect();
    await context?.stop();
  });

  const lucia = async () => {
    const client = await prisma.client.findFirstOrThrow({
      where: { name: 'Lucía Fernández', deletedAt: null },
      select: {
        id: true,
        subscriptions: {
          where: { state: 'ACTIVE' },
          select: { id: true },
          take: 1,
        },
      },
    });
    const author = await prisma.account.findFirstOrThrow({
      where: { email: 'emma.vargas@example.com', deletedAt: null },
      select: { id: true },
    });
    return {
      clientId: client.id,
      subscriptionId: client.subscriptions[0].id,
      authorAccountId: author.id,
    };
  };

  it('records an adjustment with its audit and refuses a second live gift', async () => {
    const ids = await lucia();

    const recorded = await prisma.$transaction((transaction) =>
      recordAllowanceAdjustment(transaction, {
        ...ids,
        classes: 1,
        reason: 'gift_new_client',
        author: { accountId: ids.authorAccountId, role: 'ADMINISTRATOR' },
        now,
        correlationId: randomUUID(),
      }),
    );

    expect(recorded).toMatchObject({ classes: 1, reason: 'gift_new_client' });
    await expect(
      prisma.auditRecord.findFirst({
        where: { targetId: recorded.id },
        select: { actionCode: true, metadata: true },
      }),
    ).resolves.toMatchObject({
      actionCode: 'allowance_adjustment.recorded',
      metadata: {
        clientId: ids.clientId,
        classes: 1,
        reason: 'gift_new_client',
      },
    });

    await expect(
      prisma.$transaction((transaction) =>
        recordAllowanceAdjustment(transaction, {
          ...ids,
          classes: 1,
          reason: 'gift_new_client',
          author: { accountId: ids.authorAccountId, role: 'ADMINISTRATOR' },
          now,
          correlationId: randomUUID(),
        }),
      ),
    ).rejects.toThrow();
  });

  it('withholds the gift from a founder and still withholds it on the next Payment', async () => {
    const mariana = await prisma.account.findFirstOrThrow({
      where: { email: 'sofia@example.com', deletedAt: null },
      select: { id: true, clientId: true },
    });
    const plan = await prisma.plan.findFirstOrThrow({
      where: { name: 'Paquete de 8 clases' },
      select: { id: true },
    });
    const administrator = await prisma.account.findFirstOrThrow({
      where: { email: 'emma.vargas@example.com', deletedAt: null },
      select: { id: true, staffMemberId: true },
    });
    const branch = await prisma.branch.findFirstOrThrow({
      select: { id: true },
    });
    const commands = createPrismaPaymentCommands(prisma, {
      now: () => now,
    });
    const pay = () =>
      commands.recordCashPayment(
        {
          clientId: mariana.clientId!,
          planId: plan.id,
          branchId: branch.id,
        },
        {
          accountId: administrator.id,
          authenticationSessionId: randomUUID(),
          identity: {
            kind: 'staff',
            staffMemberId: administrator.staffMemberId!,
            role: 'administrator',
            branchIds: [],
          },
        },
        randomUUID(),
      );
    const gifts = () =>
      prisma.allowanceAdjustment.count({
        where: {
          clientId: mariana.clientId!,
          reason: 'GIFT_NEW_CLIENT',
          deletedAt: null,
        },
      });

    // Sofía's first real Payment makes her a founder, so the Gift Class is
    // withheld (owner decision 1). A later real Payment still grants nothing.
    await pay();
    await expect(gifts()).resolves.toBe(0);
    await prisma.subscription.updateMany({
      where: { clientId: mariana.clientId!, state: 'ACTIVE' },
      data: { state: 'EXPIRED', expiredAt: now },
    });
    await pay();
    await expect(gifts()).resolves.toBe(0);
  });

  // ADR-0060: the web sends the same key again when the answer was lost.
  describe('a class return sent twice', () => {
    const send = async (keys: (string | undefined)[], classes = [1, 1]) => {
      const { clientId } = await lucia();
      const account = await prisma.account.findFirstOrThrow({
        where: { email: 'paola.mendoza@example.com' },
        select: { id: true, staffMemberId: true },
      });
      const record = createAllowanceAdjustmentCommand(prisma, () => now);
      const returned = () =>
        prisma.allowanceAdjustment.count({
          where: { clientId, reason: 'CLASS_RETURN', deletedAt: null },
        });
      const before = await returned();
      const answers: string[] = [];
      for (const [index, idempotencyKey] of keys.entries()) {
        const { id } = await record(
          {
            clientId,
            classes: classes[index],
            reason: 'class_return',
            idempotencyKey,
          },
          {
            accountId: account.id,
            authenticationSessionId: 'session',
            identity: {
              kind: 'staff',
              staffMemberId: account.staffMemberId!,
              role: 'administrator',
              branchIds: [],
            },
          },
        );
        answers.push(id);
      }
      return { answers, added: (await returned()) - before };
    };

    it('counts once with the same key and answers the first one', async () => {
      const key = randomUUID();
      const { answers, added } = await send([key, key]);

      expect(added).toBe(1);
      expect(answers[1]).toBe(answers[0]);
    });

    it.each([
      ['two keys', [randomUUID(), randomUUID()]],
      ['no key, as an older page sends it', [undefined, undefined]],
    ])('counts both with %s', async (_, keys) => {
      await expect(send(keys)).resolves.toMatchObject({ added: 2 });
    });

    it('refuses a key used for another number of classes', async () => {
      const key = randomUUID();

      await expect(send([key, key], [1, 2])).rejects.toMatchObject({
        code: 'idempotency_key_reused',
        status: 409,
      });
    });
  });
});
