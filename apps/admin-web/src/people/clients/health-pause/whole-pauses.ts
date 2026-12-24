import type { HealthPauseDto } from "@pilates/api-contracts";
import { addDays } from "../../../lib/bolivia-time";
import { isLivePause } from "./health-pause-copy";

/** A pause as she lives it, whichever Plans its days are on. */
export type WholePause = HealthPauseDto & {
  /** Two Plans share it: it can be ended or removed, not moved. */
  shared: boolean;
};

type Change = HealthPauseDto["changes"][number];

// A renewal that begins inside a pause cuts it the evening before and gives
// the rest to the new Plan, both at the same instant (booking ADR-0005).
const cutOf = (
  first: HealthPauseDto,
  rest: HealthPauseDto,
): Change | undefined => {
  const given = rest.changes[0];
  if (given?.kind !== "granted" || given.startsOn === null) return undefined;
  const eve = addDays(given.startsOn, -1);
  return first.changes.find(
    ({ kind, endsOn, changedAt }) =>
      kind === "changed" && endsOn === eve && changedAt === given.changedAt,
  );
};

const joined = (first: WholePause, rest: HealthPauseDto): WholePause | null => {
  if (rest.startsOn !== addDays(first.endsOn, 1)) return null;
  const cut = cutOf(first, rest);
  if (cut === undefined) return null;
  return {
    // The last half names it: ending either one ends both (R14).
    ...rest,
    state:
      rest.state === "ended" || first.state === "scheduled"
        ? rest.state
        : "active",
    startsOn: first.startsOn,
    note: rest.note ?? first.note,
    canChangeFirstDay: false,
    shared: true,
    // Who gave it and who moved it, without what the sale wrote.
    changes: [
      ...first.changes.filter((change) => change !== cut),
      ...rest.changes.slice(1),
    ].sort((one, other) => one.changedAt.localeCompare(other.changedAt)),
  };
};

/** What the file shows: her live pauses, first to last, each one once. */
export function wholePauses(pauses: readonly HealthPauseDto[]): WholePause[] {
  const whole: WholePause[] = [];
  const kept = pauses
    .filter(({ state }) => state !== "removed")
    .sort((one, other) => one.startsOn.localeCompare(other.startsOn));
  for (const pause of kept) {
    const last = whole.at(-1);
    const both = last === undefined ? null : joined(last, pause);
    if (both === null) whole.push({ ...pause, shared: false });
    else whole[whole.length - 1] = both;
  }
  // Only now: a half that is over still says when the pause began.
  return whole.filter(isLivePause);
}
