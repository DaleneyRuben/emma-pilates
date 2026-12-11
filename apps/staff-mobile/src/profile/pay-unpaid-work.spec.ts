import type { PayStatementDto } from "@pilates/api-contracts";

import { payLine } from "../test-support/usability-fixtures";
import { latestUnpaidWork, unpaidWork } from "./pay-unpaid-work";

const waiting = (text: string) => [{ kind: "waiting", text }];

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
// only while something waits, that opens her agenda. Retest OBS22: a Trainer's
// classes in review are a second line, after the first.
describe("unpaidWork", () => {
  it("counts the Trainer's classes without attendance", () => {
    expect(unpaidWork(november({ classesWithoutAttendance: 3 }), "trainer")).toEqual(
      waiting("3 clases sin asistencia · no se pagan todavía"),
    );
    expect(unpaidWork(november({ classesWithoutAttendance: 1 }), "trainer")).toEqual(
      waiting("1 clase sin asistencia · no se paga todavía"),
    );
  });

  it("counts the Trainer's classes in review on a line of their own, after", () => {
    expect(
      unpaidWork(november({ classesWithoutAttendance: 2, classesInReview: 1 }), "trainer"),
    ).toEqual([
      { kind: "waiting", text: "2 clases sin asistencia · no se pagan todavía" },
      { kind: "review", text: "1 clase en revisión · no se paga todavía" },
    ]);
    expect(
      unpaidWork(november({ classesWithoutAttendance: 0, classesInReview: 3 }), "trainer"),
    ).toEqual([{ kind: "review", text: "3 clases en revisión · no se pagan todavía" }]);
  });

  it("counts the Nutritionist's unmarked Evaluations", () => {
    expect(unpaidWork(november({ unmarkedEvaluations: 2 }), "nutritionist")).toEqual(
      waiting("2 evaluaciones sin marcar · no se pagan todavía"),
    );
    expect(unpaidWork(november({ unmarkedEvaluations: 1 }), "nutritionist")).toEqual(
      waiting("1 evaluación sin marcar · no se paga todavía"),
    );
  });

  it("says nothing when nothing waits", () => {
    expect(
      unpaidWork(november({ classesWithoutAttendance: 0, classesInReview: 0 }), "trainer"),
    ).toEqual([]);
    expect(unpaidWork(november({ unmarkedEvaluations: 0 }), "nutritionist")).toEqual([]);
    expect(unpaidWork(november(), "trainer")).toEqual([]);
  });

  it("says nothing on an approved statement or for another Role", () => {
    expect(
      unpaidWork(
        november({ state: "approved", classesWithoutAttendance: 2, classesInReview: 1 }),
        "trainer",
      ),
    ).toEqual([]);
    expect(
      unpaidWork(november({ classesWithoutAttendance: 2, classesInReview: 1 }), "coordinator"),
    ).toEqual([]);
  });

  // An API from before the counts still sends the Bs 0 lines: count them.
  it("counts the waiting and in-review lines when the API sends no counts", () => {
    const lines = [
      payLine("attendance_pending"),
      payLine("attendance_pending"),
      payLine("attendance_in_review"),
    ];
    expect(unpaidWork(november({}, lines), "trainer")).toEqual([
      { kind: "waiting", text: "2 clases sin asistencia · no se pagan todavía" },
      { kind: "review", text: "1 clase en revisión · no se paga todavía" },
    ]);
    expect(unpaidWork(november({}, [payLine("attendance_pending")]), "nutritionist")).toEqual(
      waiting("1 evaluación sin marcar · no se paga todavía"),
    );
  });
});

describe("latestUnpaidWork", () => {
  it("is the newest statement's lines that has some", () => {
    const october = november({ id: "statement-october", classesInReview: 1 });
    expect(
      latestUnpaidWork([november({ classesWithoutAttendance: 0 }), october], "trainer"),
    ).toEqual([{ kind: "review", text: "1 clase en revisión · no se paga todavía" }]);
    expect(latestUnpaidWork([], "trainer")).toEqual([]);
  });
});
