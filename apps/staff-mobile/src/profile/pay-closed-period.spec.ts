import type { PayStatementDto } from "@pilates/api-contracts";

import { paySummary, statementStatus, statusLine, totalStateLine } from "./pay-ledger";

const october: PayStatementDto = {
  id: "statement-october",
  staffMemberId: "staff-carolina",
  staffMemberName: "Carolina Rivas",
  month: "2026-10-01",
  periodStart: "2026-10-01",
  periodEnd: "2026-11-01",
  approvableOn: "2026-11-08",
  state: "draft",
  totalCentavos: 350_000,
  salaryPaymentId: null,
  lines: [{ kind: "base", detail: "Base", amountCentavos: 350_000 }],
};

// Test session (item 12) and decision 1.4 (E-M01a, E-M01b, E-M06b): a period
// that is over but not approved is «Mes cerrado», «En revisión» in the list.
describe("a period that is over but not approved", () => {
  it("says it closed and when administration reviews it", () => {
    const status = statementStatus(october, [], "2026-11-05");

    expect(statusLine(status)).toBe("En revisión");
    expect(totalStateLine(october, status)).toBe(
      "Mes cerrado · administración lo revisa desde el dom 8 nov",
    );
    expect(paySummary([october], [], "2026-11-05")).toMatchObject({
      eyebrow: "Tu pago de octubre",
      note: "Mes cerrado · administración lo revisa desde el dom 8 nov.",
    });
  });

  it("says administration is reviewing it once that day came", () => {
    const status = statementStatus(october, [], "2026-11-28");

    expect(statusLine(status)).toBe("En revisión");
    expect(totalStateLine(october, status)).toBe("Mes cerrado · administración lo está revisando");
    expect(paySummary([october], [], "2026-11-28")?.note).toBe(
      "Mes cerrado · administración lo está revisando.",
    );
  });

  // E-M12b: a Nutritionist's closed month adds her count.
  it("adds the work it counts", () => {
    const evaluation = { kind: "evaluation" as const, detail: "a", amountCentavos: 5_000 };
    const closed = { ...october, lines: Array.from({ length: 14 }, () => evaluation) };

    expect(paySummary([closed], [], "2026-11-05")?.note).toBe(
      "Mes cerrado · administración lo revisa desde el dom 8 nov. 14 evaluaciones.",
    );
  });

  it("keeps a period still running «Mes en curso»", () => {
    const status = statementStatus(october, [], "2026-10-20");

    expect(statusLine(status)).toBe("Mes en curso · puede cambiar");
    expect(statusLine(status, { inSummary: true })).toBe("Mes en curso");
    expect(totalStateLine(october, status)).toBe(
      "Mes en curso · administración lo revisa desde el dom 8 nov",
    );
    expect(totalStateLine({ ...october, approvableOn: null }, status)).toBe(
      "Mes en curso · puede cambiar",
    );
  });
});

// Decision 1.4 (E-M01c, E-M02, E-M06c, E-M06d): «Aprobada» becomes «Revisado».
describe("an approved period", () => {
  const approved = { ...october, state: "approved" as const };
  const payment = {
    id: "payment-october",
    amountCentavos: 350_000,
    paidOn: "2026-11-02",
    receiptUrl: null,
  };

  it("is reviewed and owed until it is paid", () => {
    const status = statementStatus(approved, [], "2026-11-20");

    expect(statusLine(status)).toBe("Revisado · falta pagarte");
    expect(statusLine(status, { inSummary: true })).toBe("Revisado");
    expect(totalStateLine(approved, status)).toBe("Revisado · falta pagarte");
  });

  it("is reviewed once paid, and says a different amount", () => {
    const paid = { ...approved, salaryPaymentId: payment.id };
    const status = statementStatus(paid, [payment], "2026-11-20");

    expect(statusLine(status)).toBe("Pagado el lun 2 nov");
    expect(totalStateLine(paid, status)).toBe("Revisado");
    const other = statementStatus(paid, [{ ...payment, amountCentavos: 125_000 }], "2026-11-20");
    expect(totalStateLine(paid, other)).toBe("Revisado · te pagamos Bs 1.250");
  });

  it("names the one owed period, or counts several", () => {
    const owed = paySummary([approved], [], "2026-11-20");
    expect(owed).toMatchObject({
      eyebrow: "Por cobrar",
      note: "Octubre · revisado · falta pagarte",
      statementId: approved.id,
    });
    const september = {
      ...approved,
      id: "statement-september",
      periodStart: "2026-09-01",
      periodEnd: "2026-10-01",
    };
    expect(paySummary([approved, september], [], "2026-11-20")).toMatchObject({
      centavos: 700_000,
      note: "2 pagos revisados · falta pagarte",
      statementId: null,
    });
  });

  it("shows the last payment with no line under it", () => {
    const paid = { ...approved, salaryPaymentId: payment.id };

    expect(paySummary([paid], [payment], "2026-11-20")).toMatchObject({
      eyebrow: "Último pago · lun 2 nov",
      note: null,
    });
    expect(paySummary([], [payment], "2026-11-20")?.note).toBeNull();
  });
});
