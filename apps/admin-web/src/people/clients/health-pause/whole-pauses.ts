import type { HealthPauseDto } from "@pilates/api-contracts";
import { isLivePause } from "./health-pause-copy";

/** A pause as she lives it, whichever Plans its days are on. */
export type WholePause = HealthPauseDto & {
  /** Two Plans share it: it can be ended or removed, not moved. */
  shared: boolean;
};

// Who gave it and who moved it. A renewal that splits a pause writes on both
// halves at the same instant, and that is neither.
const ownChanges = (rows: readonly HealthPauseDto[]) => {
  const splits = new Set(
    rows
      .slice(1)
      .flatMap(({ changes }) => changes.slice(0, 1))
      .map(({ changedAt }) => changedAt),
  );
  return rows
    .flatMap(({ changes }) => changes)
    .filter(({ changedAt }) => !splits.has(changedAt))
    .sort((one, other) => one.changedAt.localeCompare(other.changedAt));
};

// The API says which rows are one pause, and its dates; the row of its last
// days stands for it, because ending any of them ends it all (R14).
const wholeOf = (
  whole: NonNullable<HealthPauseDto["wholePause"]>,
  pauses: readonly HealthPauseDto[],
): WholePause[] => {
  const rows = pauses.filter(({ wholePause }) => wholePause?.id === whole.id);
  const last = whole.halves.at(-1);
  const row = rows.find(({ id }) => id === last?.id);
  if (last === undefined || row === undefined) return [];
  return [
    {
      ...row,
      state: whole.state,
      startsOn: whole.startsOn,
      endsOn: whole.endsOn,
      canBookFrom: whole.canBookFrom,
      planName: last.planName,
      planEndsOnBefore: last.planEndsOnBefore,
      planEndsOn: last.planEndsOn,
      changes: ownChanges(rows),
      shared: whole.halves.length > 1,
    },
  ];
};

/** What the file shows: her live pauses, first to last, each one once. */
export function wholePauses(pauses: readonly HealthPauseDto[]): WholePause[] {
  const ordered = [...pauses].sort((one, other) =>
    one.startsOn.localeCompare(other.startsOn),
  );
  const seen = new Set<string>();
  return ordered
    .flatMap((pause): WholePause[] => {
      const whole = pause.wholePause;
      if (whole === undefined) return [{ ...pause, shared: false }];
      if (seen.has(whole.id)) return [];
      seen.add(whole.id);
      return wholeOf(whole, ordered);
    })
    .filter(isLivePause);
}
