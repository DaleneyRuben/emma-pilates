import type { ClassHistoryEntryDto } from "@pilates/api-contracts";

import { formatMonthHeading } from "../time/session-format";

export type ClassHistoryGroup = {
  heading: string;
  entries: ClassHistoryEntryDto[];
};

/** Splits the newest-first history into its month groups, in order. */
export function groupClassHistoryByMonth(entries: ClassHistoryEntryDto[]): ClassHistoryGroup[] {
  const groups: ClassHistoryGroup[] = [];
  for (const entry of entries) {
    const heading = formatMonthHeading(entry.startsAt);
    const group = groups.at(-1);
    if (group !== undefined && group.heading === heading) {
      group.entries.push(entry);
    } else {
      groups.push({ heading, entries: [entry] });
    }
  }
  return groups;
}

export function classCountLabel(count: number): string {
  return `${count} ${count === 1 ? "clase" : "clases"}`;
}

/** Item 11: whether she missed the class (a no-show still used a class of her plan). */
export function isAbsence(entry: ClassHistoryEntryDto): boolean {
  return entry.outcome === "absent";
}

/** A month's «2 clases · 1 falta»; «1 falta» alone when she missed every class. */
export function monthCountLabel(entries: readonly ClassHistoryEntryDto[]): string {
  const absences = entries.filter(isAbsence).length;
  const attended = entries.length - absences;
  const missed = `${absences} ${absences === 1 ? "falta" : "faltas"}`;
  if (absences === 0) return classCountLabel(attended);
  return attended === 0 ? missed : `${classCountLabel(attended)} · ${missed}`;
}

const monthFormatter = new Intl.DateTimeFormat("es-BO", {
  month: "long",
  timeZone: "America/La_Paz",
});
const yearFormatter = new Intl.DateTimeFormat("es-BO", {
  timeZone: "America/La_Paz",
  year: "numeric",
});

/**
 * The frames' «37 clases desde marzo», attended classes only (item 11); the
 * year is named only when it differs.
 */
export function summarizeClassHistory(all: ClassHistoryEntryDto[]): string {
  const entries = all.filter((entry) => !isAbsence(entry));
  if (entries.length === 0) return classCountLabel(0);
  const newest = new Date(entries[0].startsAt);
  const oldest = new Date(entries[entries.length - 1].startsAt);
  const since = monthFormatter.format(oldest);
  const year =
    yearFormatter.format(oldest) === yearFormatter.format(newest)
      ? ""
      : ` de ${yearFormatter.format(oldest)}`;
  return `${classCountLabel(entries.length)} desde ${since}${year}`;
}
