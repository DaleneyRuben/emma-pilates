import { staffPayRow } from "../../../test/staff-pay-fixtures";
import { conceptsOf } from "../pay-statement-concepts";
import { owedSummary } from "./staff-pay-format";

const line = (kind: string, amountCentavos: number) =>
  ({ kind, detail: "mar 8 dic · 10:45", amountCentavos }) as never;
const row = (...lines: never[]) =>
  staffPayRow("daniela", "Daniela Ortiz", "trainer", lines);

// 3-A6-01: a class nobody came to pays half, so what is read explains it.
describe("a class nobody attended", () => {
  it("is counted beside the ones taught", () => {
    expect(
      owedSummary(
        row(
          line("class", 6_500),
          line("class", 6_500),
          line("nobody_attended", 3_250),
        ),
      ),
    ).toBe("2 clases y 1 a mitad");
    expect(owedSummary(row(line("nobody_attended", 3_250)))).toBe(
      "1 clase a mitad",
    );
  });

  it("has its own name among the concepts, not «Otros»", () => {
    expect(
      conceptsOf([line("nobody_attended", 3_250)]).map(({ label }) => label),
    ).toEqual(["Nadie asistió"]);
  });
});
