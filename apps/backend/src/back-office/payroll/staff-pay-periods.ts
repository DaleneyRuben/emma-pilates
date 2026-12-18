import {
  auditActorOf,
  type AuditActor,
} from '../../system-identity/authentication/audit-actor';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { boliviaDate } from '../../time/bolivia-time';
import { BackOfficeError, requireAdministrator } from '../back-office-errors';
import {
  changeStartsOn,
  trainerPeriodsBetween,
  type TrainerPeriodKind,
  type TrainerPeriodRow,
} from './trainer-pay-periods';

export type StaffPayPeriodGateway = {
  /** The live Staff Member's role (`TRAINER`, …), or null. */
  findRole: (staffMemberId: string) => Promise<string | null>;
  /** Her live period rows, in any order. */
  list: (staffMemberId: string) => Promise<TrainerPeriodRow[]>;
  // Removes her live rows that start after `today` (a change still waiting)
  // and, unless `period` is null, adds the new one; audited.
  change: (input: {
    staffMemberId: string;
    period: TrainerPeriodKind | null;
    effectiveFrom: Date | null;
    today: Date;
    actor: AuditActor;
    now: Date;
  }) => Promise<void>;
};

export type StaffPayPeriodView = {
  period: TrainerPeriodKind;
  change: {
    period: TrainerPeriodKind;
    startsOn: Date;
    short: { from: Date; until: Date } | null;
  } | null;
};

const byStart = (a: TrainerPeriodRow, b: TrainerPeriodRow) =>
  a.effectiveFrom.getTime() - b.effectiveFrom.getTime();

// AFT-026 (follow-ups 339 and 339a, owner 2026-12-17): only a Trainer's
// period is chosen, on the web and by the Administrator; the Coordinator and
// the Assistant are paid by month, the Nutritionist per Evaluation.
export const createStaffPayPeriods = (dependencies: {
  gateway: StaffPayPeriodGateway;
  now: () => Date;
}) => {
  const { gateway } = dependencies;

  const trainerRows = async (staffMemberId: string) => {
    const role = await gateway.findRole(staffMemberId);
    if (role === null) throw new BackOfficeError('staff_member_not_found');
    if (role !== 'TRAINER') {
      throw new BackOfficeError('staff_pay_period_not_applicable');
    }
    return [...(await gateway.list(staffMemberId))].sort(byStart);
  };

  const split = (rows: TrainerPeriodRow[], today: Date) => {
    const started = rows.filter(
      (row) => row.effectiveFrom.getTime() <= today.getTime(),
    );
    const waiting = rows.find(
      (row) => row.effectiveFrom.getTime() > today.getTime(),
    );
    const inForce = started.at(-1) ?? rows[0];
    return {
      period: inForce?.period ?? ('MONTHLY' as const),
      waiting: started.length === 0 ? undefined : waiting,
    };
  };

  return {
    read: async (
      query: { staffMemberId: string },
      principal: AuthenticatedPrincipal,
    ): Promise<StaffPayPeriodView> => {
      requireAdministrator(principal);
      const rows = await trainerRows(query.staffMemberId);
      const today = boliviaDate(dependencies.now());
      const { period, waiting } = split(rows, today);
      if (waiting === undefined) return { period, change: null };
      const short = trainerPeriodsBetween(
        rows,
        today,
        waiting.effectiveFrom,
      ).find(
        (candidate) =>
          candidate.kind === 'SHORT' &&
          candidate.until.getTime() === waiting.effectiveFrom.getTime(),
      );
      return {
        period,
        change: {
          period: waiting.period,
          startsOn: waiting.effectiveFrom,
          short:
            short === undefined
              ? null
              : { from: short.from, until: short.until },
        },
      };
    },

    // A change never rewrites the period in progress: it starts once that
    // one runs out, at the first start of the new period. Picking the period
    // in force again only withdraws a change still waiting.
    change: async (
      input: { staffMemberId: string; period: TrainerPeriodKind },
      principal: AuthenticatedPrincipal,
    ): Promise<void> => {
      requireAdministrator(principal);
      const rows = await trainerRows(input.staffMemberId);
      const now = dependencies.now();
      const today = boliviaDate(now);
      const { period } = split(rows, today);
      const keeps = period === input.period;
      await gateway.change({
        staffMemberId: input.staffMemberId,
        period: keeps ? null : input.period,
        effectiveFrom: keeps ? null : changeStartsOn(rows, input.period, today),
        today,
        actor: auditActorOf(principal),
        now,
      });
    },
  };
};

export type StaffPayPeriods = ReturnType<typeof createStaffPayPeriods>;
