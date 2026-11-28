import {
  formatListDate,
  staffRoleLabel,
  type StaffMemberDto,
  type StaffPayRowDto,
} from "@pilates/api-contracts";
import { formatBolivianos } from "../../../lib/money";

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
// 2026-11-28); its detail ends «· no vino».
const missedOf = (row: StaffPayRowDto) =>
  linesOf(row, "evaluation").filter((line) =>
    line.detail.trim().endsWith("no vino"),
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
  return `${base} (${noShows} ${noShows === 1 ? "no vino" : "no vinieron"})`;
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
  const parts = [
    ...countOf(row, "class", "clase", "clases"),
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

/** The help under Monto (RW-sueldos-personal-nutricionista). */
export const calculatedHelp = (row: StaffPayRowDto): string =>
  `Calculado: ${lowerFirst(owedSummary(row))}. Puedes cambiarlo.`;

export function standingText(row: StaffPayRowDto): string {
  if (row.standing === "paid" && row.paidOn !== null) {
    return `Pagado el ${formatListDate(row.paidOn)}`;
  }
  if (row.standing === "later") {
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

/**
 * The «Se paga más adelante» card names who waits and why: the
 * Coordinator's bonus waits for the renewals (BKO-007).
 */
export function laterNote(rows: StaffPayRowDto[]): string {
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
