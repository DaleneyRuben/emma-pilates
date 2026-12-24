import type { FreezeReviewDto, HealthPauseDto } from "@pilates/api-contracts";

type PlanEnd = Pick<HealthPauseDto, "planEndsOn" | "planEndsOnBefore" | "planName">;

/** A health pause as the Client lives it, whichever plans its days fall on (R20). */
export type WholePause = HealthPauseDto & {
  /** Its row, and the ones a renewal split it into. */
  ids: string[];
  /** Each plan it moves, first to last: more than one when a renewal split it. */
  plans: PlanEnd[];
};

export const isSplit = ({ plans }: Pick<WholePause, "plans">) => plans.length > 1;

/** The older pause a renewal took this half from: the sale wrote on both at the same instant. */
function splitFrom({ changes: [first] }: HealthPauseDto, pauses: readonly HealthPauseDto[]) {
  if (first === undefined) return undefined;
  return pauses.find(
    ({ changes: [given, ...later] }) =>
      given !== undefined &&
      given.changedAt < first.changedAt &&
      later.some(({ changedAt }) => changedAt === first.changedAt),
  );
}

function firstOf(pause: HealthPauseDto, pauses: readonly HealthPauseDto[]): HealthPauseDto {
  const from = splitFrom(pause, pauses);
  return from === undefined ? pause : firstOf(from, pauses);
}

/** Who gave it and who changed it: the renewal that splits a pause did neither. */
function ownChanges(rows: readonly HealthPauseDto[], pauses: readonly HealthPauseDto[]) {
  const halves = pauses.filter((pause) => splitFrom(pause, pauses) !== undefined);
  const renewals = new Set(halves.map(({ changes }) => changes[0]?.changedAt));
  const given = rows.flatMap((row) => firstOf(row, pauses).changes.slice(0, 1));
  const later = rows
    .flatMap(({ changes }) => changes.slice(1))
    .filter(({ changedAt }) => !renewals.has(changedAt))
    .sort((one, other) => one.changedAt.localeCompare(other.changedAt));
  return [...given.slice(0, 1), ...later];
}

function wholeOf(pause: HealthPauseDto, pauses: readonly HealthPauseDto[]): WholePause {
  const whole = pause.wholePause;
  if (whole === undefined) return { ...pause, ids: [pause.id], plans: [pause] };
  const rows = pauses.filter(({ wholePause }) => wholePause?.id === whole.id);
  const last = whole.halves.at(-1);
  // Ending any row that stands ends them all; a removed one cannot be asked for.
  const row = rows.find(({ id }) => id === last?.id) ?? pause;
  const plans: PlanEnd[] = whole.halves.length > 0 ? whole.halves : [row];
  const { planEndsOn, planEndsOnBefore, planName } = plans.at(-1) ?? row;
  return {
    ...row,
    canBookFrom: whole.canBookFrom,
    changes: ownChanges(rows, pauses),
    endsOn: whole.endsOn,
    ids: rows.map(({ id }) => id),
    planEndsOn,
    planEndsOnBefore,
    planName,
    plans,
    startsOn: whole.startsOn,
    state: whole.state,
  };
}

/** Her pauses in the order they came, each one once: the server says which rows are one. */
export function wholePauses(pauses: readonly HealthPauseDto[]): WholePause[] {
  const seen = new Set<string>();
  return pauses.flatMap((pause) => {
    const id = pause.wholePause?.id;
    if (id !== undefined) {
      if (seen.has(id)) return [];
      seen.add(id);
    }
    return [wholeOf(pause, pauses)];
  });
}

/** «Decididas» with each health pause once, on the row that says when it was given. */
export function wholeReviews(freezes: readonly FreezeReviewDto[]): FreezeReviewDto[] {
  const given = new Map<string, FreezeReviewDto>();
  for (const freeze of freezes) {
    const id = freeze.wholePause?.id;
    if (id === undefined) continue;
    const kept = given.get(id);
    if (kept === undefined || (freeze.decidedAt ?? "") < (kept.decidedAt ?? "")) {
      given.set(id, freeze);
    }
  }
  return freezes.flatMap((freeze) => {
    const whole = freeze.wholePause;
    if (whole === undefined) return [freeze];
    if (given.get(whole.id) !== freeze) return [];
    return [{ ...freeze, endsOn: whole.endsOn, startsOn: whole.startsOn }];
  });
}
