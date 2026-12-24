import { formatListDate, formatMoney } from "@pilates/api-contracts";
import type {
  EarningConceptDto,
  EarningEvaluationsDto,
  EarningPeriodDto,
  OwnEarlierMonthDto,
  OwnMonthEarningsDto,
  PayStatementDto,
} from "@pilates/api-contracts";
import { boliviaCivilDate, brand, formatMonthHeading } from "@pilates/mobile-core";

// Follow-up 339a «Lo que ganaste por mes» (E-M10p, E-M10q, E-M10c, E-M10n):
// what each line of the screen says.

/** «2026-12», the Bolivia month of today. */
export const currentMonth = (now: Date) => boliviaCivilDate(now).slice(0, 7);

/** «Diciembre 2026» from «2026-12»; noon in Bolivia keeps the day in its month. */
export const monthTitle = (month: string) => formatMonthHeading(`${month}-01T12:00:00-04:00`);

/** «8 ene» from «2027-01-08». */
const dayMonth = (date: string) => formatListDate(date).split(" ").slice(1).join(" ");

const paidOn = (date: string | null) =>
  date === null ? "pagado" : `pagado el ${formatListDate(date)}`;

export type EarningLine = {
  key: string;
  label: string;
  detail: string | null;
  amount: string;
  /** The dot's tone when it is not rosa profundo: a concept has the one of its statement. */
  dot?: string;
  /** The statement the row opens, when there is one. */
  statementId: string | null;
  /** «Pagadas» opens the month's paid Evaluations (EP-mes-fila). */
  opensPaid?: boolean;
};

/** The card's eyebrow: «hasta hoy» while a bonus is still to be decided. */
export const totalEyebrow = (earnings: OwnMonthEarningsDto) =>
  earnings.untilToday ? "Total del mes hasta hoy" : "Total del mes";

/** The line under the total, or none for a month with nothing earned. */
export function totalNote(earnings: OwnMonthEarningsDto): string | null {
  const paid = earnings.paidCentavos;
  const decidedOn = earnings.concepts?.find((concept) => concept.decidedOn !== null)?.decidedOn;
  if (earnings.untilToday && decidedOn !== undefined && decidedOn !== null) {
    const done = paid === 0 ? "nada pagado todavía" : `${formatMoney(paid)} pagado`;
    return `Por cobrar desde el ${dayMonth(decidedOn)}, más el bono · ${done}`;
  }
  if (earnings.totalCentavos === 0) return null;
  if (earnings.pendingCentavos === 0) return "Todo pagado";
  return `${formatMoney(paid)} pagado · ${formatMoney(earnings.pendingCentavos)} por cobrar`;
}

const standingText: Record<EarningPeriodDto["standing"], string> = {
  paid: "pagado",
  in_review: "en revisión",
  running: "en curso",
};

// «6 clases», «6 clases hasta hoy» while the period runs; nothing with none.
function classes(period: EarningPeriodDto): string | null {
  const count = period.classCount;
  if (count <= 0) return null;
  const noun = count === 1 ? "1 clase" : `${count} clases`;
  return period.standing === "running" ? `${noun} hasta hoy` : noun;
}

// What holds a period in review, worded as Mis pagos words it (E-M01q); a
// server of before 1.7.0 does not say how many classes.
function standing(period: EarningPeriodDto): string {
  const missing = (period.classesWithoutAttendance as number | undefined) ?? 0;
  if (period.standing !== "in_review" || missing === 0) return standingText[period.standing];
  return missing === 1 ? "falta 1 asistencia" : `faltan ${missing} asistencias`;
}

/** E-M10q: a whole month's payment day has no weekday, «pagado el 1 dic». */
const monthPaidOn = (date: string | null) =>
  date === null ? "pagado" : `pagado el ${dayMonth(date)}`;

/**
 * «Tus pagos del mes»: one row per period, clipped to the month, with her
 * classes in it. A whole month reads «Noviembre, por mes» (E-M10q); for the
 * Nutritionist (`perEvaluation`) it is the month paid before she was paid
 * per evaluation (E-M10n), which its line says instead.
 */
export const periodLines = (periods: EarningPeriodDto[], perEvaluation: boolean): EarningLine[] =>
  periods.map((period) => {
    const month = period.kind === "month";
    const before = month && perEvaluation;
    const state =
      period.standing !== "paid"
        ? standing(period)
        : month && !before
          ? monthPaidOn(period.paidOn)
          : paidOn(period.paidOn);
    const detail = [before ? "Por mes, antes del cambio" : classes(period), state]
      .filter((part) => part !== null)
      .join(" · ");
    return {
      key: period.statementId,
      label: month && !before ? `${period.label}, por mes` : period.label,
      detail,
      amount: formatMoney(period.amountCentavos),
      statementId: period.statementId,
    };
  });

