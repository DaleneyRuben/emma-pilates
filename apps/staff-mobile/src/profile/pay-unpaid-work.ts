import type { PayStatementDto } from "@pilates/api-contracts";

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/** One line of what is not paid yet: waiting for its attendance, or in review. */
export type UnpaidLine = { kind: "waiting" | "review"; text: string };

const linesOf = (statement: PayStatementDto, kind: string) =>
  statement.lines.filter((line) => line.kind === kind).length;

/** How many of her classes or Evaluations wait, from the API's count or, before it, its lines. */
function waitingCount(statement: PayStatementDto, role: "trainer" | "nutritionist"): number {
  const said =
    role === "trainer" ? statement.classesWithoutAttendance : statement.unmarkedEvaluations;
  return said ?? linesOf(statement, "attendance_pending");
}

const notPaidYet = (count: number) => (count === 1 ? "no se paga" : "no se pagan");

/**
 * Owner, round 4 (E-M01, E-M01f, E-M12): Mis pagos lists only what is paid;
 * what waits is one line, only while something waits, that opens her agenda.
 * «3 clases sin asistencia · no se pagan todavía» for the Trainer, «2
 * evaluaciones sin marcar · no se pagan todavía» for the Nutritionist; one
 * reads «1 clase sin asistencia · no se paga todavía» (tester OBS5). Retest
 * OBS22: a Trainer's classes in review (Bs 0 until the Administrator answers)
 * are a second line after it, «1 clase en revisión · no se paga todavía».
 */
export function unpaidWork(statement: PayStatementDto, role: string | undefined): UnpaidLine[] {
  if (statement.state === "approved") return [];
  if (role !== "trainer" && role !== "nutritionist") return [];
  const lines: UnpaidLine[] = [];
  const count = waitingCount(statement, role);
  if (count >= 1) {
    const what =
      role === "trainer"
        ? `${plural(count, "clase", "clases")} sin asistencia`
        : `${plural(count, "evaluación", "evaluaciones")} sin marcar`;
    lines.push({ kind: "waiting", text: `${what} · ${notPaidYet(count)} todavía` });
  }
  const inReview =
    role === "trainer"
      ? (statement.classesInReview ?? linesOf(statement, "attendance_in_review"))
      : 0;
  if (inReview >= 1) {
    const what = `${plural(inReview, "clase", "clases")} en revisión`;
    lines.push({ kind: "review", text: `${what} · ${notPaidYet(inReview)} todavía` });
  }
  return lines;
}

/** Mis pagos shows the lines of its newest statement that has some. */
export function latestUnpaidWork(
  statements: PayStatementDto[],
  role: string | undefined,
): UnpaidLine[] {
  for (const statement of statements) {
    const lines = unpaidWork(statement, role);
    if (lines.length > 0) return lines;
  }
  return [];
}
