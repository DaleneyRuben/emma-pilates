import type { HealthPauseDto } from "@pilates/api-contracts";
import { addDays } from "../../../lib/bolivia-time";
import { isLivePause } from "./health-pause-copy";

/** A pause as she lives it, whichever Plans its days are on. */
export type WholePause = HealthPauseDto & {
  /** Two Plans share it: it can be ended or removed, not moved. */
  shared: boolean;
};

// A renewal that begins inside a pause cuts it the evening before and gives
// the rest to the new Plan, both at the same instant: the row it was cut from.
const originOf = (
  row: HealthPauseDto,
  pauses: readonly HealthPauseDto[],
): HealthPauseDto | undefined => {
  const given = row.changes[0];
  if (given === undefined || given.startsOn === null) return undefined;
  const eve = addDays(given.startsOn, -1);
  return pauses.find(
    ({ id, changes }) =>
      id !== row.id &&
      changes
        .slice(1)
        .some(
          ({ changedAt, endsOn }) =>
            changedAt === given.changedAt && endsOn === eve,
        ),
  );
};

const firstOf = (
  row: HealthPauseDto,
  pauses: readonly HealthPauseDto[],
): HealthPauseDto => {
  const origin = originOf(row, pauses);
  return origin === undefined ? row : firstOf(origin, pauses);
};

// Who gave it and who moved it: the renewal that split it did neither.
const ownChanges = (
  halves: readonly HealthPauseDto[],
  pauses: readonly HealthPauseDto[],
): HealthPauseDto["changes"] => {
  const splits = new Set(
    pauses
      .filter((pause) => originOf(pause, pauses) !== undefined)
      .map(({ changes }) => changes[0]?.changedAt),
  );
  const given = halves
    .slice(0, 1)
    .flatMap((half) => firstOf(half, pauses).changes.slice(0, 1));
  const later = halves
    .flatMap(({ changes }) => changes.slice(1))
    .filter(({ changedAt }) => !splits.has(changedAt))
    .sort((one, other) => one.changedAt.localeCompare(other.changedAt));
  return [...given, ...later];
};

// The API says which rows are one pause, and its dates; the row of its last
// days stands for it, because ending any of them ends it all (R14).
const wholeOf = (
  whole: NonNullable<HealthPauseDto["wholePause"]>,
  pauses: readonly HealthPauseDto[],
): WholePause[] => {
  const rows = whole.halves.flatMap((half) =>
    pauses.filter(({ id }) => id === half.id),
  );
  const last = whole.halves.at(-1);
  const row = rows.at(-1);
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
      changes: ownChanges(rows, pauses),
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
