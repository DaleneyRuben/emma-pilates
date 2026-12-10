import { differenceValue, formatSignedBolivianos, summaryDifference } from "./cash-close-format";

describe("cash-close money with centavos", () => {
  it("keeps the sign and the centavos on a difference", () => {
    expect(formatSignedBolivianos(550)).toBe("+Bs 5,50");
    expect(formatSignedBolivianos(-1_000)).toBe("−Bs 10");
    expect(formatSignedBolivianos(0)).toBe("Bs 0");
  });
});

describe("differenceValue", () => {
  it("reads «Cuadra» or what is missing or over", () => {
    expect(differenceValue(0)).toBe("Cuadra");
    expect(differenceValue(-1_000)).toBe("Falta Bs 10");
    expect(differenceValue(550)).toBe("Sobra Bs 5,50");
  });
});

// E-S07, E-S07T (decision 5.10, OQ-15): the closed day says what is missing or over, plural.
describe("summaryDifference", () => {
  it("reads «Cuadra», «Faltan …» or «Sobran …»", () => {
    expect(summaryDifference(0)).toBe("Cuadra");
    expect(summaryDifference(-1_000)).toBe("Faltan Bs 10");
    expect(summaryDifference(550)).toBe("Sobran Bs 5,50");
  });
});
