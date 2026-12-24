import { sweepEach } from '../../jobs/sweep-each';
import { decideFounderGap, type FounderRules } from './founder-membership';

export type ActiveFounderFacts = {
  id: string;
  clientId: string;
  accountId: string | null;
  number: number;
  latestRealEnd: Date | null;
  nextStart: Date | null;
  // The day the next start was sold, in Bolivia time (booking ADR-0013).
  nextSoldOn?: Date | null;
  // When the next plan was paid.
  nextConfirmedAt?: Date | null;
  // Sales nobody decided yet: a transfer in review, a purchase still open.
  undecided?: readonly { startsOn: Date; soldOn: Date | null }[];
};

type EndLapsedFounderMembershipsDependencies = {
  today: Date;
  // The 09:00 morning the loss is stamped and pushed with.
  occurredAt: Date;
  rules: FounderRules;
  findActive(): Promise<ActiveFounderFacts[]>;
  // The studio's pauses never cost her the place (booking ADR-0017).
  pausesMadeTheGap?(membership: ActiveFounderFacts): Promise<boolean>;
  // Still in time: tells her, once, when the last day is near.
  remindDeadline?(membership: ActiveFounderFacts): Promise<void>;
  // Ends the membership, audits it and tells the Client in one transaction;
  // false when it was no longer active.
  markLost(input: {
    id: string;
    accountId: string | null;
    reason: 'gap';
    occurredAt: Date;
  }): Promise<boolean>;
};

// The nightly pass. A Freeze is not a gap; until BKM-012 stores frozen days,
// the gap starts at the Subscription's stored end.
export const endLapsedFounderMemberships = async (
  dependencies: EndLapsedFounderMembershipsDependencies,
): Promise<{ ended: number }> => {
  const active = await dependencies.findActive();
  let ended = 0;

  await sweepEach(
    'founder_memberships',
    active,
    (membership) => membership.id,
    async (membership) => {
      const decideWith = (nextStart: Date | null, nextSoldOn: Date | null) =>
        decideFounderGap({
          today: dependencies.today,
          rules: dependencies.rules,
          membership: { status: 'active', lostAt: null },
          latestRealEnd: membership.latestRealEnd,
          nextStart,
          nextSoldOn,
        });
      const decision = decideWith(
        membership.nextStart,
        membership.nextSoldOn ?? null,
      );
      // One that starts in time keeps the place while it waits. One that
      // starts too late takes it when it is confirmed, never before
      // (booking ADR-0008 and ADR-0013).
      const keptBySale = (membership.undecided ?? []).some(
        ({ startsOn, soldOn }) => !decideWith(startsOn, soldOn).lose,
      );
      if (!decision.lose || keptBySale) {
        await dependencies.remindDeadline?.(membership);
        return;
      }
      if (await dependencies.pausesMadeTheGap?.(membership)) return;
      const lost = await dependencies.markLost({
        id: membership.id,
        accountId: membership.accountId,
        reason: decision.reason,
        occurredAt: dependencies.occurredAt,
      });
      if (lost) ended += 1;
    },
  );

  return { ended };
};
