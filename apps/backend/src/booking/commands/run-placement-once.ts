import { createHash } from 'node:crypto';
import { BookingState, type Prisma } from '../../generated/prisma/client';

type Placement = { id: string };
type PlacementCommand = 'create_booking' | 'join_waitlist';

const retentionMs = 24 * 60 * 60 * 1_000;

const stillStands = async (
  transaction: Prisma.TransactionClient,
  command: PlacementCommand,
  id: string,
): Promise<boolean> =>
  command === 'create_booking'
    ? (await transaction.booking.count({
        where: { id, state: BookingState.BOOKED },
      })) > 0
    : (await transaction.waitlistEntry.count({
        where: { id, closedAt: null },
      })) > 0;

const storedId = (body: Prisma.JsonValue): string => {
  if (
    typeof body === 'object' &&
    body !== null &&
    'id' in body &&
    typeof body.id === 'string'
  ) {
    return body.id;
  }
  throw new Error('Stored idempotency response is invalid');
};

// ADR-0060: the same key answers the place it took. The apps keep a key while
// its answer is lost, so she may have cancelled that place elsewhere before
// she asks again: then it is asked for anew, never confirmed as it was.
export const runPlacementOnce = async <Result extends Placement | null>(
  transaction: Prisma.TransactionClient,
  input: {
    command: PlacementCommand;
    accountId: string;
    idempotencyKey: string;
    request: { sessionId: string; clientId?: string };
    now: () => Date;
  },
  place: () => Promise<Result>,
): Promise<Result | Placement> => {
  const { command, accountId, idempotencyKey, request } = input;
  const requestHash = createHash('sha256')
    .update(
      JSON.stringify({
        sessionId: request.sessionId,
        clientId: request.clientId ?? null,
      }),
    )
    .digest();
  const existing = await transaction.idempotencyRecord.findFirst({
    where: { accountId, command, idempotencyKey, deletedAt: null },
    select: { id: true, requestHash: true, responseBody: true },
  });
  if (existing !== null) {
    if (!Buffer.from(existing.requestHash).equals(requestHash)) {
      throw new Error('Idempotency Key was reused with a different request');
    }
    const id = storedId(existing.responseBody);
    if (await stillStands(transaction, command, id)) return { id };
  }
  const placed = await place();
  if (placed === null) return placed;
  const createdAt = input.now();
  const response = {
    responseBody: { id: placed.id },
    createdAt,
    expiresAt: new Date(createdAt.getTime() + retentionMs),
  };
  if (existing === null) {
    await transaction.idempotencyRecord.create({
      data: {
        accountId,
        command,
        idempotencyKey,
        requestHash,
        responseStatus: 201,
        ...response,
      },
    });
  } else {
    await transaction.idempotencyRecord.update({
      where: { id: existing.id },
      data: response,
    });
  }
  return placed;
};
