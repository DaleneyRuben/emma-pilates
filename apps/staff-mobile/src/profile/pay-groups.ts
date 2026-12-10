import { formatMoney } from "@pilates/api-contracts";
import type { PayStatementLineDto } from "@pilates/api-contracts";
import { colors, rosa } from "@pilates/mobile-core";

type LineKind = PayStatementLineDto["kind"];

/** A concept's key, or «other» for a kind a newer API adds. */
export type PayGroupKey = LineKind | "other";

export type PayGroup = {
  key: PayGroupKey;
  label: string;
  /** The ground of its share of the proportions bar and of the dot on its row. */
  fill: string;
  lines: PayStatementLineDto[];
  centavos: number;
  /** The row's quiet line: «54 × Bs 25», «2 clientas nuevas». */
  note: string | null;
  /** E-M12: a class in review shows no amount yet. */
  amountShown: boolean;
};

// S29: the statement sums by concept in this order; E-M06b and E-M12 fill
// each in its tone. E2 B names the Trainer's commission by what it pays for.
const concepts: { kind: LineKind; label: string; fill: string }[] = [
  { kind: "class", label: "Clases dictadas", fill: colors.medio },
  // Decision 1.4 (E-M12): what waits for her attendance or a review.
  { kind: "attendance_pending", label: "Falta tomar asistencia", fill: colors.destructivo },
  { kind: "attendance_in_review", label: "En revisión", fill: rosa[400] },
  { kind: "nobody_attended", label: "Nadie asistió", fill: rosa[200] },
  { kind: "minimum_not_met", label: "Clases canceladas por pocas reservas", fill: rosa[300] },
  { kind: "commission", label: "Comisiones de primer plan", fill: colors.primary },
  { kind: "base", label: "Base", fill: rosa[200] },
  { kind: "new_client", label: "Clientas nuevas", fill: colors.primary },
  { kind: "bonus", label: "Bono", fill: rosa[400] },
  // Owner, 2026-11-28: the Nutritionist is paid per Evaluation she held.
  { kind: "evaluation", label: "Evaluaciones", fill: colors.medio },
];

const known = new Set<string>(concepts.map((concept) => concept.kind));

/** The kinds that stand for one class each, shown together by day (E-M12a). */
export const classKinds = new Set<PayGroupKey>([
  "class",
  "attendance_pending",
  "attendance_in_review",
  "nobody_attended",
]);
/** The kinds the batch added; a statement with one lists its classes together. */
export const attendanceKinds = new Set<PayGroupKey>([
  "attendance_pending",
  "attendance_in_review",
  "nobody_attended",
]);

// The kinds paid per unit: what one is called, to count them.
const unitNouns = new Map<PayGroupKey, [string, string]>([
  ["class", ["clase", "clases"]],
  ["minimum_not_met", ["clase", "clases"]],
  ["evaluation", ["evaluación", "evaluaciones"]],
]);
const counted = new Set<PayGroupKey>(["attendance_pending", "attendance_in_review"]);
const clientKinds = new Set<PayGroupKey>(["commission", "new_client"]);

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;
const classCount = (count: number) => plural(count, "clase", "clases");

/** The one amount every line pays, when they all pay the same. */
function uniformAmount(lines: PayStatementLineDto[]): number | null {
  const [first] = lines;
  if (first === undefined) return null;
  return lines.every((line) => line.amountCentavos === first.amountCentavos)
    ? first.amountCentavos
    : null;
}

/** «1 clase × 50 % de Bs 65» when every line pays the same share. */
function shareNote(lines: PayStatementLineDto[]): string {
  const shares = new Set(lines.map((line) => line.detail.split(" · ").at(-1) ?? ""));
  const [share] = shares;
  return shares.size === 1 && share !== undefined && share.includes("%")
    ? `${classCount(lines.length)} × ${share}`
    : classCount(lines.length);
}

function noteOf(key: PayGroupKey, label: string, lines: PayStatementLineDto[]): string | null {
  const count = lines.length;
  if (clientKinds.has(key)) return plural(count, "clienta nueva", "clientas nuevas");
  if (counted.has(key)) return classCount(count);
  if (key === "nobody_attended") return shareNote(lines);
  const each = uniformAmount(lines);
  const nouns = unitNouns.get(key);
  if (nouns !== undefined) {
    return each === null ? plural(count, ...nouns) : `${count} × ${formatMoney(each)}`;
  }
  const [only] = lines;
  if (count === 1 && only !== undefined) return only.detail === label ? null : only.detail;
  return each === null ? null : `${count} × ${formatMoney(each)}`;
}

/**
 * Principle §5 and the owner's resolved list: a class cancelled for too few
 * bookings that pays Bs 0 is gone from her pay; an old month's Bs 25 stays.
 */
export const staffLines = (lines: PayStatementLineDto[]) =>
  lines.filter((line) => !(line.kind === "minimum_not_met" && line.amountCentavos === 0));

/** E2 B: the statement's lines by concept, only the concepts it has. */
export function payGroups(lines: PayStatementLineDto[]): PayGroup[] {
  const shown = staffLines(lines);
  const groups = [
    ...concepts.map(({ kind, label, fill }) => ({
      key: kind as PayGroupKey,
      label,
      fill,
      lines: shown.filter((line) => line.kind === kind),
    })),
    // A kind a newer API adds still counts, so the rows add up to the total.
    {
      key: "other" as const,
      label: "Otros",
      fill: rosa[300],
      lines: shown.filter((line) => !known.has(line.kind)),
    },
  ];
  return groups.flatMap(({ key, label, fill, lines: matching }) => {
    if (matching.length === 0) return [];
    const centavos = matching.reduce((total, line) => total + line.amountCentavos, 0);
    return [
      {
        key,
        label,
        fill,
        lines: matching,
        centavos,
        note: noteOf(key, label, matching),
        amountShown: key !== "attendance_in_review",
      },
    ];
  });
}

/** E-M07b: a group's own screen calls the commissions «Comisiones». */
export function groupTitle(group: PayGroup): string {
  return group.key === "commission" ? "Comisiones" : group.label;
}

/**
 * E2 C: the sentence under a group's title, «54 clases × Bs 25 = Bs 1.350.»;
 * «De primer plan · Bs 76,50 en total.» (E-M07b); «2 clases · Bs 0» (E-M07a).
 */
export function groupSummary(group: PayGroup): string {
  const total = formatMoney(group.centavos);
  if (group.key === "commission") return `De primer plan · ${total} en total.`;
  const count = group.lines.length;
  const nouns = unitNouns.get(group.key);
  if (nouns === undefined) return `${total} en total.`;
  const classes = plural(count, ...nouns);
  if (group.key === "minimum_not_met") return `${classes} · ${total}`;
  const each = uniformAmount(group.lines);
  return each === null
    ? `${classes} · ${total} en total.`
    : `${classes} × ${formatMoney(each)} = ${total}.`;
}
