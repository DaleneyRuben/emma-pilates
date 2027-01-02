import { formatListDate } from "@pilates/api-contracts";
import { formatMonthHeading } from "@pilates/mobile-core";

const civilUtc = (date: string) => new Date(`${date}T00:00:00.000Z`);

/** «17 nov» from «mar 17 nov». */
const dayMonth = (date: string) => formatListDate(date).split(" ").slice(1).join(" ");

export type PayPeriodNames = {
  /** The statement's title: «Octubre 2026» or «dom 1 nov – mar 17 nov». */
  heading: string;
  /** A back link to it: «Pago de octubre», «Pago del 1 al 17 nov». */
  label: string;
  /** Its row in «Historial»: «Octubre 2026», «1–17 nov». */
  short: string;
  /** The Mis pagos card: «Tu pago de octubre», «Pago del dom 1 nov – mar 17 nov». */
  hero: string;
  /** In a sentence: «Octubre», «1–17 nov». */
  name: string;
  /** Its classes by day (E-M12a): «Clases de octubre», «Clases del 1 al 17 nov». */
  classes: string;
};

/**
 * BKO-009 and decision 1.4: how a statement's period is named. A whole month
 * keeps its heading («Octubre 2026»); a day or any other period names its
 * days, the last one included, since the API's period end is exclusive.
 */
export function payPeriodHeading(statement: {
  periodStart: string;
  periodEnd: string;
}): PayPeriodNames {
  const start = civilUtc(statement.periodStart);
  const end = civilUtc(statement.periodEnd);
  const wholeMonth =
    start.getUTCDate() === 1 &&
    end.getTime() === Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1);
  if (wholeMonth) {
    // Noon in Bolivia keeps the civil date in its month.
    const heading = formatMonthHeading(`${statement.periodStart}T12:00:00-04:00`);
    const [name = heading] = heading.split(" ");
    const month = name.toLowerCase();
    return {
      heading,
      label: `Pago de ${month}`,
      short: heading,
      hero: `Tu pago de ${month}`,
      name,
      classes: `Clases de ${month}`,
    };
  }
  const first = statement.periodStart;
  const last = new Date(end.getTime() - 24 * 60 * 60 * 1_000).toISOString().slice(0, 10);
  // Audit E13: a date never breaks inside itself («mar 17» / «nov»); the line
  // may still break at the dash.
  const whole = (date: string) => formatListDate(date).replace(/ /g, " ");
  if (first === last) {
    const day = dayMonth(first);
    return {
      heading: whole(first),
      label: `Pago del ${day}`,
      short: day,
      hero: `Pago del ${formatListDate(first)}`,
      name: day,
      classes: `Clases del ${day}`,
    };
  }
  const sameMonth = first.slice(0, 7) === last.slice(0, 7);
  const from = sameMonth ? String(start.getUTCDate()) : dayMonth(first);
  const to = dayMonth(last);
  // CRU-011: two days of one month join as the lists write them, «1–15 dic».
  const short = sameMonth ? `${from}–${to}` : `${from} – ${to}`;
  return {
    heading: `${whole(first)} – ${whole(last)}`,
    label: `Pago del ${from} al ${to}`,
    short,
    hero: `Pago del ${formatListDate(first)} – ${formatListDate(last)}`,
    name: short,
    classes: `Clases del ${from} al ${to}`,
  };
}

/** AFT-027: what a statement pays, from its dates (or its Evaluation). */
export type PeriodKind = "day" | "week" | "half" | "month" | "short" | "evaluation";

export function periodKind(statement: {
  periodStart: string;
  periodEnd: string;
  evaluationId?: string | null;
}): PeriodKind {
  if (statement.evaluationId !== undefined && statement.evaluationId !== null) return "evaluation";
  const start = civilUtc(statement.periodStart);
  const end = civilUtc(statement.periodEnd);
  const days = Math.round((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1_000));
  const nextMonth = Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1);
  if (start.getUTCDate() === 1 && end.getTime() === nextMonth) return "month";
  if (days === 1) return "day";
  // Semanal runs lunes–domingo.
  if (days === 7 && start.getUTCDay() === 1) return "week";
  const sixteenth = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 16);
  if (start.getUTCDate() === 1 && end.getTime() === sixteenth) return "half";
  if (start.getUTCDate() === 16 && end.getTime() === nextMonth) return "half";
  return "short";
}

/** «quincena», «semana», «mes», «día» or «período», for «Tu quincena se revisa…». */
export const periodNoun: Record<PeriodKind, string> = {
  day: "día",
  week: "semana",
  half: "quincena",
  month: "mes",
  short: "período",
  evaluation: "evaluación",
};
