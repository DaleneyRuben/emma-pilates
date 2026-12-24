import type { MonthKpisDto } from "@pilates/api-contracts";
import { noPlanEnded, renewalFigure } from "./renewal";

describe("the month's renewal", () => {
  const kpis = { renewalPercent: 0 } as MonthKpisDto;

  it.each([
    { body: { ...kpis, renewalBase: 0 }, figure: "—", none: true },
    { body: { ...kpis, renewalBase: 3 }, figure: "0 %", none: false },
    { body: kpis, figure: "0 %", none: false },
  ])("reads $figure (no plan ended: $none)", ({ body, figure, none }) => {
    expect(renewalFigure(body)).toBe(figure);
    expect(noPlanEnded(body)).toBe(none);
  });
});
