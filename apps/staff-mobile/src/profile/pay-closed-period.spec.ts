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

// Test session (item 12): the Coordinator's October, already over but not yet
// approved, still read «En curso · puede cambiar».
describe("a period that is over but not approved", () => {
  it("says it closed and when it can be approved", () => {
    const status = statementStatus(october, [], "2026-11-05");

    expect(statusLine(status)).toBe("Cerrada · se aprueba desde el dom 8 nov");
    expect(totalStateLine(october, status)).toBe("Cerrada · se aprueba desde el dom 8 nov");
    expect(paySummary([october], [], "2026-11-05")).toMatchObject({
      eyebrow: "Por aprobar · Octubre 2026",
      note: "Ya cerró. Administración la aprueba desde el dom 8 nov.",
    });
  });

  it("says it only waits for approval once that day came", () => {
    const status = statementStatus(october, [], "2026-11-28");

    expect(statusLine(status)).toBe("Cerrada · por aprobar");
    expect(paySummary([october], [], "2026-11-28")?.note).toBe(
      "Ya cerró. Falta que administración la apruebe.",
    );
  });

  it("keeps a period still running «En curso»", () => {
    expect(statusLine(statementStatus(october, [], "2026-10-20"))).toBe("En curso · puede cambiar");
  });
});
