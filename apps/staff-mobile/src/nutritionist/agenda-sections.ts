import type { NutritionistAgendaEntryDto } from "@pilates/api-contracts";

import { civilDateOf } from "./nutritionist-format";

export type EvaluationMark = "attended" | "no_show";
type Entry = NutritionistAgendaEntryDto;

const startOf = (entry: Entry) => new Date(entry.startsAt).getTime();
const endOf = (entry: Entry) => new Date(entry.endsAt).getTime();

/** Her marks saved in this visit win over the last read until the agenda reloads. */
export const withMark = (entry: Entry, marks: Readonly<Record<string, EvaluationMark>>): Entry => {
  const mark = marks[entry.evaluationId];
  return mark === undefined ? entry : { ...entry, attendance: mark };
};

/**
 * Mi agenda's parts (redesign E-N01, owner round 4 E-N13):
 * - the hero is the first evaluation that has not ended on the chosen day
 *   («Hoy» shows every coming day, as before);
 * - «Después» is the rest of them;
 * - «Sin marcar» is every evaluation that started with no mark yet, except the
 *   hero, which asks on its own card. No time limit (OQ-10 b).
 */
export function agendaSections({
  agenda,
  marks,
  now,
  past,
  selectedDate,
  today,
}: {
  agenda: readonly Entry[];
  marks: Readonly<Record<string, EvaluationMark>>;
  now: number;
  past: readonly Entry[];
  selectedDate: string;
  today: string;
}) {
  const coming = agenda
    .map((entry) => withMark(entry, marks))
    .filter((entry) => endOf(entry) > now)
    .filter((entry) => selectedDate === today || civilDateOf(entry.startsAt) === selectedDate);
  const [hero, ...later] = coming;
  const seen = new Set<string>();
  const unmarked = [...past, ...agenda]
    .map((entry) => withMark(entry, marks))
    .filter((entry) => {
      if (seen.has(entry.evaluationId)) return false;
      seen.add(entry.evaluationId);
      return (
        (entry.attendance ?? null) === null &&
        startOf(entry) <= now &&
        entry.evaluationId !== hero?.evaluationId
      );
    })
    .sort((first, second) => startOf(first) - startOf(second));
  return { hero, later, unmarked };
}

/**
 * Decision 2.2: how many evaluations each day of the strip holds, from the
 * agenda read. Tester OBS3: it counts what the screen shows, so an evaluation
 * that ended and was marked (listed nowhere) is left out; one still unmarked
 * stays, under «Sin marcar».
 */
export function weekCounts(
  agenda: readonly Entry[],
  dates: readonly string[],
  { marks, now }: { marks: Readonly<Record<string, EvaluationMark>>; now: number },
): Record<string, number> {
  const counts: Record<string, number> = Object.fromEntries(dates.map((date) => [date, 0]));
  for (const entry of agenda.map((each) => withMark(each, marks))) {
    if (endOf(entry) <= now && (entry.attendance ?? null) !== null) continue;
    const date = civilDateOf(entry.startsAt);
    if (counts[date] !== undefined) counts[date] += 1;
  }
  return counts;
}