const conceptLabel: Record<EarningConceptDto["kind"], string> = {
  base: "Base",
  new_clients: "Clientas nuevas",
  renewal_bonus: "Bono de renovación",
};

const conceptDot: Partial<Record<EarningConceptDto["kind"], string>> = {
  base: brand.rosaEmpolvado,
  renewal_bonus: brand.outline,
};

/** «Cómo se compone»: the Coordinator's base, new Clients and bonus, each opening her statement. */
export const conceptLines = (
  concepts: EarningConceptDto[],
  statementId: string | null,
): EarningLine[] =>
  concepts.map((concept) => ({
    key: concept.kind,
    label: conceptLabel[concept.kind],
    detail:
      concept.decidedOn === null ? concept.detail : `Se calcula el ${dayMonth(concept.decidedOn)}`,
    amount: concept.amountCentavos === null ? "Por calcular" : formatMoney(concept.amountCentavos),
    dot: conceptDot[concept.kind],
    statementId,
  }));

/**
 * What each of a month's Evaluations paid, by whether it is paid already. The
 * month itself only says how many and how much, and an average is not a price.
 */
export function evaluationPrices(
  statements: PayStatementDto[],
  month: string,
): { paid: number[]; pending: number[] } {
  const amounts = (paid: boolean) =>
    statements
      .filter(
        (statement) =>
          statement.periodStart.startsWith(month) && (statement.state === "approved") === paid,
      )
      .flatMap((statement) => statement.lines)
      .filter((line) => line.kind === "evaluation")
      .map((line) => line.amountCentavos);
  return { paid: amounts(true), pending: amounts(false) };
}

/** «7 evaluaciones × Bs 50»; without one known price for all, only the count. */
export function evaluationCount(count: number, centavos: number, prices: number[]): string {
  if (count === 1) return `1 evaluación × ${formatMoney(centavos)}`;
  const [price] = prices;
  const onePrice =
    price !== undefined &&
    prices.length === count &&
    prices.every((each) => each === price) &&
    price * count === centavos;
  return onePrice ? `${count} evaluaciones × ${formatMoney(price)}` : `${count} evaluaciones`;
}

/** «Tus evaluaciones del mes»: what is paid and what is to collect, each side only when it has any. */
export function evaluationLines(
  evaluations: EarningEvaluationsDto,
  prices: ReturnType<typeof evaluationPrices>,
  opensPaid = false,
): EarningLine[] {
  const sides = [
    {
      key: "paid",
      label: "Pagadas",
      count: evaluations.paidCount,
      centavos: evaluations.paidCentavos,
      prices: prices.paid,
    },
    {
      key: "pending",
      label: "Por cobrar",
      count: evaluations.pendingCount,
      centavos: evaluations.pendingCentavos,
      prices: prices.pending,
    },
  ];
  return sides
    .filter((side) => side.count > 0)
    .map((side) => ({
      key: side.key,
      label: side.label,
      detail: evaluationCount(side.count, side.centavos, side.prices),
      amount: formatMoney(side.centavos),
      statementId: null,
      opensPaid: opensPaid && side.key === "paid",
    }));
}

/** «Meses anteriores»: whether it is all paid, and its line. */
export function earlierMonthLine(month: OwnEarlierMonthDto): { paid: boolean; line: string } {
  const pending = month.totalCentavos - month.paidCentavos;
  const paid = pending <= 0;
  const state = paid
    ? paidOn(month.lastPaidOn)
    : `${formatMoney(month.paidCentavos)} pagado · ${formatMoney(pending)} por cobrar`;
  if (month.baseCentavos !== null) {
    const earned = month.bonusesCentavos ?? 0;
    const undecided = ((month.bonusDecidedOn as string | null | undefined) ?? null) !== null;
    const line = [
      `Base ${formatMoney(month.baseCentavos)}`,
      // «sin bonos» only once the renewal bonus is decided (audit 2-198, decision P22).
      earned > 0 ? `bonos ${formatMoney(earned)}` : undecided ? null : "sin bonos",
      undecided ? "bono por calcular" : null,
      state,
    ];
    return { paid, line: line.filter((part) => part !== null).join(" · ") };
  }
  if (!paid) return { paid, line: state };
  // E-M10n: a Nutritionist's month paid as a month, before each Evaluation was paid apart.
  if (month.paidByMonth) return { paid, line: `Por mes, antes del cambio · ${state}` };
  return {
    paid,
    line:
      month.lastPaidOn === null
        ? "Todo pagado"
        : `Todo pagado · el ${formatListDate(month.lastPaidOn)}`,
  };
}
