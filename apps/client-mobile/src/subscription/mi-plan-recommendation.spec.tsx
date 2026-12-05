import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { addCivilDays, boliviaCivilDate, clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(20_000);

const today = boliviaCivilDate(new Date());

const view = {
  status: "active",
  subscription: {
    id: "subscription-1",
    planName: "Trimestral 36 clases",
    originalClassAllowance: 36,
    remainingClassAllowance: 35,
    startsOn: addCivilDays(today, -8),
    endsOn: addCivilDays(today, 82),
  },
  nextSubscription: null,
  freeze: null,
  canRequestFreeze: true,
};

const plan = {
  id: "plan-36",
  name: "Trimestral 36 clases",
  durationDays: 90,
  weeklyClassCap: null,
  durationMonths: 3,
  classAllowance: 36,
  priceCentavos: 219_000,
};

async function openMiPlan(plans: unknown[]) {
  const screen = await render(
    <App
      runtime={createClientRuntime(
        routeFetcher({
          "/api/v1/clients/current": () =>
            jsonResponse({ id: "client-1", name: "Carla Ríos", email: "carla@example.com" }),
          "/api/v1/clients/current/subscription": () => jsonResponse(view),
          "/api/v1/plans": () => jsonResponse(plans),
        }),
      )}
    />,
  );
  await waitFor(() => expect(screen.getByRole("button", { name: /^Mi plan, / })).toBeOnTheScreen());
  await fireEvent.press(screen.getByRole("button", { name: /^Mi plan, / }));
  await waitFor(() => expect(screen.getByTestId("subscription-hero")).toBeOnTheScreen());
  return screen;
}

// Follow-up 332 (C12u): Mi plan's Detalles open with the Plan's recommendation,
// advice and never a limit (booking ADR-0016).
describe("Mi plan's recommendation", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("puts «Recomendado» first in Detalles when her Plan has one", async () => {
    const screen = await openMiPlan([{ ...plan, recommendedWeeklyClasses: 4 }]);

    const value = await screen.findByText("4 clases por semana");
    expect(screen.getByText("Recomendado")).toBeOnTheScreen();
    const details = within(screen.getByTestId("detail-rows-Detalles"));
    expect(details.getAllByText(/.+/).map((node) => node.props.children)[0]).toBe("Recomendado");
    expect(details.getByText("4 clases por semana")).toBe(value);
    expect(
      screen.queryByText(
        /hasta \d+ (clases )?por semana|límite semanal|te quedan \d+ clases? esta semana/i,
      ),
    ).toBeNull();
  });

  it("leaves the row out when her Plan recommends nothing", async () => {
    const screen = await openMiPlan([{ ...plan, recommendedWeeklyClasses: null }]);

    expect(await screen.findByText("Empezó")).toBeOnTheScreen();
    expect(screen.queryByText("Recomendado")).toBeNull();
  });
});
