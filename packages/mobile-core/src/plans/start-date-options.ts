import { boliviaCivilDate, upcomingCivilDates } from "../time/session-format";

export type StartDateOption = {
  date: string;
  label: string;
  weekday: string;
  day: string;
};

const addDays = (civilDate: string, days: number): string => {
  const date = new Date(`${civilDate}T12:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

/** The Opening Date while it is still ahead: no first Plan starts before it. */
export function openingAhead(today: string, openingDate: string | null): string | null {
  return openingDate !== null && openingDate > today ? openingDate : null;
}

// booking ADR-0005 and ADR-0018: today through today plus the Studio Settings
// limit; before the opening, the opening day through that many days after it.
export function startDateOptions(input: {
  today?: string;
  startDateLimitDays: number;
  openingDate: string | null;
}): StartDateOption[] {
  const today = input.today ?? boliviaCivilDate(new Date());
  const first = openingAhead(today, input.openingDate) ?? today;

  return upcomingCivilDates(first, input.startDateLimitDays + 1).map((date) => ({
    date,
    label: date === today ? "Hoy" : date,
    weekday: date === today ? "Hoy" : "",
    day: date.slice(8, 10).replace(/^0/, ""),
  }));
}

export function renewalStartsOn(currentEndsOn: string): string {
  return addDays(currentEndsOn, 1);
}

// booking ADR-0013: with a Plan in force, the next one starts on a day from
// the day after the current end through this many days after it.
export const nextPlanStartWindowDays = 28;

export function nextPlanStartOptions(firstDay: string): StartDateOption[] {
  return upcomingCivilDates(firstDay, nextPlanStartWindowDays).map((date) => ({
    date,
    label: date,
    weekday: "",
    day: date.slice(8, 10).replace(/^0/, ""),
  }));
}

export function addCivilDays(civilDate: string, days: number): string {
  return addDays(civilDate, days);
}
