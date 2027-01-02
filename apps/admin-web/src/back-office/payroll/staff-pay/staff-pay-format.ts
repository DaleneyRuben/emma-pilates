import {
  formatListDate,
  staffRoleLabel,
  type StaffMemberDto,
  type StaffPayRowDto,
} from "@pilates/api-contracts";
import { boliviaToday } from "../../../lib/bolivia-time";
import { formatBolivianos } from "../../../lib/money";
import { formatPayPeriod, isWholeMonthPeriod } from "../pay-period-search";

const counted = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;

const lowerFirst = (text: string) =>
  text.charAt(0).toLocaleLowerCase("es") + text.slice(1);

/** «8 dic»: a day whose weekday the row leaves out. */
const shortDay = (date: string) =>
  formatListDate(date).split(" ").slice(1).join(" ");

const linesOf = (row: StaffPayRowDto, kind: string) =>
  row.statement.lines.filter((line) => line.kind === kind);

// A Nutritionist's evaluation the Client missed still counts (owner,
// 2026-11-28); its detail ends «· faltó» («· no vino» on an older one).
const missedMark = /(no vino|faltó)$/;
const missedOf = (row: StaffPayRowDto) =>
  linesOf(row, "evaluation").filter((line) =>
    missedMark.test(line.detail.trim()),
  ).length;

function evaluationSummary(row: StaffPayRowDto, missed: boolean): string {
  const evaluations = linesOf(row, "evaluation");
  const amounts = new Set(evaluations.map((line) => line.amountCentavos));
  const count = counted(evaluations.length, "evaluación", "evaluaciones");
  const [rate] = [...amounts];
  const base =
    amounts.size === 1 && rate !== undefined
      ? `${count} × ${formatBolivianos(rate)}`
      : count;
  const noShows = missedOf(row);
  if (!missed || noShows === 0) return base;
  return `${base} (${noShows} ${noShows === 1 ? "faltó" : "faltaron"})`;
}

// «Base Bs 3.500, 6 clientas nuevas y bono»: the parts with something in.
const joined = (parts: string[]): string =>
  parts.length <= 1
    ? (parts[0] ?? "")
    : `${parts.slice(0, -1).join(", ")} y ${parts.at(-1) ?? ""}`;

const countOf = (
  row: StaffPayRowDto,
  kind: string,
  one: string,
  many: string,
) => {
  const count = linesOf(row, kind).length;
  return count === 0 ? [] : [counted(count, one, many)];
};

function trainerSummary(row: StaffPayRowDto): string {
  const taught = countOf(row, "class", "clase", "clases");
  const parts = [
    ...taught,
    // 3-A6-01: nobody came, so it pays half; the staff app's words.
    ...(taught.length === 0
      ? countOf(row, "nobody_attended", "clase a mitad", "clases a mitad")
      : countOf(row, "nobody_attended", "a mitad", "a mitad")),
    ...countOf(
      row,
      "minimum_not_met",
      "cancelada por mínimo",
      "canceladas por mínimo",
    ),
    ...countOf(row, "commission", "comisión", "comisiones"),
  ];
  return parts.length === 0 ? "Sin clases" : joined(parts);
}

function coordinatorSummary(row: StaffPayRowDto): string {
  const base = linesOf(row, "base");
  return joined([
    ...(base.length === 0
      ? []
      : [
          `Base ${formatBolivianos(base.reduce((sum, line) => sum + line.amountCentavos, 0))}`,
        ]),
    ...countOf(row, "new_client", "clienta nueva", "clientas nuevas"),
    ...(linesOf(row, "bonus").length === 0 ? [] : ["bono"]),
  ]);
}

/**
 * RW-sueldos-personal «Lo que se le debe»: what the amount pays, by Role.
 * The pay panel also counts the evaluations the Client missed.
 */
export function owedSummary(
  row: StaffPayRowDto,
  { missed = false }: { missed?: boolean } = {},
): string {
  switch (row.role) {
    case "trainer":
      return trainerSummary(row);
    case "nutritionist":
      return evaluationSummary(row, missed);
    case "assistant":
      return "Sueldo mensual";
    case "coordinator":
      return coordinatorSummary(row);
  }
}

// AFT-027 (follow-up 339a): a Nutritionist's statement pays one Evaluation.
const isEvaluation = (row: StaffPayRowDto) =>
  (row.statement.evaluationId ?? null) !== null;

/** The help under Monto (RW-sueldos-personal-nutricionista). */
export const calculatedHelp = (row: StaffPayRowDto): string =>
  isEvaluation(row)
    ? `Calculado: ${lowerFirst(owedSummary(row))}. Se paga con «Asistió», «Faltó» o sin marcar. Puedes cambiarlo.`
    : `Calculado: ${lowerFirst(owedSummary(row))}. Puedes cambiarlo.`;

// The Bs 0 lines that hold a closed period (AFT-027): classes without their
// Attendance, and those whose Attendance the Administrator still reviews.
const heldBy = (row: StaffPayRowDto) => ({
  missing: linesOf(row, "attendance_pending").length,
  inReview: linesOf(row, "attendance_in_review").length,
});

const isHeld = (row: StaffPayRowDto) => {
  const held = heldBy(row);
  return row.standing === "later" && held.missing + held.inReview > 0;
};

export function standingText(row: StaffPayRowDto): string {
  if (row.standing === "paid" && row.paidOn !== null) {
    return `Pagado el ${formatListDate(row.paidOn)}`;
  }
  if (row.standing === "later") {
    const { missing, inReview } = heldBy(row);
    // RW-sueldos-por-periodo: the blocked quincena's tag.
    if (missing > 0) {
      return missing === 1
        ? "Falta 1 asistencia"
        : `Faltan ${missing} asistencias`;
    }
    if (inReview > 0) return "Asistencia en revisión";
    return `Se paga desde el ${shortDay(row.statement.approvableOn)}`;
  }
  return "Por pagar";
}

