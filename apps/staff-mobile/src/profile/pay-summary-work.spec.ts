import type { PayStatementDto } from "@pilates/api-contracts";

import { paySummary } from "./pay-ledger";

const open = (lines: PayStatementDto["lines"]): PayStatementDto => ({
  id: "statement-1",
  staffMemberId: "staff-1",
  staffMemberName: "Sofía Mercado",
  month: "2026-11-01",
  periodStart: "2026-11-01",
  periodEnd: "2026-12-01",
  approvableOn: "2026-12-01",
  state: "draft",
  totalCentavos: lines.reduce((total, line) => total + line.amountCentavos, 0),
  salaryPaymentId: null,
  lines,
});

// Staff payments review: «En curso» named classes for everyone, so a
// Nutritionist or an Assistant read «0 clases dictadas».
describe("the open period's line on Mis pagos", () => {
  it("counts a Trainer's classes", () => {
    expect(
      paySummary([open([{ kind: "class", detail: "3 clientas", amountCentavos: 6_500 }])], [])
        ?.note,
    ).toBe("1 clase dictada hasta hoy · puede cambiar hasta que administración lo apruebe.");
  });

  it("counts a Nutritionist's Evaluations", () => {
    const evaluation = {
      kind: "evaluation" as const,
      detail: "mar 3 nov · Carla Rivas",
      amountCentavos: 5_000,
    };
    expect(paySummary([open([evaluation, evaluation])], [])?.note).toBe(
      "2 evaluaciones hasta hoy · puede cambiar hasta que administración lo apruebe.",
    );
  });

  it("names no work for a monthly salary or a base", () => {
    expect(
      paySummary([open([{ kind: "base", detail: "Sueldo mensual", amountCentavos: 280_000 }])], [])
        ?.note,
    ).toBe("Puede cambiar hasta que administración lo apruebe.");
  });
});
