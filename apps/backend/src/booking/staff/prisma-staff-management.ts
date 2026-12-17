import {
  staffGenderOf,
  toStaffGender,
} from '../../system-identity/authentication/staff-gender';
import { staffPhotoOf } from './photo/staff-photo-of';
import type { PgBoss } from 'pg-boss';
import { retrySerializable } from '../../database/retry-serializable';
import {
  AuditActorKind,
  AuditOutcome,
  AuthenticationTokenPurpose,
  SessionState,
  StaffRole,
} from '../../generated/prisma/enums';
import type { Prisma, PrismaClient } from '../../generated/prisma/client';
import {
  createStaffAccountOperations,
  type StaffAccountDependencies,
} from '../../system-identity/staff-accounts/staff-accounts';
import { boliviaDate } from '../../time/bolivia-time';
import { endNutritionistAvailability } from '../evaluations/prisma-evaluation-commands';
import {
  claimReadableReferralCode,
  isReferralCodeTaken,
} from '../acquisition/referral-code-claim';
import type {
  StaffDirectory,
  StaffManagementTransaction,
  StaffManagementUnitOfWork,
  StaffMemberRecord,
  StaffRoleName,
  StaffStatus,
} from './staff-management';

const roles: Record<StaffRoleName, StaffRole> = {
  trainer: StaffRole.TRAINER,
  nutritionist: StaffRole.NUTRITIONIST,
  assistant: StaffRole.ASSISTANT,
  administrator: StaffRole.ADMINISTRATOR,
  coordinator: StaffRole.COORDINATOR,
};
const roleNames = Object.fromEntries(
  Object.entries(roles).map(([name, role]) => [role, name]),
) as Record<StaffRole, StaffRoleName>;

const staffSelect = {
  id: true,
  name: true,
  phone: true,
  role: true,
  gender: true,
  profileImageAssetId: true,
  branchAssignments: {
    where: { deletedAt: null },
    select: { branchId: true },
    orderBy: { branchId: 'asc' },
  },
  account: {
    select: {
      id: true,
      email: true,
      activatedAt: true,
      disabledAt: true,
      authenticationTokens: {
        where: {
          purpose: AuthenticationTokenPurpose.ACTIVATION,
          usedAt: null,
          invalidatedAt: null,
        },
        orderBy: { expiresAt: 'desc' },
        take: 1,
        select: { expiresAt: true },
      },
      // FIX-039: the pending login email while its link is still current.
      emailChanges: {
        where: {
          deletedAt: null,
          authenticationToken: { usedAt: null, invalidatedAt: null },
        },
        select: { newEmail: true, expiresAt: true },
        take: 1,
      },
    },
  },
} satisfies Prisma.StaffMemberSelect;

type StaffRow = Prisma.StaffMemberGetPayload<{ select: typeof staffSelect }>;

const statusOf = (account: NonNullable<StaffRow['account']>): StaffStatus => {
  if (account.disabledAt !== null) return 'deactivated';
  return account.activatedAt === null ? 'pending' : 'active';
};

const toRecord = (row: StaffRow, now: Date): StaffMemberRecord | null => {
  if (row.account === null) return null;
  const status = statusOf(row.account);
  const change = row.account.emailChanges[0];
  return {
    id: row.id,
    accountId: row.account.id,
    name: row.name,
    email: row.account.email,
    phone: row.phone,
    role: roleNames[row.role],
    gender: staffGenderOf(row.gender),
    branchIds: row.branchAssignments.map(({ branchId }) => branchId),
    status,
    activationExpiresAt:
      status === 'pending'
        ? (row.account.authenticationTokens[0]?.expiresAt ?? null)
        : null,
    photo: staffPhotoOf(row.profileImageAssetId),
    pendingEmail:
      status === 'active' && change !== undefined && change.expiresAt > now
        ? { email: change.newEmail, expiresAt: change.expiresAt }
        : null,
  };
};

const statusFilter = (status: StaffStatus): Prisma.AccountWhereInput => {
  if (status === 'deactivated') return { disabledAt: { not: null } };
  return status === 'active'
    ? { disabledAt: null, activatedAt: { not: null } }
    : { disabledAt: null, activatedAt: null };
};

const serializable = {
  isolationLevel: 'Serializable',
} as const satisfies { isolationLevel: Prisma.TransactionIsolationLevel };

