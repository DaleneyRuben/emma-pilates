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

const today = "2026-11-20";

// Staff payments review and decision 1.4 (E-M01, E-M01f, E-M05): the open
// month leads as «Tu pago de noviembre» with its count, if any.
describe("the open period's line on Mis pagos", () => {
  it("counts a Trainer's classes", () => {
    const summary = paySummary(
      [open([{ kind: "class", detail: "3 clientas", amountCentavos: 6_500 }])],
      [],
      today,
    );

    expect(summary).toMatchObject({
      eyebrow: "Tu pago de noviembre",
      note: "1 clase dictada · puede cambiar",
      statementId: "statement-1",
    });
  });

  // Audit 2-190: the same count as «Lo que ganaste por mes».
  it("counts a class nobody came to", () => {
    const lines = [
      { kind: "class" as const, detail: "3 clientas", amountCentavos: 6_500 },
      { kind: "nobody_attended" as const, detail: "50 % de Bs 65", amountCentavos: 3_250 },
    ];
    expect(paySummary([open(lines)], [], today)?.note).toBe("2 clases dictadas · puede cambiar");
  });

  it("counts a Nutritionist's Evaluations", () => {
    const evaluation = {
      kind: "evaluation" as const,
      detail: "mar 3 nov · Carla Rivas",
      amountCentavos: 5_000,
    };
    expect(paySummary([open([evaluation, evaluation])], [], today)?.note).toBe(
      "2 evaluaciones · puede cambiar",
    );
  });

  it("names no work for a monthly salary or a base", () => {
    expect(
      paySummary(
        [open([{ kind: "base", detail: "Sueldo mensual", amountCentavos: 280_000 }])],
        [],
        today,
      )?.note,
    ).toBe("Mes en curso · puede cambiar");
  });
});
