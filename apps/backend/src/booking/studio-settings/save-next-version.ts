import { randomUUID } from 'node:crypto';
import type { Prisma } from '../../generated/prisma/client';
import type { StudioSettings } from './studio-settings';

/**
 * A version is history and never changes, so every change is a whole new one
 * (ADR-0101). What the rules form does not carry, such as the announcement of
 * booking ADR-0022, comes along from the version before.
 */
export const saveNextVersion = async (
  transaction: Prisma.TransactionClient,
  input: {
    id?: string;
    accountId: string;
    at: Date;
    values?: StudioSettings;
    announces?: true;
  },
): Promise<{ id: string; version: number }> => {
  const current = await transaction.studioSettingsVersion.findFirstOrThrow({
    orderBy: { version: 'desc' },
  });
  const { openingDate, ...values } = input.values ?? {
    openingDate: undefined,
  };
  return transaction.studioSettingsVersion.create({
    data: {
      ...current,
      version: current.version + 1,
      ...values,
      ...(openingDate === undefined
        ? {}
        : {
            openingDate:
              openingDate === null
                ? null
                : new Date(`${openingDate}T00:00:00.000Z`),
          }),
      ...(input.announces === true
        ? {
            bookingAnnouncedAt: input.at,
            bookingAnnouncedByAccountId: input.accountId,
          }
        : {}),
      id: input.id ?? randomUUID(),
      createdByAccountId: input.accountId,
      createdAt: input.at,
    },
    select: { id: true, version: true },
  });
};
