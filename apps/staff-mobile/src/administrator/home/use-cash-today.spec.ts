import { cashBox } from "./use-cash-today";

describe("the day's cash on Inicio", () => {
  it("keeps how many branches differ whole on one line (E-D01f)", () => {
    const cash = {
      countedCentavos: 335_700,
      differenceCentavos: -6_000,
      differingCount: 3,
      expectedCentavos: 341_700,
      open: false,
    };

    expect(cashBox(cash, true)).toMatchObject({ sub: "Faltan Bs 60 · 3\u00a0sucursales" });
  });
});
