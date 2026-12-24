import { boliviaDate, boliviaMonth } from '../../time/bolivia-time';
import type { InviteLimits } from './invite-limits';

type HostPlan = {
  startsOn: Date;
  endsOn: Date;
  activatedAt: Date;
  /** Over or cut short: a friend's class no longer waits for it. */
  over?: boolean;
};

export type WaitingInvitation = {
  friendClientId: string;
  /** The day she verified her email: the month her invitation counts in. */
  registeredAt: Date;
  accountId: string;
  /** Null when she bought before registering, which leaves no free class. */
  freeClass: {
    /** The first day of the host's Plan, when it opens. */
    opensOn: Date;
    /** The last day of that Plan. */
    hostPlanEndsOn: Date;
  } | null;
};

const monthOf = (at: Date) => boliviaMonth(at).toISOString();

const holdsPlanAt = (plan: HostPlan, at: Date): boolean =>
  plan.activatedAt <= at && plan.endsOn >= boliviaDate(at);

// By the day: it is the same if the host pays an hour after her friend.
const holdsPlanOn = ({ activatedAt, endsOn }: HostPlan, day: Date): boolean =>
  boliviaDate(activatedAt) <= day && endsOn >= day;

const inForceOn = (plan: HostPlan, day: Date): boolean =>
  holdsPlanOn(plan, day) && plan.startsOn <= day;

/** The host's Plan paid and not started when her friend registered. */
const waitsFor = (
  friend: { registeredAt: Date },
  plans: readonly HostPlan[],
): HostPlan | undefined =>
  plans.find(
    ({ activatedAt, startsOn, over }) =>
      over !== true &&
      activatedAt <= friend.registeredAt &&
      startsOn > boliviaDate(friend.registeredAt),
  );

/**
 * The day from which a friend with no free class to wait for counts: she
 * bought while the host had a paid Plan. Null when none of her sales does.
 */
const boughtWithPlan = (
  friend: { registeredAt: Date; boughtAt?: readonly Date[] },
  plans: readonly HostPlan[],
): Date | null => {
  const { registeredAt, boughtAt = [] } = friend;
  const hadThatDay = (at: Date) =>
    plans.some((plan) => holdsPlanOn(plan, boliviaDate(at)));
  if (
    boughtAt.some(
      (at) =>
        at <= registeredAt && (hadThatDay(registeredAt) || hadThatDay(at)),
    )
  ) {
    return registeredAt;
  }
  // With a Plan by then, a Guest Pass was hers to get.
  if (plans.some((plan) => holdsPlanAt(plan, registeredAt))) return null;
  const since = boughtAt.find(
    (at) =>
      at > registeredAt &&
      plans.some((plan) => inForceOn(plan, boliviaDate(at))),
  );
  return since ?? null;
};

/**
 * Booking ADR-0021: the friends whose invitation counts and who have no Guest
 * Pass, because the host's Plan was paid and had not started when each one
 * registered. The host invites a few friends a month: a pass holds its place,
 * and then the first to register. Nothing is stored for them, so a Plan
 * voided before it starts takes its invitations with it.
 *
 * One who bought before she registered counts too when the host had a paid Plan
 * on either day (owner, 2026-12-23): the order does not matter to the host.
 * One who registered when the host had none counts if the host's paid Plan is in
 * force the day she buys (owner, 2026-12-24), and only from that day: she takes
 * nobody's place.
 *
 * Each one keeps the number of friends a month that was in force the day she
 * registered, so a change of that number takes nothing back and gives nothing
 * to who registered before it (owner, 2026-12-24). A pass of a friend who came
 * later, under a higher number, does not take the place of one who waits.
 */
export const decideWaitingInvitations = (input: {
  plans: readonly HostPlan[];
  /** When each friend with a Guest Pass registered. */
  passes: readonly Date[];
  friends: readonly {
    friendClientId: string;
    registeredAt: Date;
    accountId: string;
    /** Her real sales in order, voided since or not. */
    boughtAt?: readonly Date[];
  }[];
  limits: InviteLimits;
}): WaitingInvitation[] => {
  const held = new Map<string, number>();
  return input.friends
    .flatMap((friend) => {
      const plan = waitsFor(friend, input.plans);
      const countsFrom =
        plan === undefined
          ? boughtWithPlan(friend, input.plans)
          : friend.registeredAt;
      return countsFrom === null ? [] : [{ friend, plan, countsFrom }];
    })
    .sort(
      (one, other) =>
        one.countsFrom.getTime() - other.countsFrom.getTime() ||
        one.friend.friendClientId.localeCompare(other.friend.friendClientId),
    )
    .flatMap(({ friend, plan, countsFrom }) => {
      const { friendClientId, registeredAt, accountId } = friend;
      const month = monthOf(registeredAt);
      const waiting = held.get(month) ?? 0;
      const passes = input.passes.filter((at) => monthOf(at) === month);
      const before = passes.filter((at) => at <= countsFrom).length;
      if (
        before + waiting >= input.limits.at(registeredAt) ||
        passes.length + waiting >= input.limits.highestSince(registeredAt)
      ) {
        return [];
      }
      held.set(month, waiting + 1);
      return [
        {
          friendClientId,
          registeredAt,
          accountId,
          freeClass:
            plan === undefined
              ? null
              : { opensOn: plan.startsOn, hostPlanEndsOn: plan.endsOn },
        },
      ];
    });
};
