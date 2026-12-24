import type { RecommendationDto } from "@pilates/api-contracts";
import { weekdayName } from "../lib/bolivia-time";
import type { RecommendationGroup } from "./recommendation-groups";
import { recommendationGroups } from "./recommendation-groups";

/** «lunes, martes y jueves». */
const spoken = (words: readonly string[]) =>
  words.length <= 1
    ? (words[0] ?? "")
    : `${words.slice(0, -1).join(", ")} y ${words.at(-1)}`;

const plural = (day: string) => (day.endsWith("s") ? day : `${day}s`);

/** «de lunes a sábado», «los martes y jueves». */
export function spokenDays(weekdays: readonly number[]): string {
  const days = [...new Set(weekdays)].sort((a, b) => a - b);
  const first = days[0];
  const last = days.at(-1);
  if (first === undefined || last === undefined) return "";
  return days.length > 2 && last - first === days.length - 1
    ? `de ${weekdayName(first)} a ${weekdayName(last)}`
    : `los ${spoken(days.map((day) => plural(weekdayName(day))))}`;
}

const weekdaysOf = (items: readonly RecommendationDto[]) =>
  items.flatMap((item) => (item.weekday === undefined ? [] : [item.weekday]));

/**
 * 9F: the month's open findings, one row per Trainer and one for the
 * Clients, in the words of «El mes». The studio's rule for a weak schedule
 * is fewer than 3 bookings a class on average.
 */
export function openFindings(
  recommendations: readonly RecommendationDto[],
): RecommendationGroup[] {
  return recommendationGroups(recommendations).groups.map((group) => {
    if (group.kind === "clients") {
      const count = group.ids.length;
      return {
        ...group,
        title:
          count === 1
            ? "Escribe a 1 clienta que tiene plan y no reservó"
            : `Escribe a ${count} clientas que tienen plan y no reservaron`,
        note: `${group.note}.`,
      };
    }
    const days = spokenDays(
      weekdaysOf(recommendations.filter(({ id }) => group.ids.includes(id))),
    );
    return {
      ...group,
      note: `En promedio, menos de 3 reservas por clase${days === "" ? "" : `, ${days}`}.`,
    };
  });
}

export type SettledFinding = {
  key: string;
  dismissed: boolean;
  title: string;
  note: string;
};

/** What was discarded or solved itself, one row per person and outcome. */
export function settledFindings(
  recommendations: readonly RecommendationDto[],
): SettledFinding[] {
  const rows = new Map<string, SettledFinding>();
  for (const item of recommendations) {
    if (item.state !== "dismissed" && item.state !== "resolved") continue;
    const dismissed = item.state === "dismissed";
    const client = item.rule === "inactive_client";
    const who = client
      ? (item.clientName ?? "una clienta")
      : (item.trainerName ?? "una instructora");
    const person = client ? item.subject : item.subject.split(":")[0];
    const key = `${item.rule}:${person}:${item.state}`;
    rows.set(key, {
      key,
      dismissed,
      title: client ? `Escribe a ${who}` : `Revisa el horario de ${who}`,
      note: dismissed ? "Descartada." : client ? "Ya reservó." : "Resuelta.",
    });
  }
  return [...rows.values()];
}
