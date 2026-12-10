import type { PayStatementDto } from "@pilates/api-contracts";

import { payLine } from "../test-support/usability-fixtures";
import {
  attendanceDeadline,
  attendanceNotice,
  pendingAttendanceNotice,
} from "./pay-attendance-notice";

const november = (lines: PayStatementDto["lines"], state: PayStatementDto["state"] = "draft") =>
  ({
    id: "statement-november",
    staffMemberId: "staff-1",
    staffMemberName: "Daniela Ortiz",
    month: "2026-11-01",
    periodStart: "2026-11-01",
    periodEnd: "2026-12-01",
    state,
    totalCentavos: 0,
    salaryPaymentId: null,
    lines,
  }) as PayStatementDto;

const pending = payLine("attendance_pending");
const review = payLine("attendance_in_review");

// BG-15 (client side): attendance is saved by day 8 of the next month.
describe("attendanceDeadline", () => {
  it("is day 8 of the month after the period's last day", () => {
    expect(attendanceDeadline(november([]))).toBe("8 dic");
    expect(attendanceDeadline({ periodEnd: "2027-01-01" })).toBe("8 ene");
    expect(attendanceDeadline({ periodEnd: "2026-11-18" })).toBe("8 dic");
  });
});

// E-M01, E-M01h, E-M01T, E-M12: the Trainer's notice while classes wait for
// attendance or a review.
describe("attendanceNotice", () => {
  it("counts the classes waiting and gives the deadline", () => {
    expect(attendanceNotice(november([pending, pending, review]))).toEqual({
      title: "Falta tomar asistencia de 2 clases · 1 clase en revisión",
      message: "Van en Bs 0 hasta que la guardes. Plazo: 8 dic.",
      reminder: "Guarda la asistencia antes del 8 dic.",
    });
  });

  it("names one class waiting, and a review alone with no deadline", () => {
    expect(attendanceNotice(november([pending]))?.title).toBe("Falta tomar asistencia de 1 clase");
    expect(attendanceNotice(november([review, review]))).toEqual({
      title: "2 clases en revisión",
      message: null,
      reminder: null,
    });
  });

  it("says nothing without such lines or once approved", () => {
    expect(attendanceNotice(november([payLine("class", { amountCentavos: 6_500 })]))).toBeNull();
    expect(attendanceNotice(november([pending], "approved"))).toBeNull();
  });
});

describe("pendingAttendanceNotice", () => {
  it("takes the first statement not yet approved that has one", () => {
    const october = { ...november([pending], "approved"), id: "statement-october" };

    expect(pendingAttendanceNotice([november([review]), october])?.title).toBe(
      "1 clase en revisión",
    );
    expect(pendingAttendanceNotice([october])).toBeNull();
  });
});
