import { boliviaDate, boliviaMonth } from '../../time/bolivia-time';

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

const inForceAt = (plan: HostPlan, at: Date): boolean =>
  holdsPlanAt(plan, at) && plan.startsOn <= boliviaDate(at);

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
 */
export const decideWaitingInvitations = (input: {
  plans: readonly HostPlan[];
  /** When each friend with a Guest Pass registered. */
  passes: readonly Date[];
  friends: readonly {
    friendClientId: string;
    registeredAt: Date;
    accountId: string;
    /** Her first real sale, voided since or not. */
    boughtAt?: Date | null;
  }[];
  invitesPerMonth: number;
}): WaitingInvitation[] => {
  const used = new Map<string, number>();
  const take = (at: Date) => {
    const month = monthOf(at);
    used.set(month, (used.get(month) ?? 0) + 1);
  };
  input.passes.forEach(take);
  return input.friends
    .map((friend) => ({ friend, plan: waitsFor(friend, input.plans) }))
    .map(({ friend, plan }) => ({
      friend,
      plan,
      countsFrom:
        plan === undefined && friend.boughtAt != null
          ? Math.max(friend.registeredAt.getTime(), friend.boughtAt.getTime())
          : friend.registeredAt.getTime(),
    }))
    .sort(
      (one, other) =>
        one.countsFrom - other.countsFrom ||
        one.friend.friendClientId.localeCompare(other.friend.friendClientId),
    )
    .flatMap(({ friend, plan }) => {
      const { boughtAt, ...registered } = friend;
      const boughtFirst =
        boughtAt != null &&
        boughtAt <= friend.registeredAt &&
        input.plans.some(
          (plan) =>
            holdsPlanAt(plan, boughtAt) ||
            holdsPlanAt(plan, friend.registeredAt),
        );
      const boughtSince =
        boughtAt != null &&
        boughtAt > friend.registeredAt &&
        !input.plans.some((held) => holdsPlanAt(held, friend.registeredAt)) &&
        input.plans.some((held) => inForceAt(held, boughtAt));
      if (
        (plan === undefined && !boughtFirst && !boughtSince) ||
        (used.get(monthOf(friend.registeredAt)) ?? 0) >= input.invitesPerMonth
      ) {
        return [];
      }
      take(friend.registeredAt);
      return [
        {
          ...registered,
          freeClass:
            plan === undefined
              ? null
              : { opensOn: plan.startsOn, hostPlanEndsOn: plan.endsOn },
        },
      ];
    });
};
