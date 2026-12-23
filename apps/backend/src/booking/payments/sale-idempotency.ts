import { createHash } from 'node:crypto';
import { toPrismaBytes } from '../../database/prisma-bytes';
import { PaymentState, type Prisma } from '../../generated/prisma/client';
import { PaymentRuleError } from './payment-errors';

// ADR-0060 replay window for lost responses.
const retentionMilliseconds = 72 * 60 * 60 * 1_000;

/** Cash and QR at the desk are two commands and one sale: they share its key. */
export const deskSaleCommands = [
  'record_cash_payment',
  'record_front_desk_transfer',
] as const;

export type SaleCommandRecord = {
  accountId: string;
  command: string;
  idempotencyKey: string;
  request: unknown;
};

const hashRequest = (request: unknown): Uint8Array<ArrayBuffer> =>
  toPrismaBytes(createHash('sha256').update(JSON.stringify(request)).digest());

const isDeskSale = (command: string) =>
  (deskSaleCommands as readonly string[]).includes(command);

// The app keeps a desk sale's key after a lost reply. By then administration
// may have voided the sale or rejected its receipt: what comes next under
// that key is a new sale, not the undone one told as a success.
const wasUndone = async (
  transaction: Prisma.TransactionClient,
  stored: Prisma.JsonValue,
): Promise<boolean> => {
  const { id } = stored as { id: string };
  const undone = await transaction.payment.count({
    where: {
      id,
      state: { in: [PaymentState.VOIDED, PaymentState.REJECTED] },
    },
  });
  return undone > 0;
};

/**
 * Inside a sale transaction: answers the stored result of the same request, or
 * does the work and stores its result. A key that already belongs to another
 * request, or to the same desk sale paid the other way, is refused.
 */
export const withSaleIdempotency = async <Result extends Prisma.InputJsonValue>(
  transaction: Prisma.TransactionClient,
  record: SaleCommandRecord,
  now: () => Date,
  work: () => Promise<Result>,
): Promise<Result> => {
  const requestHash = hashRequest(record.request);
  const existing = await transaction.idempotencyRecord.findFirst({
    where: {
      accountId: record.accountId,
      command: isDeskSale(record.command)
        ? { in: [...deskSaleCommands] }
        : record.command,
      idempotencyKey: record.idempotencyKey,
      deletedAt: null,
    },
    select: {
      id: true,
      command: true,
      requestHash: true,
      responseBody: true,
    },
  });

  if (
    existing !== null &&
    isDeskSale(record.command) &&
    (await wasUndone(transaction, existing.responseBody))
  ) {
    await transaction.idempotencyRecord.update({
      where: { id: existing.id },
      data: { deletedAt: now() },
    });
  } else if (existing !== null) {
    if (
      existing.command !== record.command ||
      !Buffer.from(existing.requestHash).equals(Buffer.from(requestHash))
    ) {
      throw new PaymentRuleError(
        'idempotency_key_reused',
        'Idempotency Key was reused with a different request',
      );
    }
    return existing.responseBody as Result;
  }

  const result = await work();
  const createdAt = now();
  await transaction.idempotencyRecord.create({
    data: {
      accountId: record.accountId,
      command: record.command,
      idempotencyKey: record.idempotencyKey,
      requestHash,
      responseStatus: 201,
      responseBody: result,
      createdAt,
      expiresAt: new Date(createdAt.getTime() + retentionMilliseconds),
    },
  });
  return result;
};
