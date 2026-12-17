import {
  formatListDate,
  formatMoney,
  staffRoleLabel,
  type PayStatementLineDto,
  type StaffPayRowDto,
} from "@pilates/api-contracts";
import type { GlyphName } from "@pilates/mobile-core";

const months = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

const ofKind = (row: StaffPayRowDto, ...kinds: PayStatementLineDto["kind"][]) =>
  shownSalaryLines(row).filter((line) => kinds.includes(line.kind));

// Every line that is one of the Trainer's classes, whatever it pays.
const classKinds: PayStatementLineDto["kind"][] = [
  "class",
  "nobody_attended",
  "minimum_not_met",
  "attendance_pending",
  "attendance_in_review",
];

// The Evaluation the Client missed without notice still pays (owner, 2026-11-28).
const missedSuffix = "· no vino";
const missed = (line: PayStatementLineDto) => line.detail.endsWith(missedSuffix);

// ST-MYPAY (owner resolved list): a class cancelled for few bookings at Bs 0
// is shown nowhere; old months' Bs 25 cancellations still are.
const hidden = (line: PayStatementLineDto) =>
  line.kind === "minimum_not_met" && line.amountCentavos === 0;

/** The statement's lines without the ones shown nowhere, in its order (E-D35). */
export const shownSalaryLines = (row: StaffPayRowDto): PayStatementLineDto[] =>
  row.statement.lines.filter((line) => !hidden(line));

/** E-D35 (S12): «jue 8 oct · Sofía Guzmán · faltó», the glossary's word. */
export const salaryLineDetail = (line: PayStatementLineDto): string =>
  missed(line) ? `${line.detail.slice(0, -missedSuffix.length)}· faltó` : line.detail;

/** «noviembre», the month the statement pays. */
export const payMonthName = (row: StaffPayRowDto): string =>
  months[Number(row.statement.month.slice(5, 7)) - 1] ?? "";

/** «Nutricionista», in the feminine the list has no gender for. */
export const salaryRoleLabel = (row: StaffPayRowDto): string => staffRoleLabel(row.role);

/** «Bs 450,00»: the amount field always shows its centavos (E-D32). */
export function moneyWithCents(centavos: number): string {
  const money = formatMoney(centavos);
  return money.includes(",") ? money : `${money},00`;
}

/** «a, b y c». */
const joined = (parts: string[]) =>
  parts.length < 2 ? (parts[0] ?? "") : `${parts.slice(0, -1).join(", ")} y ${parts.at(-1)}`;

/** E-D32's line under «Vas a pagar»: why she is owed this, by role. */
export function salaryReason(row: StaffPayRowDto): string {
  if (row.role === "nutritionist") {
    const lines = ofKind(row, "evaluation");
    const [first] = lines;
    const each =
      first !== undefined && lines.every((line) => line.amountCentavos === first.amountCentavos)
        ? ` × ${formatMoney(first.amountCentavos)}`
        : "";
    return `${plural(lines.length, "evaluación", "evaluaciones")}${each}`;
  }
  if (row.role === "assistant") return `Sueldo mensual de ${payMonthName(row)}`;
  if (row.role === "coordinator") {
    const base = ofKind(row, "base").reduce((sum, line) => sum + line.amountCentavos, 0);
    const newClients = ofKind(row, "new_client").length;
    return joined([
      `Base ${formatMoney(base)}`,
      ...(newClients > 0 ? [plural(newClients, "clienta nueva", "clientas nuevas")] : []),
      ...(ofKind(row, "bonus").length > 0 ? ["bono"] : []),
    ]);
  }
  const classes = ofKind(row, ...classKinds).length;
  const commissions = ofKind(row, "commission").length;
  return joined([
    plural(classes, "clase", "clases"),
    ...(commissions > 0 ? [plural(commissions, "comisión", "comisiones")] : []),
  ]);
}

/**
 * E-D32's «Evaluaciones · 13 hechas · 1 faltó», which opens her lines. The
 * Trainer counts her classes and the Coordinator her new Clients; the
 * Assistant's one «Sueldo mensual» line has nothing more to open.
 */