const qrTexts: Record<StaffPayRowDto["payoutQr"], string> = {
  available: "Listo",
  flagged: "Tiene un problema",
  none: "Sin subir",
};

export const payoutQrText = (qr: StaffPayRowDto["payoutQr"]): string =>
  qrTexts[qr];

export const peopleCount = (count: number): string =>
  count === 0 ? "Nadie" : counted(count, "persona", "personas");

/** How many people the rows pay: a card counts people, not payments. */
export const peopleIn = (rows: StaffPayRowDto[]): number =>
  new Set(rows.map((row) => row.statement.staffMemberId)).size;

/** «Ya pagado»: «3 personas» (owner, 2026-12-24). */
export const paidNote = (rows: StaffPayRowDto[]): string =>
  peopleCount(peopleIn(rows));

/**
 * Follow-up 339b: «Se paga más adelante» names who waits for an Attendance
 * and counts the periods still running; any other wait is named as before.
 */
export function laterNote(
  rows: StaffPayRowDto[],
  today: string = boliviaToday(),
): string {
  const held = rows.filter(isHeld);
  const running = rows.filter(
    (row) => !isHeld(row) && row.statement.periodEnd > today,
  );
  const rest = rows.filter(
    (row) => !held.includes(row) && !running.includes(row),
  );
  const parts: string[] = [];
  if (held.length > 0) {
    const names = [
      ...new Set(held.map((row) => firstName(row.statement.staffMemberName))),
    ];
    const count = held.reduce((sum, row) => {
      const { missing, inReview } = heldBy(row);
      return sum + missing + inReview;
    }, 0);
    parts.push(
      names.length === 1
        ? `${names[0] ?? ""} espera ${counted(count, "asistencia", "asistencias")}`
        : `${joined(names)} esperan asistencias`,
    );
  }
  if (running.length > 0) {
    parts.push(
      counted(running.length, "período en curso", "períodos en curso"),
    );
  }
  if (rest.length > 0) parts.push(waitingNote(rest));
  return parts.length === 0 ? "Nadie" : parts.join(" · ");
}

// The Coordinator's bonus waits for the renewals (BKO-007).
function waitingNote(rows: StaffPayRowDto[]): string {
  const [only] = rows;
  if (only === undefined) return "Nadie";
  const names = rows.map((row) => firstName(row.statement.staffMemberName));
  if (rows.length > 1) {
    return `${names.slice(0, -1).join(", ")} y ${names.at(-1) ?? ""}`;
  }
  const why =
    only.role === "coordinator"
      ? "su bono espera las renovaciones"
      : `se paga desde el ${shortDay(only.statement.approvableOn)}`;
  return `${names[0] ?? ""} · ${why}`;
}

/** Her Role in her gender (FIX-081), from the staff list once it loads. */
export const roleOf = (
  row: StaffPayRowDto,
  staff: StaffMemberDto[] | undefined,
): string =>
  staffRoleLabel(
    row.role,
    staff?.find((member) => member.id === row.statement.staffMemberId)?.gender,
  );

/** What goes after the dot: a month is «diciembre», as the page names it. */
export const periodLabelOf = ({
  statement,
}: Pick<StaffPayRowDto, "statement">): string => {
  const { periodLabel, periodStart, periodEnd } = statement;
  if (periodLabel === undefined) return formatPayPeriod(periodStart, periodEnd);
  return isWholeMonthPeriod(periodStart, periodEnd)
    ? lowerFirst(periodLabel)
    : periodLabel;
};

/**
 * RW-sueldos-por-periodo: her Role and the period the row pays,
 * «Instructora · Semana 7–13 dic»; an Evaluation is named in what she is
 * owed instead.
 */
export const roleLine = (
  row: StaffPayRowDto,
  staff: StaffMemberDto[] | undefined,
): string =>
  isEvaluation(row) || row.statement.periodLabel === undefined
    ? roleOf(row, staff)
    : `${roleOf(row, staff)} · ${periodLabelOf(row)}`;

/** The pay panel's line under her name. */
export const panelLine = (
  row: StaffPayRowDto,
  staff: StaffMemberDto[] | undefined,
): string =>
  isEvaluation(row)
    ? `${roleOf(row, staff)} · evaluación del ${formatListDate(row.statement.periodStart)}`
    : `${roleOf(row, staff)} · ${periodLabelOf(row)}`;

// «Evaluación · Mariana Peña» names the Client; an older answer only has
// the line, «mié 16 dic · Mariana Peña · sin marcar».
const evaluatedClient = (row: StaffPayRowDto): string =>
  row.statement.periodLabel?.replace(/^Evaluación · /, "") ??
  row.statement.lines[0]?.detail.split(" · ")[1] ??
  "";

/** What a row of Sueldos says she is owed for (RW-sueldos-por-periodo). */
export function rowSummary(row: StaffPayRowDto): string {
  if (isEvaluation(row)) {
    return `Evaluación de ${evaluatedClient(row)}, ${formatListDate(row.statement.periodStart)}`;
  }
  if (
    row.role === "coordinator" &&
    row.standing === "later" &&
    linesOf(row, "bonus").length === 0
  ) {
    return `${owedSummary(row)}; el bono se calcula el ${shortDay(row.statement.approvableOn)}`;
  }
  return owedSummary(row);
}

/** One evaluation line: the Client and her mark, then the day. */
export function evaluationLine(detail: string): { who: string; day: string } {
  const [day = "", ...rest] = detail.split(" · ");
  return { who: rest.join(" · ").replace(/no vino$/, "faltó"), day };
}
