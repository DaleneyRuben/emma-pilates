import { isWholeMonth, type PayPeriod } from './pay-period';

const monthNames = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
] as const;

/** «noviembre», of a civil date at UTC midnight. */
export const monthName = (month: Date): string =>
  monthNames[month.getUTCMonth()];

const weekdays = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
] as const;
const shortMonths = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
] as const;

const dayMilliseconds = 86_400_000;
const lastDayOf = (period: PayPeriod) =>
  new Date(period.until.getTime() - dayMilliseconds);
const daysOf = (period: PayPeriod) =>
  Math.round(
    (period.until.getTime() - period.from.getTime()) / dayMilliseconds,
  );
const dayMonth = (date: Date) =>
  `${date.getUTCDate()} ${shortMonths[date.getUTCMonth()]}`;
const capitalized = (text: string) => text[0].toUpperCase() + text.slice(1);

// «7–13 dic», or «28 dic – 3 ene» across two months.
const rangeText = (period: PayPeriod): string => {
  const last = lastDayOf(period);
  return period.from.getUTCMonth() === last.getUTCMonth()
    ? `${period.from.getUTCDate()}–${dayMonth(last)}`
    : `${dayMonth(period.from)} – ${dayMonth(last)}`;
};

const isWeek = (period: PayPeriod) =>
  daysOf(period) === 7 && period.from.getUTCDay() === 1;

const isQuincena = (period: PayPeriod) => {
  const start = period.from.getUTCDate();
  const last = lastDayOf(period);
  if (period.from.getUTCMonth() !== last.getUTCMonth()) return false;
  if (start === 1) return last.getUTCDate() === 15;
  return start === 16 && period.until.getUTCDate() === 1;
};

// AFT-027 (follow-ups 339 and 339a): one label for a statement on every
// surface. «Miércoles 16 dic», «Semana 7–13 dic», «1–15 dic», «Diciembre»,
// «Evaluación · Mariana Peña».
export const payPeriodLabel = (
  period: PayPeriod & { evaluationClientName?: string | null },
): string => {
  if (
    period.evaluationClientName !== undefined &&
    period.evaluationClientName !== null
  ) {
    return `Evaluación · ${period.evaluationClientName}`;
  }
  if (isWholeMonth(period)) return capitalized(monthName(period.from));
  if (daysOf(period) === 1) {
    return `${weekdays[period.from.getUTCDay()]} ${dayMonth(period.from)}`;
  }
  return isWeek(period) ? `Semana ${rangeText(period)}` : rangeText(period);
};

// Follow-up 339b: what a payment paid, after «Te pagamos Bs … por».
export const paidForText = (period: PayPeriod): string => {
  if (isWholeMonth(period)) return monthName(period.from);
  if (daysOf(period) === 1) return `el día ${dayMonth(period.from)}`;
  if (isWeek(period)) return `la semana ${rangeText(period)}`;
  if (isQuincena(period)) return `la quincena ${rangeText(period)}`;
  return `los días ${rangeText(period)}`;
};

export type PayPeriodShape = 'day' | 'week' | 'half' | 'month' | 'short';

// AFT-027: what a period is, read from its dates.
export const payPeriodShape = (period: PayPeriod): PayPeriodShape => {
  if (isWholeMonth(period)) return 'month';
  if (daysOf(period) === 1) return 'day';
  if (isWeek(period)) return 'week';
  if (isQuincena(period)) return 'half';
  return 'short';
};