export class PrismaStaffManagementUnitOfWork implements StaffManagementUnitOfWork {
  constructor(
    private readonly dependencies: Omit<StaffAccountDependencies, 'newId'> & {
      prisma: PrismaClient;
      boss: Pick<PgBoss, 'send'>;
      newId?: () => string;
    },
  ) {}

  // Serializable with bounded retries: the last-Administrator and Trainer
  // guards read rows a concurrent change could invalidate (ADR-0056).
  execute<Result>(
    work: (transaction: StaffManagementTransaction) => Promise<Result>,
  ): Promise<Result> {
    const { prisma } = this.dependencies;
    // BKM-017: a Trainer's claimed code can meet one a concurrent Client
    // registration committed after this snapshot; a fresh attempt sees it.
    return retrySerializable(
      () =>
        prisma.$transaction(
          (transaction) => work(this.transactionFor(transaction)),
          serializable,
        ),
      { retryAlso: isReferralCodeTaken },
    );
  }

  private transactionFor(
    transaction: Prisma.TransactionClient,
  ): StaffManagementTransaction {
    const accounts = createStaffAccountOperations(transaction, {
      boss: this.dependencies.boss,
      digestEmail: (email) => this.dependencies.digestEmail(email),
      linkCipher: this.dependencies.linkCipher,
      tokenIssuer: this.dependencies.tokenIssuer,
      now: this.dependencies.now,
      newId: this.dependencies.newId ?? (() => crypto.randomUUID()),
    });

    return {
      findAccountByEmail: (email) => accounts.findAccountByEmail(email),
      findStaffMember: async (staffMemberId) => {
        const row = await transaction.staffMember.findFirst({
          where: { id: staffMemberId, deletedAt: null },
          select: staffSelect,
        });
        return row === null ? null : toRecord(row, this.dependencies.now());
      },
      findUsableBranchIds: async (branchIds) =>
        (
          await transaction.branch.findMany({
            where: { id: { in: branchIds }, archivedAt: null },
            select: { id: true },
          })
        ).map(({ id }) => id),
      countActiveAdministrators: () =>
        transaction.account.count({
          where: {
            activatedAt: { not: null },
            disabledAt: null,
            staffMember: { role: StaffRole.ADMINISTRATOR },
          },
        }),
      countTrainerCommitments: async (input) => {
        const branchFilter =
          input.branchIds === undefined
            ? {}
            : { branchId: { in: input.branchIds } };
        const [sessions, schedules] = await Promise.all([
          transaction.session.count({
            where: {
              trainerStaffMemberId: input.staffMemberId,
              state: SessionState.SCHEDULED,
              startsAt: { gt: input.now },
              ...branchFilter,
            },
          }),
          transaction.sessionSchedule.count({
            where: {
              trainerStaffMemberId: input.staffMemberId,
              OR: [
                { effectiveUntil: null },
                {
                  effectiveUntil: {
                    gt: boliviaDate(input.now),
                  },
                },
              ],
              ...branchFilter,
            },
          }),
        ]);
        return sessions + schedules;
      },
      activationEmailWaitSeconds: (input) =>
        accounts.activationEmailWaitSeconds(input),
      emailChangeWaitSeconds: (input) => accounts.emailChangeWaitSeconds(input),
      requestEmailChange: (input) => accounts.requestEmailChange(input),
      resendEmailChange: (input) => accounts.resendEmailChange(input),
      cancelEmailChange: (input) => accounts.cancelEmailChange(input),
      setAccountEmail: (input) => accounts.setAccountEmail(input),
      removePendingStaffMember: async (input) => {
        await accounts.removePendingStaffMember(input);
        // The removed member keeps its Branch rows as history, marked removed.
        await transaction.staffBranchAssignment.updateMany({
          where: { staffMemberId: input.staffMemberId, deletedAt: null },
          data: { deletedAt: input.now },
        });
      },
      createPendingStaffMember: async (input) => {
        await transaction.staffMember.create({
          data: {
            id: input.staffMemberId,
            name: input.name,
            phone: input.phone,
            role: roles[input.role],
            gender: toStaffGender(input.gender),
            // BKM-017: a Trainer gets her readable code when she is created.
            referralCode:
              input.role === 'trainer'
                ? await claimReadableReferralCode(transaction, input.name)
                : null,
            branchAssignments: {
              create: input.branchIds.map((branchId) => ({ branchId })),
            },
            ...(input.payPeriod === null
              ? {}
              : { payPeriods: { create: input.payPeriod } }),
          },
        });
        await accounts.createPendingAccount({
          accountId: input.accountId,
          staffMemberId: input.staffMemberId,
          email: input.email,
          pendingExpiresAt: input.pendingExpiresAt,
          activationExpiresAt: input.activationExpiresAt,
        });
      },
      setPhone: async (input) => {
        await transaction.staffMember.update({
          where: { id: input.staffMemberId },
          data: { phone: input.phone },
        });
      },
      setName: async (input) => {
        await transaction.staffMember.update({
          where: { id: input.staffMemberId },
          data: { name: input.name },
        });
      },
      setGender: async (input) => {
        await transaction.staffMember.update({
          where: { id: input.staffMemberId },
          data: { gender: toStaffGender(input.gender) },
        });
      },
      reissueActivation: (input) => accounts.reissueActivation(input),
      setRole: async (input) => {
        const member = await transaction.staffMember.update({
          where: { id: input.staffMemberId },
          data: { role: roles[input.role] },
          select: { name: true, referralCode: true },
        });
        // AFT-026: made a Trainer, she is paid by month unless she already
        // has a period from before.
        if (input.monthlyPayFrom !== undefined) {
          const periods = await transaction.staffPayPeriod.count({
            where: { staffMemberId: input.staffMemberId, deletedAt: null },
          });
          if (periods === 0) {
            await transaction.staffPayPeriod.create({
              data: {
                staffMemberId: input.staffMemberId,
                period: 'MONTHLY',
                effectiveFrom: input.monthlyPayFrom,
              },
            });
          }
        }
        // BKM-017: becoming a Trainer gives her a code if she has none.
        if (input.role === 'trainer' && member.referralCode === null) {
          await transaction.staffMember.update({
            where: { id: input.staffMemberId },
            data: {
              referralCode: await claimReadableReferralCode(
                transaction,
                member.name,
              ),
            },
          });
        }
      },
      replaceBranches: async (input) => {
        // ADR-0086: a removed assignment stays, marked removed; re-adding the
        // Branch inserts a new live row.
        await transaction.staffBranchAssignment.updateMany({
          where: {
            staffMemberId: input.staffMemberId,
            branchId: { notIn: input.branchIds },
            deletedAt: null,
          },
          data: { deletedAt: this.dependencies.now() },
        });
        await transaction.staffBranchAssignment.createMany({
          data: input.branchIds.map((branchId) => ({
            staffMemberId: input.staffMemberId,
            branchId,
          })),
          skipDuplicates: true,
        });
      },
      endNutritionistAvailability: async (input) => {
        await endNutritionistAvailability(transaction, input);
      },
      disableAccount: (input) => accounts.disableAccount(input),
      recordAudit: async (audit) => {
        await transaction.auditRecord.create({
          data: {
            actionCode: audit.actionCode,
            outcome: AuditOutcome.SUCCEEDED,
            actorKind: AuditActorKind.ACCOUNT,
            actorAccountId: audit.actorAccountId,
            actorRole: audit.actorRole,
            impersonationId: audit.impersonationId,
            targetType: 'account',
            targetId: audit.targetAccountId,
            correlationId: audit.correlationId,
            metadata: audit.metadata ?? undefined,
            occurredAt: audit.occurredAt,
          },
        });
      },
    };
  }
}

// Administrator reads for the admin-web staff table (ADR-0061 page-and-offset).
export const createPrismaStaffDirectory = (
  prisma: PrismaClient,
  now: () => Date = () => new Date(),
): StaffDirectory => ({
  list: async (query) => {
    const where: Prisma.StaffMemberWhereInput = {
      deletedAt: null,
      account:
        query.status === undefined
          ? { isNot: null }
          : { is: statusFilter(query.status) },
      ...(query.role === undefined ? {} : { role: roles[query.role] }),
      ...(query.branchId === undefined
        ? {}
        : {
            branchAssignments: {
              some: { branchId: query.branchId, deletedAt: null },
            },
          }),
    };
    const [rows, totalItems] = await Promise.all([
      prisma.staffMember.findMany({
        where,
        select: staffSelect,
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      prisma.staffMember.count({ where }),
    ]);
    return {
      items: rows.flatMap((row) => toRecord(row, now()) ?? []),
      page: query.page,
      pageSize: query.pageSize,
      totalItems,
    };
  },
  read: async (staffMemberId) => {
    const row = await prisma.staffMember.findFirst({
      where: { id: staffMemberId, deletedAt: null },
      select: staffSelect,
    });
    return row === null ? null : toRecord(row, now());
  },
});
