import type { PayStatementDto } from "@pilates/api-contracts";

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

const waitingKinds = new Set<string>(["attendance_pending", "attendance_in_review"]);

/** How many of her classes or Evaluations wait, from the API's count or, before it, its lines. */
function waitingCount(statement: PayStatementDto, role: "trainer" | "nutritionist"): number {
  const said =
    role === "trainer" ? statement.classesWithoutAttendance : statement.unmarkedEvaluations;
  return said ?? statement.lines.filter((line) => waitingKinds.has(line.kind)).length;
}

/**
 * Owner, round 4 (E-M01, E-M01f, E-M12): Mis pagos lists only what is paid;
 * what waits is one line, only while something waits, that opens her agenda.
 * «3 clases sin asistencia · no se pagan todavía» for the Trainer, «2
 * evaluaciones sin marcar · no se pagan todavía» for the Nutritionist; one
 * reads «1 clase sin asistencia · no se paga todavía» (tester OBS5).
 */
export function unpaidWork(statement: PayStatementDto, role: string | undefined): string | null {
  if (statement.state === "approved") return null;
  if (role !== "trainer" && role !== "nutritionist") return null;
  const count = waitingCount(statement, role);
  if (count < 1) return null;
  const what =
    role === "trainer"
      ? `${plural(count, "clase", "clases")} sin asistencia`
      : `${plural(count, "evaluación", "evaluaciones")} sin marcar`;
  return `${what} · ${count === 1 ? "no se paga" : "no se pagan"} todavía`;
}

/** Mis pagos shows the line of its newest statement that has one. */
export function latestUnpaidWork(
  statements: PayStatementDto[],
  role: string | undefined,
): string | null {
  for (const statement of statements) {
    const line = unpaidWork(statement, role);
    if (line !== null) return line;
  }
  return null;
}
