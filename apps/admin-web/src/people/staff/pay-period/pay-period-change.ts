import { formatListDate } from "@pilates/api-contracts";
import { addDays, weekdayOf } from "../../../lib/bolivia-time";
import { payPeriodNames, type PayPeriod } from "./pay-period-options";

/** [from, until) of civil days, `until` exclusive, as the API sends them. */
export type DayRange = { from: string; until: string };

export type PayPeriodChange = {
  period: PayPeriod;
  /** Its first day. */
  startsOn: string;
  /** The days before it, paid apart; null when it starts right after. */
  short: DayRange | null;
};

const firstOfNextMonth = (day: string) => {
  const [year, month] = day.split("-").map(Number) as [number, number];
  return month === 12
    ? `${year + 1}-01-01`
    : `${year}-${String(month + 1).padStart(2, "0")}-01`;
};

/** The calendar period of a kind that holds a civil day. */
const periodHolding = (kind: PayPeriod, day: string): DayRange => {
  const month = day.slice(0, 7);
  switch (kind) {
    case "DAILY":
      return { from: day, until: addDays(day, 1) };
    case "WEEKLY": {
      const from = addDays(day, 1 - weekdayOf(day));
      return { from, until: addDays(from, 7) };
    }
    case "SEMIMONTHLY":
      return Number(day.slice(8, 10)) <= 15
        ? { from: `${month}-01`, until: `${month}-16` }
        : { from: `${month}-16`, until: firstOfNextMonth(day) };
    case "MONTHLY":
      return { from: `${month}-01`, until: firstOfNextMonth(day) };
  }
};

/**
 * AFT-026 (follow-ups 339 and 339a): what saving another period would do,
 * the way the API schedules it. The period in force runs out; the new one
 * starts at its first start after that, and the days between are one short
 * period paid apart («Pagar aparte»). The short period of a change still
 * waiting, once it runs, is the one in progress instead.
 */
export function changeOf(
  current: PayPeriod,
  chosen: PayPeriod,
  today: string,
  running: DayRange | null = null,
): PayPeriodChange {
  const after =
    running !== null && running.from <= today && today < running.until
      ? running.until
      : periodHolding(current, today).until;
  const holding = periodHolding(chosen, after);
  const startsOn = holding.from === after ? after : holding.until;
  return {
    period: chosen,
    startsOn,
    short: startsOn === after ? null : { from: after, until: startsOn },
  };
}

const paidBy: Record<PayPeriod, string> = {
  DAILY: "por día",
  WEEKLY: "por semana",
  SEMIMONTHLY: "por quincena",
  MONTHLY: "por mes",
};

// «el jue 31 dic», «del lun 21 al jue 31 dic», «del lun 28 dic al dom 3 ene».
const daysText = ({ from, until }: DayRange): string => {
  const last = addDays(until, -1);
  if (last === from) return `el ${formatListDate(from)}`;
  const first =
    from.slice(0, 7) === last.slice(0, 7)
      ? formatListDate(from).split(" ").slice(0, 2).join(" ")
      : formatListDate(from);
  return `del ${first} al ${formatListDate(last)}`;
};

/**
 * RW-personal-periodo: «Hoy cobra por semana. Quincenal empieza el vie 1
 * ene; del lun 21 al jue 31 dic se le paga como un período corto.»
 */
export function changeLine(
  current: PayPeriod,
  change: PayPeriodChange,
): string {
  const starts = `Hoy cobra ${paidBy[current]}. ${payPeriodNames[change.period]} empieza el ${formatListDate(change.startsOn)}`;
  return change.short === null
    ? `${starts}.`
    : `${starts}; ${daysText(change.short)} se le paga como un período corto.`;
}
