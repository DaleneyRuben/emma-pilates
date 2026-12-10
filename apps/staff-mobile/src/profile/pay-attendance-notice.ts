import type { PayStatementDto } from "@pilates/api-contracts";

const shortMonths = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
] as const;

const classes = (count: number) => `${count} ${count === 1 ? "clase" : "clases"}`;

/**
 * BG-15, computed here until the API says it: a Trainer saves a class's
 * attendance by day 8 of the month after the period's last day, «8 dic».
 */
export function attendanceDeadline(statement: Pick<PayStatementDto, "periodEnd">): string {
  const [year = 0, month = 1, day = 1] = statement.periodEnd.split("-").map(Number);
  // The end is exclusive: the last day is the one before it.
  const last = new Date(Date.UTC(year, month - 1, day - 1));
  return `8 ${shortMonths[(last.getUTCMonth() + 1) % 12]}`;
}

export type AttendanceNotice = {
  /** «Falta tomar asistencia de 2 clases · 1 clase en revisión». */
  title: string;
  /** Under it on Mis pagos: «Van en Bs 0 hasta que la guardes. Plazo: 8 dic.». */
  message: string | null;
  /** On the statement (E-M12): «Guarda la asistencia antes del 8 dic.». */
  reminder: string | null;
};

/**
 * E-M01, E-M12 (decision 1.4): the Trainer's classes that wait for her
 * attendance (Bs 0 until she saves it) or for administration's review, on a
 * statement not yet approved.
 */
export function attendanceNotice(statement: PayStatementDto): AttendanceNotice | null {
  if (statement.state === "approved") return null;
  const count = (kind: string) => statement.lines.filter((line) => line.kind === kind).length;
  const pending = count("attendance_pending");
  const review = count("attendance_in_review");
  if (pending === 0 && review === 0) return null;
  const parts = [
    pending === 0 ? null : `Falta tomar asistencia de ${classes(pending)}`,
    review === 0 ? null : `${classes(review)} en revisión`,
  ].filter((part) => part !== null);
  const deadline = attendanceDeadline(statement);
  return {
    title: parts.join(" · "),
    message: pending === 0 ? null : `Van en Bs 0 hasta que la guardes. Plazo: ${deadline}.`,
    reminder: pending === 0 ? null : `Guarda la asistencia antes del ${deadline}.`,
  };
}

/** Mis pagos shows the notice of its newest statement that has one. */
export function pendingAttendanceNotice(statements: PayStatementDto[]): AttendanceNotice | null {
  for (const statement of statements) {
    const notice = attendanceNotice(statement);
    if (notice !== null) return notice;
  }
  return null;
}
