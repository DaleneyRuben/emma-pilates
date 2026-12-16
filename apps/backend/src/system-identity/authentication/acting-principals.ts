import { randomUUID } from 'node:crypto';
import { StaffRole, type PrismaClient } from '../../generated/prisma/client';
import type { AuthenticatedPrincipal } from './resolve-authenticated-principal';

// Scripts and jobs act through the product's own commands in the name of a
// real Account, exactly as if that person had signed in (android test studio,
// AFT-039's store-review seed and upkeep).
type StaffRoleName = 'administrator' | 'trainer' | 'nutritionist';

const staffSelect = {
  id: true,
  staffMember: {
    select: {
      id: true,
      branchAssignments: {
        where: { deletedAt: null },
        select: { branchId: true },
      },
    },
  },
} as const;

type StaffAccount = {
  id: string;
  staffMember: { id: string; branchAssignments: { branchId: string }[] } | null;
};

export const staffPrincipalOf = (
  account: StaffAccount,
  role: StaffRoleName,
): AuthenticatedPrincipal => ({
  accountId: account.id,
  authenticationSessionId: randomUUID(),
  identity: {
    kind: 'staff',
    staffMemberId: account.staffMember!.id,
    role,
    branchIds: account.staffMember!.branchAssignments.map((a) => a.branchId),
  },
});

/** The oldest Administrator who has activated, if any. */
export const activeAdministrator = async (
  prisma: PrismaClient,
): Promise<AuthenticatedPrincipal | null> => {
  const account = await prisma.account.findFirst({
    where: {
      deletedAt: null,
      disabledAt: null,
      activatedAt: { not: null },
      staffMember: { is: { role: StaffRole.ADMINISTRATOR, deletedAt: null } },
    },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: staffSelect,
  });
  return account === null ? null : staffPrincipalOf(account, 'administrator');
};

export const staffMemberPrincipal = async (
  prisma: PrismaClient,
  staffMemberId: string,
  role: StaffRoleName,
): Promise<AuthenticatedPrincipal> =>
  staffPrincipalOf(
    await prisma.account.findFirstOrThrow({
      where: { staffMemberId, deletedAt: null },
      select: staffSelect,
    }),
    role,
  );

export const clientPrincipal = (account: {
  id: string;
  clientId: string;
}): AuthenticatedPrincipal => ({
  accountId: account.id,
  authenticationSessionId: randomUUID(),
  identity: { kind: 'client', clientId: account.clientId },
});
