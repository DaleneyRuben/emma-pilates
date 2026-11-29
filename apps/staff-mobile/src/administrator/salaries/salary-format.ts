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
  row.statement.lines.filter((line) => kinds.includes(line.kind));

// The Evaluation the Client missed without notice still pays (owner, 2026-11-28).
const missed = (line: PayStatementLineDto) => line.detail.endsWith("· no vino");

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
  const classes = ofKind(row, "class", "minimum_not_met").length;
  const commissions = ofKind(row, "commission").length;
  return joined([
    plural(classes, "clase", "clases"),
    ...(commissions > 0 ? [plural(commissions, "comisión", "comisiones")] : []),
  ]);
}

/**
 * E-D32's «Evaluaciones · 8 hechas · 1 no vino», which opens her lines. The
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
      value: noShows === 0 ? held : `${held} · ${noShows} no vino`,
    };
  }
  if (row.role === "trainer") {
    const taught = ofKind(row, "class").length;
    const minimum = ofKind(row, "minimum_not_met").length;
    const value = `${taught} ${taught === 1 ? "dictada" : "dictadas"}`;
    return { label: "Clases", value: minimum === 0 ? value : `${value} · ${minimum} por mínimo` };
  }
  if (row.role === "coordinator") {
    return { label: "Clientas nuevas", value: String(ofKind(row, "new_client").length) };
  }
  return null;
}

/** «25 nov». */
const dayMonth = (day: string) => formatListDate(day).split(" ").slice(1).join(" ");

export type SalarySubtitle = { text: string; icon?: GlyphName; strong?: boolean };

/** E-D31: the role, «QR con problema», «Desde el 8 dic» or «Pagado el 25 nov». */
export function salarySubtitle(row: StaffPayRowDto, today: string): SalarySubtitle {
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
