import {
  auditActorOf,
  type AuditActor,
} from '../../system-identity/authentication/audit-actor';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { boliviaDate } from '../../time/bolivia-time';
import { BackOfficeError, requireAdministrator } from '../back-office-errors';
import { parseCivilMonth } from '../civil-month';
import { monthOf } from './pay-period';

export type StaffSalaryKind = 'monthly' | 'per_evaluation';

export type StaffSalaryRow = { amountCentavos: number; effectiveFrom: Date };

export type StaffSalaryGateway = {
  /** The live Staff Member's role (`ASSISTANT`, …), or null. */
  findRole: (staffMemberId: string) => Promise<string | null>;
  /** Her live rows of that kind, in any order. */
  list: (
    staffMemberId: string,
    kind: StaffSalaryKind,
  ) => Promise<StaffSalaryRow[]>;
  /** The Evaluations she held that no amount pays, oldest first (V12-5). */
  unpaidEvaluations: (
    staffMemberId: string,
    now: Date,
  ) => Promise<{ evaluationId: string; month: Date }[]>;
  /** Writes what she is owed for them, now that an amount covers them. */
  draftEvaluations: (evaluationIds: string[], now: Date) => Promise<void>;
  /** Keeps the amount from that month, removing a live row of the same month. */
  replace: (input: {
    staffMemberId: string;
    kind: StaffSalaryKind;
    amountCentavos: number;
    effectiveFrom: Date;
    actor: AuditActor;
    now: Date;
  }) => Promise<void>;
};

// Owner, 2026-11-28 (staff payments): an Assistant has a monthly salary and a
// Coordinator a monthly base; a Nutritionist is paid per Evaluation. A
// Trainer's pay comes from the studio's rates instead (BKO-006).
export const salaryKindOf = (role: string): StaffSalaryKind | null => {
  if (role === 'ASSISTANT' || role === 'COORDINATOR') return 'monthly';
  if (role === 'NUTRITIONIST') return 'per_evaluation';
  return null;
};

const maximumCentavos = 100_000_000;

/** The amount set from that month or the latest month before it. */
export const salaryInForce = (
  rows: StaffSalaryRow[],
  month: Date,
): number | null =>
  rows
    .filter((row) => row.effectiveFrom.getTime() <= month.getTime())
    .reduce<StaffSalaryRow | null>(
      (latest, row) =>
        latest === null || row.effectiveFrom > latest.effectiveFrom
          ? row
          : latest,
      null,
    )?.amountCentavos ?? null;

export const createStaffSalaries = (dependencies: {
  gateway: StaffSalaryGateway;
  now: () => Date;
}) => {
  const { gateway } = dependencies;

  const kindFor = async (staffMemberId: string): Promise<StaffSalaryKind> => {
    const role = await gateway.findRole(staffMemberId);
    if (role === null) throw new BackOfficeError('staff_member_not_found');
    const kind = salaryKindOf(role);
    if (kind === null) throw new BackOfficeError('staff_salary_not_applicable');
    return kind;
  };

  // Only a Nutritionist's pay counts Evaluations.
  const unpaidOf = (staffMemberId: string, kind: StaffSalaryKind) =>
    kind === 'per_evaluation'
      ? gateway.unpaidEvaluations(staffMemberId, dependencies.now())
      : Promise.resolve([]);

  return {
    read: async (
      query: { staffMemberId: string },
      principal: AuthenticatedPrincipal,
    ) => {
      requireAdministrator(principal);
      const kind = await kindFor(query.staffMemberId);
      const rows = [...(await gateway.list(query.staffMemberId, kind))].sort(
        (a, b) => b.effectiveFrom.getTime() - a.effectiveFrom.getTime(),
      );
      const unpaid = await unpaidOf(query.staffMemberId, kind);
      return {
        kind,
        owedSince: unpaid[0]?.month ?? null,
        history: rows.map((row, index) => ({
          amountCentavos: row.amountCentavos,
          effectiveFrom: row.effectiveFrom,
          effectiveUntil: index === 0 ? null : rows[index - 1].effectiveFrom,
        })),
      };
    },

    // A month already begun or past keeps what was paid for it; the
    // Administrator sets the current month or a later one. A month with
    // Evaluations no amount pays has nothing to keep, so it takes one (V12-5).
    set: async (
      input: {
        staffMemberId: string;
        amountCentavos: number;
        effectiveFrom: string;
      },
      principal: AuthenticatedPrincipal,
    ) => {
      requireAdministrator(principal);
      const effectiveFrom = parseCivilMonth(input.effectiveFrom);
      if (
        effectiveFrom === null ||
        !Number.isInteger(input.amountCentavos) ||
        input.amountCentavos <= 0 ||
        input.amountCentavos > maximumCentavos
      ) {
        throw new BackOfficeError('invalid_back_office_value');
      }
      const now = dependencies.now();
      const past = effectiveFrom < monthOf(boliviaDate(now));
      const kind = await kindFor(input.staffMemberId);
      const unpaid = await unpaidOf(input.staffMemberId, kind);
      const covered = unpaid.filter(({ month }) => month >= effectiveFrom);
      const oldest = unpaid[0]?.month;
      if (
        past &&
        (oldest === undefined || effectiveFrom < oldest || covered.length === 0)
      ) {
        throw new BackOfficeError('staff_salary_month_past');
      }
      await gateway.replace({
        staffMemberId: input.staffMemberId,
        kind,
        amountCentavos: input.amountCentavos,
        effectiveFrom,
        actor: auditActorOf(principal),
        now,
      });
      await gateway.draftEvaluations(
        covered.map(({ evaluationId }) => evaluationId),
        now,
      );
    },
  };
};

export type StaffSalaries = ReturnType<typeof createStaffSalaries>;
