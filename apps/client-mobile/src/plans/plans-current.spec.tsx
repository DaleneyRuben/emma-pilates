import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(20_000);

const plans = [
  {
    id: "plan-1",
    name: "Clase suelta",
    durationDays: 30,
    weeklyClassCap: null,
    durationMonths: 1,
    classAllowance: 1,
    priceCentavos: 8_000,
  },
  {
    id: "plan-8",
    name: "Paquete de 8 clases",
    durationDays: 30,
    weeklyClassCap: null,
    durationMonths: 1,
    classAllowance: 8,
    priceCentavos: 56_000,
  },
  {
    id: "plan-24",
    name: "Trimestral 24 clases",
    durationDays: 90,
    weeklyClassCap: null,
    recommendedWeeklyClasses: 3,
    durationMonths: 3,
    classAllowance: 24,
    priceCentavos: 180_000,
  },
];

const subscription = (planName: string) => ({
  id: "subscription-1",
  planName,
  originalClassAllowance: 24,
  remainingClassAllowance: 20,
  startsOn: "2026-11-08",
  endsOn: "2027-02-08",
});

function renderApp(view: unknown, plansOnSale: unknown[] = plans) {
  return render(
    <App
      runtime={createClientRuntime(
        routeFetcher({
          "/api/v1/clients/current": () =>
            jsonResponse({ id: "client-1", name: "Carla Ríos", email: "carla@example.com" }),
          "/api/v1/clients/current/subscription": () => jsonResponse(view),
          "/api/v1/plans": () => jsonResponse(plansOnSale),
          "/api/v1/plans/plan-24": () => jsonResponse(plans[2]),
        }),
      )}
    />,
  );
}

async function openPlansFromMyPlan(screen: Awaited<ReturnType<typeof renderApp>>) {
  await waitFor(() => expect(screen.getByRole("button", { name: /^Mi plan, / })).toBeOnTheScreen());
  await fireEvent.press(screen.getByRole("button", { name: /^Mi plan, / }));
  await fireEvent.press(await screen.findByRole("button", { name: "Renovar mi plan" }));
}

async function openPlansFromHome(screen: Awaited<ReturnType<typeof renderApp>>) {
  await fireEvent.press(await screen.findByRole("button", { name: "Comprar un plan" }));
}

// Follow-up 332 (C08c2): a renewal opens on her Plan's duration; the tabs
// replace C3 A's renewal block, and the Clase suelta stays anchored on top.
describe("Client Plans with a current Plan", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  const tab = (screen: Awaited<ReturnType<typeof renderApp>>, name: string) =>
    screen.getByRole("tab", { name });

  it("opens on the duration of her current Plan", async () => {
    const screen = await renderApp({
      status: "active",
      subscription: subscription("Trimestral 24 clases"),
      nextSubscription: null,
    });
    await openPlansFromMyPlan(screen);

    const card = await screen.findByTestId("plan-card-plan-24");
    expect(tab(screen, "Trimestral")).toHaveProp("accessibilityState", { selected: true });
    expect(within(card).getByText("Recomendado: 3 por semana")).toBeOnTheScreen();
    expect(within(card).getByText("24 clases")).toBeOnTheScreen();
    expect(within(card).getByText("Bs 75 por clase")).toBeOnTheScreen();
    expect(screen.queryByTestId("plan-card-plan-8")).toBeNull();
    expect(screen.queryByTestId(/^plan-renewal-/)).toBeNull();
    expect(screen.queryByText("Otros planes")).toBeNull();
    expect(screen.queryByText(/hasta \d+ por semana/i)).toBeNull();
    // The Clase suelta is the anchor above the tabs, whatever the tab.
    expect(screen.getByText("Clase suelta · Bs 80 · 30 días")).toBeOnTheScreen();

    await fireEvent.press(card);
    await waitFor(() => expect(screen.getByText("Total")).toBeOnTheScreen());
    // Follow-up 334: the detail shows the recommendation as advice, never a limit.
    expect(screen.getByText("Recomendado: 3 clases por semana")).toBeOnTheScreen();
    expect(screen.queryByText(/hasta \d+ (clases )?por semana/i)).toBeNull();
  });

  it("opens on Mensual when renewing the Plan of an expired Subscription", async () => {
    const screen = await renderApp({
      status: "expired",
      subscription: subscription("Paquete de 8 clases"),
    });
    await openPlansFromHome(screen);

    expect(await screen.findByTestId("plan-card-plan-8")).toBeOnTheScreen();
    expect(tab(screen, "Mensual")).toHaveProp("accessibilityState", { selected: true });
  });

  it.each([
    [
      "the current Plan is no longer sold",
      { status: "active", subscription: subscription("Mensual 4 clases") },
      openPlansFromMyPlan,
    ],
    ["it is a first purchase", { status: "none", subscription: null }, openPlansFromHome],
    [
      "the last thing she had was a Guest Pass",
      {
        status: "expired",
        subscription: { ...subscription("Clase suelta"), guestPass: { usedClassStartsAt: null } },
      },
      openPlansFromHome,
    ],
  ])("opens on Mensual when %s", async (_case, view, open) => {
    const screen = await renderApp(view);
    await open(screen);

    expect(await screen.findByTestId("plan-card-plan-8")).toBeOnTheScreen();
    expect(tab(screen, "Mensual")).toHaveProp("accessibilityState", { selected: true });
    expect(screen.getByTestId("plan-card-plan-1")).toBeOnTheScreen();
    expect(screen.queryByTestId("plan-card-plan-24")).toBeNull();

    await fireEvent.press(tab(screen, "Trimestral"));
    expect(await screen.findByTestId("plan-card-plan-24")).toBeOnTheScreen();
  });
});
