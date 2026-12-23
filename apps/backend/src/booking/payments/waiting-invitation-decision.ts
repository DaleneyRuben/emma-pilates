import { boliviaDate, boliviaMonth } from '../../time/bolivia-time';

type HostPlan = { startsOn: Date; endsOn: Date; activatedAt: Date };

export type WaitingInvitation = {
  friendClientId: string;
  /** The day she verified her email: the month her invitation counts in. */
  registeredAt: Date;
  accountId: string;
  /** The first day of the host's Plan, when her free class opens. */
  opensOn: Date;
  /** The last day of that Plan. */
  hostPlanEndsOn: Date;
};

const monthOf = (at: Date) => boliviaMonth(at).toISOString();

/**
 * Booking ADR-0020: the friends whose invitation counts and who have no Guest
 * Pass, because the host's Plan was paid and had not started when each one
 * registered. The host invites a few friends a month: a pass holds its place,
 * and then the first to register. Nothing is stored for them, so a Plan
 * voided before it starts takes its invitations with it.
 */
export const decideWaitingInvitations = (input: {
  plans: readonly HostPlan[];
  /** When each friend with a Guest Pass registered. */
  passes: readonly Date[];
  friends: readonly {
    friendClientId: string;
    registeredAt: Date;
    accountId: string;
  }[];
  invitesPerMonth: number;
}): WaitingInvitation[] => {
  const used = new Map<string, number>();
  const take = (at: Date) => {
    const month = monthOf(at);
    used.set(month, (used.get(month) ?? 0) + 1);
  };
  input.passes.forEach(take);
  return [...input.friends]
    .sort(
      (one, other) =>
        one.registeredAt.getTime() - other.registeredAt.getTime() ||
        one.friendClientId.localeCompare(other.friendClientId),
    )
    .flatMap((friend) => {
      const plan = input.plans.find(
        ({ activatedAt, startsOn }) =>
          activatedAt <= friend.registeredAt &&
          startsOn > boliviaDate(friend.registeredAt),
      );
      if (
        plan === undefined ||
        (used.get(monthOf(friend.registeredAt)) ?? 0) >= input.invitesPerMonth
      ) {
        return [];
      }
      take(friend.registeredAt);
      return [
        { ...friend, opensOn: plan.startsOn, hostPlanEndsOn: plan.endsOn },
      ];
    });
};
