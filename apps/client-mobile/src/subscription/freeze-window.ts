import { type ClientSubscriptionDto, formatListDate } from "@pilates/api-contracts";
import { addCivilDays, boliviaCivilDate } from "@pilates/mobile-core";

// Walkthrough finding 51: the Freeze rules of booking ADR-0010 and the
// backend's freeze.ts, so Pausar plan refuses before sending and says why:
// the first day is today or later, the last on or before the term's end, and
// at most 15 days. A next plan takes no days away: it moves too (348).
export const maxFreezeDays = 15;

const weekdays = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
const asDate = (civil: string) => new Date(`${civil}T12:00:00.000Z`);

/** Whole days from one civil date to another. */
export function civilDaysBetween(from: string, to: string): number {
  return Math.round((asDate(to).getTime() - asDate(from).getTime()) / 86_400_000);
}

/** «sáb 30 ene», FIX-090's list date, also inside a sentence. */
export function dayMonth(civil: string): string {
  return formatListDate(civil);
}

export type FreezeTerm = {
  today: string;
  termStartsOn: string;
  termEndsOn: string;
};

export type FreezeWindow = {
  firstDay: string;
  lastDay: string;
  maxDays(start: string): number;
  /** The plan's end as a reason; C12i8 keeps the rules line beside it. */
  endReason: string;
  /** Why a day can't be picked: as a first day, or as the last after `start`. */
  whyOff(day: string, start: string | null): string | null;
};

export function freezeWindow(term: FreezeTerm): FreezeWindow {
  const firstDay = term.today > term.termStartsOn ? term.today : term.termStartsOn;
  const endReason = `Tu plan vence el ${dayMonth(term.termEndsOn)}: la pausa tiene que terminar ese día o antes.`;
  const maxDays = (start: string) =>
    Math.min(maxFreezeDays, civilDaysBetween(start, term.termEndsOn) + 1);
  return {
    firstDay,
    lastDay: term.termEndsOn,
    maxDays,
    endReason,
    whyOff(day, start) {
      if (day < term.today) return "Ese día ya pasó.";
      if (day > term.termEndsOn) return endReason;
      if (start === null || day < start) return null;
      const max = maxDays(start);
      if (civilDaysBetween(start, day) + 1 <= max) return null;
      if (max === civilDaysBetween(start, term.termEndsOn) + 1) return endReason;
      return `Puedes pausar hasta ${maxFreezeDays} días: el último día posible es el ${dayMonth(addCivilDays(start, maxFreezeDays - 1))}.`;
    },
  };
}

export type FreezeSummary = {
  range: string;
  days: string;
  frozenDays: number;
  /** The paused days the plan gets back: not the ones the studio closed. */
  addedDays: number;
  newEndsOn: string;
  newEnd: string;
  was: string;
};

/**
 * A plan's end that many open days later, as the backend's closed-days.ts
 * counts them: a day the studio already gave back adds nothing and no plan
 * ends or starts on one (booking ADR-0024).
 */
function addOpenDays(day: string, days: number, closedDays: readonly string[]): string {
  let moved = day;
  for (let left = days; left > 0;) {
    moved = addCivilDays(moved, 1);
    if (!closedDays.includes(moved)) left -= 1;
  }
  return moved;
}

/** The summary card: «Del lun 16 al dom 22 de noviembre», days, moved end. */
export function freezeSummary(
  termEndsOn: string,
  start: string,
  end: string,
  closedDays: readonly string[] = [],
): FreezeSummary {
  const frozenDays = civilDaysBetween(start, end) + 1;
  const addedDays = frozenDays - closedDays.filter((day) => day >= start && day <= end).length;
  const newEndsOn = addOpenDays(termEndsOn, addedDays, closedDays);
  return {
    range: freezeRange(start, end),
    days: frozenDays === 1 ? "1 día" : `${frozenDays} días`,
    frozenDays,
    addedDays,
    newEndsOn,
    newEnd: dayMonth(newEndsOn),
    was: `antes, el ${dayMonth(termEndsOn)}`,
  };
}

/** What the server says of the plan after this one. */
export type QueuedPlan = Pick<
  ClientSubscriptionDto,
  "closedDays" | "freezeMovesNextPlan" | "queuedPlanStartsOn"
>;

/** When her next plan starts, before and after the pause. */
export type MovedNextPlan = { startsOn: string; startsOnAfter: string };

/** Follow-up 348: where the days she chose take her next plan; null when nothing moves. */
export function movedNextPlan(
  { closedDays = [], freezeMovesNextPlan, queuedPlanStartsOn }: QueuedPlan,
  days: number,
): MovedNextPlan | null {
  if (freezeMovesNextPlan !== true || queuedPlanStartsOn === undefined) return null;
  let firstOpenDay = queuedPlanStartsOn;
  while (days > 0 && closedDays.includes(firstOpenDay))
    firstOpenDay = addCivilDays(firstOpenDay, 1);
  return {
    startsOn: queuedPlanStartsOn,
    startsOnAfter: addOpenDays(firstOpenDay, days, closedDays),
  };
}

/** «Del lun 16 al dom 22 nov», both months when it crosses one. */
export function freezeRange(start: string, end: string): string {
  if (start === end) return `El ${dayMonth(start)}`;
  const sameMonth = start.slice(0, 7) === end.slice(0, 7);
  const first = sameMonth
    ? `${weekdays[asDate(start).getUTCDay()]} ${asDate(start).getUTCDate()}`
    : dayMonth(start);
  return `Del ${first} al ${dayMonth(end)}`;
}

/** «Hasta el dom 20 dic» once a pause started, its days before (Inicio and Reservar). */
export function pauseDays(
  { endsOn, startsOn }: { endsOn: string; startsOn: string },
  today = boliviaCivilDate(new Date()),
): string {
  return startsOn <= today ? `Hasta el ${dayMonth(endsOn)}` : freezeRange(startsOn, endsOn);
}

/**
 * The API answers every refused request as `freeze_not_allowed`. Once the
 * plan is read again, this names what failed, or null when nothing explains
 * it (the caller then says it generically).
 */
export function freezeRefusal(
  facts: FreezeTerm & {
    freezeState: "requested" | "approved" | "refused" | "withdrawn" | null;
  },
  start: string,
  end: string,
): string | null {
  if (facts.freezeState === "requested" || facts.freezeState === "approved") {
    return "Ya pediste una pausa para este plan.";
  }
  const window = freezeWindow(facts);
  return window.whyOff(start, null) ?? window.whyOff(end, start);
}
