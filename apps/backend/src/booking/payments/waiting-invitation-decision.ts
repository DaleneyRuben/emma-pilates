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
  /** When the desk added the host's code, if she registered without it. */
  codeAddedAt?: Date;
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

/**
 * The moment she takes her place: the day she registered or, when the desk
 * added the code later, that day. So it takes no class promised in between.
 */
const claimedAt = ({ registeredAt, codeAddedAt }: Invited): Date =>
  codeAddedAt !== undefined && codeAddedAt > registeredAt
    ? codeAddedAt
    : registeredAt;

/** An open class holds its place, whatever the desk did since with her code. */
const passClaimedAt = (pass: OpenedPass): Date =>
  pass.openedAt < claimedAt(pass) ? pass.openedAt : claimedAt(pass);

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
 * class (owner, 2026-12-24). One whose code came later is measured when it
 * came too, after the classes already promised.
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
      claimedAt(one).getTime() - claimedAt(other).getTime() ||
      one.friendClientId.localeCompare(other.friendClientId),
  );
  for (const friend of inOrder) {
    const plan = waitsFor(friend, input.plans);
    if (plan === undefined) continue;
    const { registeredAt } = friend;
    const claimed = claimedAt(friend);
    const sameMonth = (at: Date) => monthOf(at) === monthOf(registeredAt);
    const passes = input.passes.filter((pass) => sameMonth(pass.registeredAt));
    const taken = (moment: Date) =>
      passes.filter(
        (pass) =>
          passClaimedAt(pass) <= moment &&
          (pass.openedAt <= moment || stillWaits(pass, moment)),
      ).length +
      promised.filter(
        (other) => sameMonth(other.registeredAt) && stillWaits(other, moment),
      ).length;
    // A friend who came later and has her pass leaves her place, unless the
    // number never allowed both on the day that one registered.
    const outrun = passes.some(
      (pass) =>
        passClaimedAt(pass) > claimed &&
        stillWaits(friend, passClaimedAt(pass)) &&
        taken(passClaimedAt(pass)) >= input.limits.highestSince(claimed),
    );
    const limit = Math.min(
      input.limits.at(registeredAt),
      input.limits.at(claimed),
    );
    if (taken(claimed) >= limit || outrun) continue;
    promised.push({
      ...friend,
      opensOn: plan.startsOn,
      hostPlanEndsOn: plan.endsOn,
    });
  }
  return promised;
};
