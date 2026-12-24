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

type Invited = {
  /** The day she verified her email: the month her free class counts in. */
  registeredAt: Date;
  sales?: readonly Sale[];
};

type Friend = Invited & { friendClientId: string; accountId: string };

/** The Guest Pass of a friend, open since she registered or later. */
type OpenedPass = Invited & { openedAt: Date };

export type WaitingInvitation = Friend & {
  /** The first day of the host's Plan, when her free class opens. */
  opensOn: Date;
  /** The last day of that Plan. */
  hostPlanEndsOn: Date;
};

const monthOf = (at: Date) => boliviaMonth(at).toISOString();

/** The host's Plan paid and not started when her friend registered. */
const waitsFor = (
  friend: Invited,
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
export const stillWaits = (
  { sales = [] }: Pick<Invited, 'sales'>,
  moment: Date,
): boolean =>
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
  passes: readonly OpenedPass[];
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
    const passes = input.passes.filter((pass) => sameMonth(pass.registeredAt));
    const before = passes.filter(
      (pass) =>
        pass.registeredAt <= registeredAt &&
        (pass.openedAt <= registeredAt || stillWaits(pass, registeredAt)),
    ).length;
    // Passes of friends who came later leave her place while the number at
    // some point allowed them all, or if she had bought by then.
    const later = passes.filter(
      (pass) =>
        pass.registeredAt > registeredAt &&
        stillWaits(friend, pass.registeredAt),
    ).length;
    if (
      before + waiting >= input.limits.at(registeredAt) ||
      before + later + waiting >= input.limits.highestSince(registeredAt)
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
