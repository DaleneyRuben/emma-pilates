import type { PayStatementLineDto } from "@pilates/api-contracts";

export type DatedPayLine = {
  time: string;
  classType: string;
  branch: string;
  /** What else the line says, such as «6 clientas, 2 extra». */
  extra: string | null;
  /** E-M12a: a class that waits for her attendance or a review. */
  tag: PayLineTag | null;
  /** A class waiting or in review shows its tag instead of an amount. */
  amountShown: boolean;
  amountCentavos: number;
};

export type PayLineTag = "pending" | "review";

export type PayDay = {
  /** «lunes 2 nov», drawn in capitals as a section title. */
  title: string;
  lines: DatedPayLine[];
  centavos: number;
};

export type UndatedPayLine = {
  title: string;
  note: string | null;
  /** How many identical lines this row stands for (verification E2). */
  count: number;
  unitCentavos: number;
  amountCentavos: number;
};

const weekdays: Record<string, string> = {
  dom: "domingo",
  lun: "lunes",
  mar: "martes",
  mié: "miércoles",
  jue: "jueves",
  vie: "viernes",
  sáb: "sábado",
};

// The backend's snapshot of a class line (pay-line-detail.ts):
// «lun 2 nov · 08:00 · Achumani · Reformer», then « · 4 clientas» when taught.
const classDetail =
  /^(dom|lun|mar|mié|jue|vie|sáb) (\d{1,2} [a-z]{3}) · (\d{2}:\d{2}) · ([^·]+) · ([^·]+?)(?: · (.+))?$/;

/**
 * E-M12a: what a new kind's last part becomes on its row. «Falta tomar
 * asistencia» and «En revisión» turn into tags; «50 % de Bs 65» reads
 * «nadie asistió · 50 %».
 */
function lineMarks(
  kind: string,
  said: string | null,
): { extra: string | null; tag: PayLineTag | null } {
  if (kind === "attendance_pending") return { extra: null, tag: "pending" };
  if (kind === "attendance_in_review") return { extra: null, tag: "review" };
  if (kind === "nobody_attended") {
    const share = said?.split(" de ")[0] ?? null;
    return { extra: share === null ? "nadie asistió" : `nadie asistió · ${share}`, tag: null };
  }
  return { extra: said, tag: null };
}

/**
 * E2 C: a group's lines by day, in the statement's order, with each day's
 * count and sum. A line whose text names no class (a commission, or a
 * statement drafted before lines carried the class) stays undated; identical
 * undated lines join into one row with their count and sum (verification E2:
 * an old statement listed 54 rows of «Mínimo no alcanzado · Bs 25»).
 */
export function linesByDay(lines: PayStatementLineDto[]): {
  days: PayDay[];
  undated: UndatedPayLine[];
} {
  const days: PayDay[] = [];
  const undated: UndatedPayLine[] = [];
  for (const line of lines) {
    const match = classDetail.exec(line.detail);
    if (match === null) {
      const [said = line.detail, ...rest] = line.detail.split(" · ");
      // E-M07a: an old month's «Mínimo no alcanzado» reads «Pocas reservas».
      const title =
        line.kind === "minimum_not_met" && said === "Mínimo no alcanzado" ? "Pocas reservas" : said;
      const note = rest.length === 0 ? null : rest.join(" · ");
      // Only class lines join: two commissions read alike for two Clients
      // with the same name and Plan.
      const same =
        line.kind === "commission"
          ? undefined
          : undated.find(
              (row) =>
                row.title === title &&
                row.note === note &&
                row.unitCentavos === line.amountCentavos,
            );
      if (same === undefined) {
        undated.push({
          title,
          note,
          count: 1,
          unitCentavos: line.amountCentavos,
          amountCentavos: line.amountCentavos,
        });
      } else {
        same.count += 1;
        same.amountCentavos += line.amountCentavos;
      }
      continue;
    }
    const [, weekday = "", date = "", time = "", branch = "", classType = "", said] = match;
    const { extra, tag } = lineMarks(line.kind, said ?? null);
    const title = `${weekdays[weekday] ?? weekday} ${date}`;
    let day = days.find((candidate) => candidate.title === title);
    if (day === undefined) {
      day = { title, lines: [], centavos: 0 };
      days.push(day);
    }
    day.lines.push({
      time,
      classType: classType.trim(),
      branch: branch.trim(),
      extra,
      tag,
      amountShown: tag === null,
      amountCentavos: line.amountCentavos,
    });
    day.centavos += line.amountCentavos;
  }
  return { days, undated };
}
