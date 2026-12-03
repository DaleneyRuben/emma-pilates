import { payoutQrProblemLine } from "./payout-qr-copy";

// E44: the quoted reason always ends its own sentence before «Sube…».
describe("payoutQrProblemLine", () => {
  it("adds the period a reason lacks", () => {
    expect(payoutQrProblemLine("No se puede leer")).toBe(
      "Administración avisó: «No se puede leer.» Sube uno nuevo para que puedan pagarte.",
    );
  });

  it("keeps a reason's own end mark and drops trailing spaces", () => {
    expect(payoutQrProblemLine("Está borroso. ")).toContain("«Está borroso.» Sube");
    expect(payoutQrProblemLine("¿Es de otra cuenta?")).toContain("«¿Es de otra cuenta?» Sube");
    expect(payoutQrProblemLine("Se corta…")).toContain("«Se corta…» Sube");
  });

  it("says it plainly without a reason", () => {
    expect(payoutQrProblemLine(null)).toBe(
      "Administración avisó que tu QR tiene un problema. Sube uno nuevo para que puedan pagarte.",
    );
  });
});
