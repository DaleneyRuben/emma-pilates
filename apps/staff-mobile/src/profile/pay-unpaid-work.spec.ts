import type { PayStatementDto } from "@pilates/api-contracts";

import { payLine } from "../test-support/usability-fixtures";
import { latestUnpaidWork, unpaidWork } from "./pay-unpaid-work";

const november = (
  extra: Partial<PayStatementDto> = {},
  lines: PayStatementDto["lines"] = [],
): PayStatementDto => ({
  id: "statement-november",
  staffMemberId: "staff-1",
  staffMemberName: "Daniela Ortiz",
  month: "2026-11-01",
  periodStart: "2026-11-01",
  periodEnd: "2026-12-01",
  approvableOn: "2026-12-01",
  state: "draft",
  totalCentavos: 0,
  salaryPaymentId: null,
  lines,
  ...extra,
});

// Owner, round 4 (E-M01, E-M01f, E-M12): what is not paid yet is one line,
// only while something waits, that opens her agenda.
describe("unpaidWork", () => {
  it("counts the Trainer's classes without attendance", () => {
    expect(unpaidWork(november({ classesWithoutAttendance: 3 }), "trainer")).toBe(
      "3 clases sin asistencia · no se pagan todavía",
    );
    expect(unpaidWork(november({ classesWithoutAttendance: 1 }), "trainer")).toBe(
      "1 clase sin asistencia · no se pagan todavía",
    );
  });

  it("counts the Nutritionist's unmarked Evaluations", () => {
    expect(unpaidWork(november({ unmarkedEvaluations: 2 }), "nutritionist")).toBe(
      "2 evaluaciones sin marcar · no se pagan todavía",
    );
    expect(unpaidWork(november({ unmarkedEvaluations: 1 }), "nutritionist")).toBe(
      "1 evaluación sin marcar · no se pagan todavía",
    );
  });

  it("says nothing when nothing waits", () => {
    expect(unpaidWork(november({ classesWithoutAttendance: 0 }), "trainer")).toBeNull();
    expect(unpaidWork(november({ unmarkedEvaluations: 0 }), "nutritionist")).toBeNull();
    expect(unpaidWork(november(), "trainer")).toBeNull();
  });

  it("says nothing on an approved statement or for another Role", () => {
    expect(
      unpaidWork(november({ state: "approved", classesWithoutAttendance: 2 }), "trainer"),
    ).toBeNull();
    expect(unpaidWork(november({ classesWithoutAttendance: 2 }), "coordinator")).toBeNull();
  });

  // An API from before the count still sends the Bs 0 lines: count them.
  it("counts the waiting lines when the API sends no count", () => {
    const lines = [
      payLine("attendance_pending"),
      payLine("attendance_pending"),
      payLine("attendance_in_review"),
    ];
    expect(unpaidWork(november({}, lines), "trainer")).toBe(
      "3 clases sin asistencia · no se pagan todavía",
    );
    expect(unpaidWork(november({}, [payLine("attendance_pending")]), "nutritionist")).toBe(
      "1 evaluación sin marcar · no se pagan todavía",
    );
  });
});

describe("latestUnpaidWork", () => {
  it("is the newest statement's line that has one", () => {
    const october = november({ id: "statement-october", classesWithoutAttendance: 1 });
    expect(latestUnpaidWork([november({ classesWithoutAttendance: 0 }), october], "trainer")).toBe(
      "1 clase sin asistencia · no se pagan todavía",
    );
    expect(latestUnpaidWork([], "trainer")).toBeNull();
  });
});
