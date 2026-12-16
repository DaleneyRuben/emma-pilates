import { randomBytes } from 'node:crypto';
import { claimReadableReferralCode } from '../../../booking/acquisition/referral-code-claim';
import { StaffRole, type PrismaClient } from '../../../generated/prisma/client';
import { hashPassword } from '../../../system-identity/security/argon2-password-hasher';
import type { ScriptContext } from '../../run-script';

// REL-016 / AFT-039: the reviewers' Accounts. A rerun gives fresh passwords
// and only ever touches Accounts it marked, so a real person's Account is
// never taken over; an Account a reviewer closed is made again.
export const reviewerName = 'Revisión tienda';

export type ReviewerKind = 'client' | 'trainer' | 'nutritionist';

const staffRoles = {
  trainer: StaffRole.TRAINER,
  nutritionist: StaffRole.NUTRITIONIST,
} as const;

// Whether the email is free, a reviewer Account of this kind, or taken.
export const existingReviewer = async (
  prisma: PrismaClient,
  email: string,
  kind: ReviewerKind,
): Promise<{ id: string } | null> => {
  const account = await prisma.account.findFirst({
    where: { email, deletedAt: null },
    select: {
      id: true,
      storeReview: true,
      clientId: true,
      staffMember: { select: { role: true } },
    },
  });
  if (account === null) return null;
  const sameKind =
    kind === 'client'
      ? account.clientId !== null
      : account.staffMember?.role === staffRoles[kind];
  if (!account.storeReview || !sameKind) throw new Error('email_taken');
  return { id: account.id };
};

// A Client or Staff Member and its marked, verified Account, in one
// transaction. Without a password, nobody can sign in with it.
export const createMarkedAccount = async (
  prisma: PrismaClient,
  input: {
    email: string;
    name: string;
    kind: ReviewerKind;
    passwordHash: string | null;
    now: Date;
  },
): Promise<string> =>
  prisma.$transaction(async (transaction) => {
    const referralCode = await claimReadableReferralCode(
      transaction,
      input.name,
    );
    const link =
      input.kind === 'client'
        ? {
            clientId: (
              await transaction.client.create({
                data: { name: input.name, referralCode },
                select: { id: true },
              })
            ).id,
          }
        : {
            staffMemberId: (
              await transaction.staffMember.create({
                data: {
                  name: input.name,
                  role: staffRoles[input.kind],
                  referralCode,
                },
                select: { id: true },
              })
            ).id,
          };
    const account = await transaction.account.create({
      data: {
        email: input.email,
        passwordHash: input.passwordHash,
        emailVerifiedAt: input.now,
        activatedAt: input.now,
        storeReview: true,
        ...link,
      },
      select: { id: true },
    });
    return account.id;
  });

export const prepareReviewer = async (
  context: ScriptContext,
  input: { email: string; kind: ReviewerKind; existing: { id: string } | null },
): Promise<void> => {
  const { prisma } = context;
  const now = context.now();
  const password = randomBytes(18).toString('base64url');
  const passwordHash = await hashPassword(password);
  if (input.existing !== null) {
    // A rerun also renames Accounts made under the old Play reviewer name.
    const rename = { update: { name: reviewerName } };
    await prisma.account.update({
      where: { id: input.existing.id },
      data: {
        passwordHash,
        passwordChangedAt: now,
        disabledAt: null,
        pendingExpiresAt: null,
        ...(input.kind === 'client'
          ? { client: rename }
          : { staffMember: rename }),
      },
    });
  } else {
    await createMarkedAccount(prisma, {
      email: input.email,
      name: reviewerName,
      kind: input.kind,
      passwordHash,
      now,
    });
  }
  // The job's log is the one place the password appears: the owner copies
  // it into the store's review form.
  context.log('store_review_account_ready', {
    email: input.email,
    kind: input.kind,
    password,
  });
};

// The review Staff work at the review Branch and nowhere else.
export const assignOnlyTo = async (
  context: ScriptContext,
  email: string,
  branchId: string,
): Promise<string> => {
  const { prisma } = context;
  const { staffMemberId } = await prisma.account.findFirstOrThrow({
    where: { email, deletedAt: null },
    select: { staffMemberId: true },
  });
  const now = context.now();
  await prisma.staffBranchAssignment.updateMany({
    where: {
      staffMemberId: staffMemberId!,
      branchId: { not: branchId },
      deletedAt: null,
    },
    data: { deletedAt: now },
  });
  const assigned = await prisma.staffBranchAssignment.count({
    where: { staffMemberId: staffMemberId!, branchId, deletedAt: null },
  });
  if (assigned === 0) {
    await prisma.staffBranchAssignment.create({
      data: { staffMemberId: staffMemberId!, branchId, assignedAt: now },
    });
  }
  return staffMemberId!;
};
