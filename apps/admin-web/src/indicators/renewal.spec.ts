import type { MonthKpisDto } from "@pilates/api-contracts";
import { renewalFigure } from "./renewal";

describe("the month's renewal", () => {
  const kpis = { renewalPercent: 0 } as MonthKpisDto;

  it.each([
    { body: { ...kpis, renewalBase: 0 }, figure: "—" },
    { body: { ...kpis, renewalBase: 3 }, figure: "0 %" },
    { body: kpis, figure: "0 %" },
  ])("reads $figure", ({ body, figure }) => {
    expect(renewalFigure(body)).toBe(figure);
  });
});
