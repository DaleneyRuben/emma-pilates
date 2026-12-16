import { StaffRole, type PrismaClient } from '../../../generated/prisma/client';
import {
  activeAdministrator,
  staffMemberPrincipal,
  staffPrincipalOf,
} from '../../../system-identity/authentication/acting-principals';
import type { AuthenticatedPrincipal } from '../../../system-identity/authentication/resolve-authenticated-principal';

export { activeAdministrator };

// Every write is made, and audited, in the name of the studio's Administrator:
// the oldest one who activated, or else the one this script just invited,
// exactly as if she had done it on the admin web.
export const actingAdministrator = async (
  prisma: PrismaClient,
  administratorEmail: string,
): Promise<AuthenticatedPrincipal> => {
  const active = await activeAdministrator(prisma);
  if (active !== null) return active;
  const account = await prisma.account.findFirst({
    where: {
      email: administratorEmail,
      deletedAt: null,
      staffMember: { is: { role: StaffRole.ADMINISTRATOR, deletedAt: null } },
    },
    select: {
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
    },
  });
  if (account === null) throw new Error('administrator_missing');
  return staffPrincipalOf(account, 'administrator');
};

// The Nutritionist publishes her own availability (EVL-001); the script does
// it as her, before she activates, as the admin web cannot.
export const nutritionistPrincipal = (
  prisma: PrismaClient,
  staffMemberId: string,
): Promise<AuthenticatedPrincipal> =>
  staffMemberPrincipal(prisma, staffMemberId, 'nutritionist');
