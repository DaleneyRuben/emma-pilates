import { describePlanCardLabel } from "./plan-terms";

describe("plan terms", () => {
  it("names the price, and the list price when shown, in the plan card label", () => {
    expect(describePlanCardLabel({ name: "Paquete de 12 clases", priceCentavos: 78_000 })).toBe(
      "Paquete de 12 clases, Bs 780",
    );
    expect(
      describePlanCardLabel({
        name: "Paquete de 8 clases",
        priceCentavos: 47_600,
        listPriceCentavos: 56_000,
      }),
    ).toBe("Paquete de 8 clases, Bs 476, antes Bs 560");
  });
});
