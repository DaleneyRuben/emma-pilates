import type { PlanDto } from "@pilates/api-contracts";

import {
  initialDurationTab,
  packagesFromPrice,
  planCardTerms,
  planCardTitle,
  planCatalog,
  planRecommendation,
  pricePerClass,
} from "./plan-catalog";

const plan = (overrides: Partial<PlanDto>): PlanDto => ({
  id: "plan",
  name: "Plan",
  durationDays: 30,
  weeklyClassCap: null,
  durationMonths: 1,
  classAllowance: 8,
  priceCentavos: 56_000,
  ...overrides,
});

// Follow-up 332 (C08c, C08c2): the Clase suelta anchored on top, the rest
// behind Mensual, Bimestral and Trimestral tabs.
describe("plan catalog", () => {
  it("starts the packages' price at the cheapest one, the single class aside", () => {
    const single = plan({ classAllowance: 1, priceCentavos: 9_000 });

    expect(
      packagesFromPrice([single, plan({}), plan({ classAllowance: 4, priceCentavos: 32_000 })]),
    ).toBe(32_000);
    expect(packagesFromPrice([single])).toBeNull();
    expect(packagesFromPrice([])).toBeNull();
  });

  it("pulls the single class out and groups the rest by duration", () => {
    const single = plan({ id: "single", classAllowance: 1, priceCentavos: 8_000 });
    const monthly = plan({ id: "monthly" });
    const quarterly = plan({ id: "quarterly", durationDays: 90, classAllowance: 36 });

    const catalog = planCatalog([single, monthly, quarterly]);

    expect(catalog.single).toBe(single);
    expect(catalog.tabs).toEqual([
      { key: 30, label: "Mensual", plans: [monthly] },
      { key: 90, label: "Trimestral", plans: [quarterly] },
    ]);
  });

  it("has no anchor when no visible Plan holds one class", () => {
    expect(planCatalog([plan({})]).single).toBeNull();
  });

  // booking ADR-0016: the price per class is worked out, never typed in.
  it("rounds the price per class to whole bolivianos", () => {
    expect(pricePerClass(plan({ priceCentavos: 24_700, classAllowance: 4 }))).toBe(
      "Bs 62 por clase",
    );
    expect(pricePerClass(plan({ priceCentavos: 135_200, classAllowance: 24 }))).toBe(
      "Bs 56 por clase",
    );
  });

  // Round 2 (C08, C08c2): the tab already says the duration, so the card
  // names only the classes, and the recommendation on its own line.
  it("names the card by its classes", () => {
    expect(planCardTitle(plan({ classAllowance: 24 }))).toBe("24 clases");
    expect(planCardTitle(plan({ classAllowance: 1 }))).toBe("1 clase");
  });

  it("gives the card the recommendation alone, never the validity", () => {
    expect(planCardTerms(plan({ durationDays: 30 }))).toBeNull();
    expect(planCardTerms(plan({ durationDays: 90, recommendedWeeklyClasses: 3 }))).toBe(
      "Recomendado: 3 por semana",
    );
    // The deprecated cap is never read.
    expect(planCardTerms(plan({ durationDays: 60, weeklyClassCap: 3 }))).toBeNull();
  });

  it("says the recommendation as Mi plan's detail", () => {
    expect(planRecommendation(plan({ recommendedWeeklyClasses: 4 }))).toBe("4 clases por semana");
    expect(planRecommendation(plan({ recommendedWeeklyClasses: 1 }))).toBe("1 clase por semana");
    expect(planRecommendation(plan({ recommendedWeeklyClasses: null }))).toBeNull();
    expect(planRecommendation(undefined)).toBeNull();
  });

  it("opens on Mensual for a new client and on her Plan's duration on renewal", () => {
    const tabs = planCatalog([
      plan({ id: "a" }),
      plan({ id: "b", durationDays: 60 }),
      plan({ id: "c", durationDays: 90 }),
    ]).tabs;

    expect(initialDurationTab(tabs, null)).toBe(30);
    expect(initialDurationTab(tabs, plan({ durationDays: 90 }))).toBe(90);
    // A renewed Clase suelta, or a duration with no Plan left, falls back to the first tab.
    expect(initialDurationTab(tabs.slice(1), plan({ durationDays: 30 }))).toBe(60);
  });
});
