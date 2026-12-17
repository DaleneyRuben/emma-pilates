import type { PrismaClient } from '../../generated/prisma/client';
import { clientPhotoOf } from '../client/client-photo-of';
import { containsPattern } from '../search-pattern';
import type {
  AssistantClientSummary,
  ClientAccountStatus,
} from './assistant-clients';

export type AssistantClientRepository = {
  searchClients(input: {
    query: string;
    limit: number;
  }): Promise<AssistantClientSummary[]>;
  findClient(clientId: string): Promise<AssistantClientSummary | null>;
};

const clientSelect = {
  id: true,
  name: true,
  phone: true,
  profileImageAssetId: true,
  account: {
    select: {
      email: true,
      activatedAt: true,
      emailVerifiedAt: true,
      disabledAt: true,
    },
  },
} as const;

type ClientRow = {
  id: string;
  name: string;
  phone: string | null;
  profileImageAssetId: string | null;
  account: {
    email: string;
    activatedAt: Date | null;
    emailVerifiedAt: Date | null;
    disabledAt: Date | null;
  } | null;
};

// Shared by every Booking read that shows a Client's Account state.
export const accountStatus = (
  account: NonNullable<ClientRow['account']>,
): ClientAccountStatus => {
  if (account.disabledAt !== null) return 'disabled';
  return account.activatedAt !== null || account.emailVerifiedAt !== null
    ? 'active'
    : 'pending';
};

// Clients without an Account are unreachable for the studio and stay hidden.
const toSummary = (row: ClientRow): AssistantClientSummary | null =>
  row.account === null
    ? null
    : {
        id: row.id,
        name: row.name,
        email: row.account.email,
        phone: row.phone,
        accountStatus: accountStatus(row.account),
        photo: clientPhotoOf(row.profileImageAssetId),
      };

const present = <Value>(value: Value | null): value is Value => value !== null;

export const createAssistantClientRepository = (
  prisma: PrismaClient,
): AssistantClientRepository => ({
  // STAFF-004: names and emails match without accents or case through
  // booking.search_text; LIKE wildcards in the query are matched literally.
  searchClients: async ({ query, limit }) => {
    const pattern = containsPattern(query);
    const matches = await prisma.$queryRaw<{ id: string }[]>`
      SELECT c.id
      FROM booking.clients c
      JOIN system.accounts a ON a.client_id = c.id
      WHERE c.deleted_at IS NULL
        -- AFT-039: like the Administrator's list, so a store-review Client
        -- never takes a slot the wall would then empty.
        AND NOT a.store_review
        AND (booking.search_text(c.name) LIKE booking.search_text(${pattern})
          OR booking.search_text(a.email) LIKE booking.search_text(${pattern})
          OR c.phone ILIKE ${pattern})
      ORDER BY c.name, c.id
      LIMIT ${limit}`;
    const rows = await prisma.client.findMany({
      where: { id: { in: matches.map(({ id }) => id) } },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      select: clientSelect,
    });
    return rows.map(toSummary).filter(present);
  },
  findClient: (clientId) =>
    prisma.client
      .findFirst({
        where: { id: clientId, deletedAt: null },
        select: clientSelect,
      })
      .then((row) => (row === null ? null : toSummary(row))),
});
