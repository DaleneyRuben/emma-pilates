import type { PlanDto } from "@pilates/api-contracts";
import { render } from "@testing-library/react-native";

import { PlanIncludes } from "./plan-detail-parts";

const plan = {
  id: "plan-36",
  name: "Trimestral 36 clases",
  durationDays: 90,
  durationMonths: 3,
  classAllowance: 36,
  priceCentavos: 240_000,
  weeklyClassCap: null,
} as PlanDto;

// Follow-up 334 (C09, 09T): «Qué incluye» ends with the Plan's recommendation,
// advice the studio sets (booking ADR-0016), only when the Plan has one.
describe("Plan detail recommendation", () => {
  it("ends «Qué incluye» with the recommended weekly classes", async () => {
    const screen = await render(
      <PlanIncludes
        paidPlan
        activeBranchCount={2}
        cancellationWindowMinutes={150}
        plan={{ ...plan, recommendedWeeklyClasses: 4 }}
      />,
    );

    expect(screen.getByText("Recomendado: 4 clases por semana")).toBeOnTheScreen();
  });

  it("says one class in the singular", async () => {
    const screen = await render(
      <PlanIncludes
        paidPlan
        activeBranchCount={1}
        cancellationWindowMinutes={150}
        plan={{ ...plan, recommendedWeeklyClasses: 1 }}
      />,
    );

    expect(screen.getByText("Recomendado: 1 clase por semana")).toBeOnTheScreen();
  });

  it("leaves the row out when the Plan has no recommendation", async () => {
    const screen = await render(
      <PlanIncludes paidPlan activeBranchCount={2} cancellationWindowMinutes={150} plan={plan} />,
    );

    expect(screen.queryByText(/^Recomendado/)).toBeNull();
  });
});
