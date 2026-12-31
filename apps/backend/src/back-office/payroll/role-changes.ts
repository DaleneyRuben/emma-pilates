import type { PrismaClient } from '../../generated/prisma/client';
import { addCivilDays, boliviaDate } from '../../time/bolivia-time';

type RoleChange = {
  staffMemberId: string;
  previousRole: string;
  role: string;
  occurredAt: Date;
};

const isRoles = (
  value: unknown,
): value is { previousRole: string; role: string } =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as { previousRole?: unknown }).previousRole === 'string' &&
  typeof (value as { role?: unknown }).role === 'string';

/** Every change of Role, the oldest first: its audit is the only history. */
const readRoleChanges = async (prisma: PrismaClient): Promise<RoleChange[]> => {
  const records = await prisma.auditRecord.findMany({
    where: { actionCode: 'staff_member.role_changed' },
    orderBy: { occurredAt: 'asc' },
    select: { targetId: true, metadata: true, occurredAt: true },
  });
  if (records.length === 0) return [];
  const accounts = await prisma.account.findMany({
    where: {
      id: {
        in: records.flatMap(({ targetId }) =>
          targetId === null ? [] : [targetId],
        ),
      },
      staffMemberId: { not: null },
    },
    select: { id: true, staffMemberId: true },
  });
  const staffOf = new Map(
    accounts.map((account) => [account.id, account.staffMemberId as string]),
  );
  return records.flatMap(({ targetId, metadata, occurredAt }) => {
    const staffMemberId = staffOf.get(targetId ?? '');
    return staffMemberId === undefined || !isRoles(metadata)
      ? []
      : [
          {
            staffMemberId,
            previousRole: metadata.previousRole,
            role: metadata.role,
            occurredAt,
          },
        ];
  });
};

export type FormerTrainer = {
  id: string;
  createdAt: Date;
  /** The day after her last one as a Trainer. */
  until: Date;
};

/**
 * Who taught and has another Role now: the classes she gave until that day
 * are still paid (audit V03-02).
 */
export const readFormerTrainers = async (
  prisma: PrismaClient,
): Promise<FormerTrainer[]> => {
  const lastDays = new Map(
    (await readRoleChanges(prisma))
      .filter((change) => change.previousRole === 'trainer')
      .map((change) => [
        change.staffMemberId,
        addCivilDays(boliviaDate(change.occurredAt), 1),
      ]),
  );
  if (lastDays.size === 0) return [];
  const staff = await prisma.staffMember.findMany({
    where: {
      id: { in: [...lastDays.keys()] },
      role: { not: 'TRAINER' },
      deletedAt: null,
    },
    select: { id: true, createdAt: true },
  });
  return staff.map((member) => ({
    ...member,
    until: lastDays.get(member.id) as Date,
  }));
};

/** The day each one changed to `role`; absent for who began with it. */
export const readRoleStartDays = async (
  prisma: PrismaClient,
  role: string,
): Promise<Map<string, Date>> =>
  new Map(
    (await readRoleChanges(prisma))
      .filter((change) => change.role === role)
      .map((change) => [change.staffMemberId, boliviaDate(change.occurredAt)]),
  );
