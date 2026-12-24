import type { PrismaClient } from '../../generated/prisma/client';
import { hasPaidPlan } from '../payments/host-paid-plan';
import { readMonthlyInvites } from '../payments/monthly-invites';
import { findReferralCodeHolder } from './record-client-acquisition';
import {
  lookUpReferralCode,
  type ReferralCodeLookup,
} from './referral-code-lookup';

export type InviteCodeLookup = ReferralCodeLookup & { freeClass: boolean };

/**
 * Walkthrough n.º 13 + 22 (review): the invite page promises a free class
 * only for a code that opens a Guest Pass, a Client's with a paid Plan, in
 * force or yet to start (BKM-014, booking ADR-0021), and an invitation left
 * this month (R22). Any other code still travels with the link. Internal to
 * the page: the public lookup never says whether someone has a Plan.
 */
export const lookUpInviteCode = async (
  prisma: PrismaClient,
  typed: string,
  now: Date,
): Promise<InviteCodeLookup> => {
  const found = await lookUpReferralCode(prisma, typed);
  if (found.status !== 'valid' || found.holderKind !== 'client') {
    return { ...found, freeClass: false };
  }
  const holder = await findReferralCodeHolder(prisma, found.code);
  return {
    ...found,
    freeClass:
      holder?.kind === 'client' &&
      (await hasPaidPlan(prisma, holder.clientId, now)) &&
      (
        await readMonthlyInvites(prisma, {
          hostClientId: holder.clientId,
          at: now,
        })
      ).left > 0,
  };
};