export function salaryLinesRow(row: StaffPayRowDto): { label: string; value: string } | null {
  if (row.role === "nutritionist") {
    const lines = ofKind(row, "evaluation");
    const noShows = lines.filter(missed).length;
    const held = `${lines.length - noShows} ${lines.length - noShows === 1 ? "hecha" : "hechas"}`;
    return {
      label: "Evaluaciones",
      value: noShows === 0 ? held : `${held} · ${noShows} ${noShows === 1 ? "faltó" : "faltaron"}`,
    };
  }
  if (row.role === "trainer") {
    // E-D32b (S12): «10 dictadas · 1 a mitad · 2 canceladas»; classes still
    // waiting for attendance are named so, as on Mis pagos.
    const count = (kind: PayStatementLineDto["kind"]) => ofKind(row, kind).length;
    const parts: [number, string, string][] = [
      [count("nobody_attended"), "a mitad", "a mitad"],
      [count("minimum_not_met"), "cancelada", "canceladas"],
      [count("attendance_pending"), "sin asistencia", "sin asistencia"],
      [count("attendance_in_review"), "en revisión", "en revisión"],
    ];
    return {
      label: "Clases",
      value: [
        plural(count("class"), "dictada", "dictadas"),
        ...parts.filter(([n]) => n > 0).map(([n, one, many]) => plural(n, one, many)),
      ].join(" · "),
    };
  }
  if (row.role === "coordinator") {
    return { label: "Clientas nuevas", value: String(ofKind(row, "new_client").length) };
  }
  return null;
}

/** «25 nov». */
const dayMonth = (day: string) => formatListDate(day).split(" ").slice(1).join(" ");

export type SalarySubtitle = { text: string; icon?: GlyphName; strong?: boolean };

/** E-D31, for an older API with no period label: the role, «QR con problema», «Desde el 8 dic» or «Pagado el 25 nov». */
function roleSubtitle(row: StaffPayRowDto, today: string): SalarySubtitle {
  if (row.standing === "paid") {
    const day = row.paidOn ?? today;
    return { text: day === today ? "Pagado hoy" : `Pagado el ${dayMonth(day)}`, icon: "check" };
  }
  if (row.standing === "later") {
    return { text: `Desde el ${dayMonth(row.statement.approvableOn)}`, icon: "clock" };
  }
  if (row.payoutQr === "flagged") return { text: "QR con problema", icon: "alert", strong: true };
  return { text: salaryRoleLabel(row) };
}

/**
 * AFT-027 (E-D31p): «Semana 7–13 dic», then why it waits («· desde el
 * 18 dic», «· falta 1 asistencia») or when it was paid («· pagado el
 * 16 dic»). A paid Evaluation reads «Evaluación de Sofía».
 */
export function salarySubtitle(row: StaffPayRowDto, today: string): SalarySubtitle {
  const label = row.statement.periodLabel;
  if (label === undefined) return roleSubtitle(row, today);
  if (row.standing === "paid") {
    const day = row.paidOn ?? today;
    const paid = label.replace(/^Evaluación · /, "Evaluación de ");
    return {
      text: `${paid} · ${day === today ? "pagado hoy" : `pagado el ${dayMonth(day)}`}`,
      icon: "check",
    };
  }
  if (row.standing === "later") {
    const missing =
      ofKind(row, "attendance_pending").length + ofKind(row, "attendance_in_review").length;
    if (missing > 0) {
      return {
        text: `${label} · ${missing === 1 ? "falta 1 asistencia" : `faltan ${missing} asistencias`}`,
        icon: "clock",
      };
    }
    return { text: `${label} · desde el ${dayMonth(row.statement.approvableOn)}`, icon: "clock" };
  }
  if (row.payoutQr === "flagged") {
    return { text: `${label} · QR con problema`, icon: "alert", strong: true };
  }
  return { text: label };
}

/** What the row shows at its end: what was paid, or what is owed. */
export const salaryAmount = (row: StaffPayRowDto): number =>
  row.standing === "paid"
    ? (row.paidAmountCentavos ?? row.statement.totalCentavos)
    : row.statement.totalCentavos;

/** The civil day before `day`. */
export function previousDay(day: string): string {
  const date = new Date(`${day}T12:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

/** E-D32: «Hoy, sáb 28 nov», «Ayer, vie 27 nov» or «Mié 25 nov». */
export function paidOnLabel(day: string, today: string): string {
  const listed = formatListDate(day);
  if (day === today) return `Hoy, ${listed}`;
  if (day === previousDay(today)) return `Ayer, ${listed}`;
  return `${listed.charAt(0).toUpperCase()}${listed.slice(1)}`;
}

/** The first name, for «Le avisamos a Sofía». */
export const firstName = (name: string): string => name.split(" ")[0] ?? name;
