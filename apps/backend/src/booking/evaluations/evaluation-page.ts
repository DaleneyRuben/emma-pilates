import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { BookingAccessDeniedError } from '../commands/create-booking';

// Keyset pages shared by the Client's and the Nutritionist's Evaluation lists.
export type Page<Item> = {
  items: Item[];
  hasMore: boolean;
  nextCursor: string | null;
};

const defaultPageSize = 20;
const maxPageSize = 50;

const encodeCursor = (cursor: { startsAt: Date; id: string }): string =>
  Buffer.from(`${cursor.startsAt.toISOString()}|${cursor.id}`).toString(
    'base64url',
  );

export class InvalidEvaluationCursorError extends Error {}

export const decodeCursor = (value: string): { startsAt: Date; id: string } => {
  const [startsAt, id] = Buffer.from(value, 'base64url')
    .toString('utf8')
    .split('|');
  const instant = new Date(startsAt ?? '');
  if (Number.isNaN(instant.getTime()) || !/^[0-9a-f-]{36}$/i.test(id ?? '')) {
    throw new InvalidEvaluationCursorError('Invalid Evaluation cursor');
  }
  return { startsAt: instant, id };
};

export const pageSize = (limit: number | undefined): number =>
  Math.min(Math.max(limit ?? defaultPageSize, 1), maxPageSize);

export const pageOf = <Item>(
  rows: Item[],
  limit: number,
  cursorOf: (item: Item) => { startsAt: Date; id: string },
): Page<Item> => {
  const items = rows.slice(0, limit);
  const hasMore = rows.length > limit;
  const last = items.at(-1);
  return {
    items,
    hasMore,
    nextCursor:
      hasMore && last !== undefined ? encodeCursor(cursorOf(last)) : null,
  };
};

export const requireNutritionist = (
  principal: AuthenticatedPrincipal,
): string => {
  if (
    principal.identity.kind !== 'staff' ||
    principal.identity.role !== 'nutritionist'
  ) {
    throw new BookingAccessDeniedError();
  }
  return principal.identity.staffMemberId;
};
