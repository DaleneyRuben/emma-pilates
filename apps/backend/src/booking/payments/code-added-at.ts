import type { Prisma } from '../../generated/prisma/client';

export type CodeAddedReader = Pick<
  Prisma.TransactionClient,
  'auditRecord' | 'referralCode'
>;

const codeIn = (metadata: Prisma.JsonValue, key: string): string | null => {
  const value =
    metadata !== null &&
    typeof metadata === 'object' &&
    !Array.isArray(metadata)
      ? metadata[key]
      : null;
  return typeof value === 'string' ? value : null;
};

/**
 * Every time the desk gave each of these friends a code of that host, read from
 * the audit of the correction. A friend who registered with it is not here, and
 * neither is a correction from one code of the host to another of hers.
 */
export const readCodesAddedAt = async (
  reader: CodeAddedReader,
  hostClientId: string,
  friendClientIds: readonly string[],
): Promise<Map<string, Date[]>> => {
  const corrections = await reader.auditRecord.findMany({
    where: {
      targetType: 'client',
      targetId: { in: [...friendClientIds] },
      actionCode: 'client_acquisition.corrected',
    },
    orderBy: [{ occurredAt: 'asc' }, { id: 'asc' }],
    select: { targetId: true, occurredAt: true, metadata: true },
  });
  if (corrections.length === 0) return new Map();
  const codes = await reader.referralCode.findMany({
    where: { clientId: hostClientId },
    select: { code: true },
  });
  const hers = new Set<string | null>(codes.map(({ code }) => code));
  const added = new Map<string, Date[]>();
  for (const { targetId, occurredAt, metadata } of corrections) {
    if (
      targetId !== null &&
      hers.has(codeIn(metadata, 'referralCode')) &&
      !hers.has(codeIn(metadata, 'previousReferralCode'))
    ) {
      added.set(targetId, [...(added.get(targetId) ?? []), occurredAt]);
    }
  }
  return added;
};
