import { payoutQrProblemLine } from "./payout-qr-copy";

// E-M08, E-M08a: the quoted reason ends its own sentence; no reason, no line.
describe("payoutQrProblemLine", () => {
  it("adds the period a reason lacks", () => {
    expect(payoutQrProblemLine("No se puede leer")).toBe(
      "Administración avisó: «No se puede leer.»",
    );
  });

  it("keeps a reason's own end mark and drops trailing spaces", () => {
    expect(payoutQrProblemLine("Está borroso. ")).toBe("Administración avisó: «Está borroso.»");
    expect(payoutQrProblemLine("¿Es de otra cuenta?")).toContain("«¿Es de otra cuenta?»");
    expect(payoutQrProblemLine("Se corta…")).toContain("«Se corta…»");
  });

  it("has no line without a reason", () => {
    expect(payoutQrProblemLine(null)).toBeNull();
  });
});
