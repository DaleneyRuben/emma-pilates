import { formatListDate } from "@pilates/api-contracts";

export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? "";
}

/** «dom 8 feb»: FIX-090's list date, also inside a sentence («vence el dom 8 feb»). */
export function formatCivilDate(civilDate: string): string {
  return formatListDate(civilDate);
}

export function evaluationShortcut(nextStartsAt: string | undefined): string {
  return nextStartsAt === undefined
    ? "Agenda tu cita del mes"
    : `Próxima: ${formatListDate(nextStartsAt)}`;
}

// BKM-014: the reward is one class, not credit. The count still names the tile.
export function referralShortcut(count: number | undefined): string {
  if (count === undefined || count === 0) return "Invita a una amiga a una clase gratis";
  return count === 1 ? "1 amiga invitada" : `${count} amigas invitadas`;
}

export function describeAllowance(remaining: number, original: number): string {
  return `${remaining} de ${original} clases`;
}

/** Whole days from one civil date (YYYY-MM-DD) to another, in UTC so no clock change shifts them. */
export function civilDays(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/** The next class's label (C02): «Hoy», «Mañana» or «En 3 días». */
export function daysUntilLabel(classDay: string, today: string): string {
  const days = civilDays(today, classDay);
  if (days <= 0) return "Hoy";
  if (days === 1) return "Mañana";
  return `En ${days} días`;
}
