import { boliviaDate, boliviaMonth } from '../../time/bolivia-time';
import type { InviteLimits } from './invite-limits';

type HostPlan = {
  startsOn: Date;
  endsOn: Date;
  activatedAt: Date;
  /** Over or cut short: a friend's class no longer waits for it. */
  over?: boolean;
};

/** A sale of hers at a price, of any kind. */
type Sale = { boughtAt: Date; voidedAt: Date | null };

type Friend = {
  friendClientId: string;
  /** The day she verified her email: the month her free class counts in. */
  registeredAt: Date;
  accountId: string;
  sales?: readonly Sale[];
};

export type WaitingInvitation = Friend & {
  /** The first day of the host's Plan, when her free class opens. */
  opensOn: Date;
  /** The last day of that Plan. */
  hostPlanEndsOn: Date;
};

const monthOf = (at: Date) => boliviaMonth(at).toISOString();

/** The host's Plan paid and not started when her friend registered. */
const waitsFor = (
  friend: Friend,
  plans: readonly HostPlan[],
): HostPlan | undefined =>
  plans.find(
    ({ activatedAt, startsOn, over }) =>
      over !== true &&
      activatedAt <= friend.registeredAt &&
      startsOn > boliviaDate(friend.registeredAt),
  );

/**
 * Whether her free class waits at that moment: who has bought gets none, and
 * takes none of the month's. A sale that was voided left her waiting again.
 */
export const stillWaits = ({ sales = [] }: Friend, moment: Date): boolean =>
  !sales.some(
    ({ boughtAt, voidedAt }) =>
      boughtAt <= moment && (voidedAt === null || voidedAt > moment),
  );

/**
 * Booking ADR-0021: the friends whose free class was promised and not opened,
 * because the host's Plan was paid and had not started when each one
 * registered. The host gives a few free classes a month: a pass holds its
 * place, and then the first to register. Nothing is stored for them, so a Plan
 * voided before it starts takes its promises with it.
 *
 * Each one is measured the day she registered, by the number then in force and
 * by who waited then. So a later change of the number, or a purchase of another
 * friend, takes nothing back and gives nothing to who registered without a
 * class (owner, 2026-12-24).
 */
export const decideWaitingInvitations = (input: {
  plans: readonly HostPlan[];
  /** When each friend with a Guest Pass registered. */
  passes: readonly Date[];
  friends: readonly Friend[];
  limits: InviteLimits;
}): WaitingInvitation[] => {
  const promised: WaitingInvitation[] = [];
  const inOrder = input.friends.toSorted(
    (one, other) =>
      one.registeredAt.getTime() - other.registeredAt.getTime() ||
      one.friendClientId.localeCompare(other.friendClientId),
  );
  for (const friend of inOrder) {
    const plan = waitsFor(friend, input.plans);
    if (plan === undefined) continue;
    const { registeredAt } = friend;
    const sameMonth = (at: Date) => monthOf(at) === monthOf(registeredAt);
    const waiting = promised.filter(
      (other) =>
        sameMonth(other.registeredAt) && stillWaits(other, registeredAt),
    ).length;
    const passes = input.passes.filter(sameMonth);
    const before = passes.filter((at) => at <= registeredAt).length;
    // Passes of friends who came later leave her place while the number at
    // some point allowed them all.
    if (
      before + waiting >= input.limits.at(registeredAt) ||
      passes.length + waiting >= input.limits.highestSince(registeredAt)
    ) {
      continue;
    }
    promised.push({
      ...friend,
      opensOn: plan.startsOn,
      hostPlanEndsOn: plan.endsOn,
    });
  }
  return promised;
};
