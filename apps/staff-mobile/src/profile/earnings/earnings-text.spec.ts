import type {
  EarningConceptDto,
  EarningPeriodDto,
  OwnEarlierMonthDto,
} from "@pilates/api-contracts";

import { payGroups } from "../pay-groups";
import { conceptLines, earlierMonthLine, periodLines } from "./earnings-text";

const period = (missing: number | undefined) =>
  ({
    statementId: "s",
    label: "Semana 7–13 dic",
    kind: "week",
    classCount: 10,
    amountCentavos: 65_000,
    standing: "in_review",
    paidOn: null,
    classesWithoutAttendance: missing,
  }) as unknown as EarningPeriodDto;

const detail = (missing: number | undefined) => periodLines([period(missing)], false)[0]?.detail;

const november = {
  month: "2026-11",
  totalCentavos: 350_000,
  paidCentavos: 350_000,
  baseCentavos: 350_000,
  bonusesCentavos: 0,
  bonusDecidedOn: null,
  lastPaidOn: "2026-12-08",
  paidByMonth: false,
} as unknown as OwnEarlierMonthDto;

describe("the lines of «Lo que ganaste»", () => {
  // Audit 2-200: «en revisión» hid that the period waits for her.
  it("says how many classes without attendance hold a period", () => {
    expect(detail(1)).toBe("10 clases · falta 1 asistencia");
    expect(detail(2)).toBe("10 clases · faltan 2 asistencias");
    expect(detail(0)).toBe("10 clases · en revisión");
    expect(detail(undefined)).toBe("10 clases · en revisión");
  });

  // Audit 2-194 (decision P16).
  it("gives a concept the tone it has on its statement", () => {
    const concepts = ["base", "renewal_bonus"].map((kind) => ({
      kind,
      detail: null,
      decidedOn: null,
      amountCentavos: 100,
    })) as unknown as EarningConceptDto[];
    const groups = payGroups(
      ["base", "bonus"].map((kind) => ({ kind, detail: "", amountCentavos: 100 })) as never,
    );

    expect(conceptLines(concepts, null).map(({ dot }) => dot)).toEqual(
      groups.map(({ fill }) => fill),
    );
  });

  // Audit 2-198: the bonus of last month is decided days after it ends.
  it("says the bonus is still to be worked out, not «sin bonos» (P22)", () => {
    expect(earlierMonthLine(november).line).toBe("Base Bs 3.500 · sin bonos · pagado el mar 8 dic");
    expect(earlierMonthLine({ ...november, bonusDecidedOn: "2027-01-08" }).line).toBe(
      "Base Bs 3.500 · bono por calcular · pagado el mar 8 dic",
    );
    expect(
      earlierMonthLine({ ...november, bonusesCentavos: 10_000, bonusDecidedOn: "2027-01-08" }).line,
    ).toBe("Base Bs 3.500 · bonos Bs 100 · bono por calcular · pagado el mar 8 dic");
  });
});
