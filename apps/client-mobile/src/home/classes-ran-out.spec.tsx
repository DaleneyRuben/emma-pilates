import { cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { baseRoutes, payment } from "../payments/purchase-test-support";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(30_000);

const spent = {
  id: "subscription-1",
  planName: "8 clases",
  originalClassAllowance: 8,
  remainingClassAllowance: 0,
  startsOn: "2026-11-05",
  endsOn: "2099-02-05",
};
const attendedTwice = { welcomeSeen: true, attendedThisWeek: 2, hasBooked: true, firstClass: null };

async function openHome(view: object, overrides: Parameters<typeof routeFetcher>[0] = {}) {
  const fetcher = routeFetcher({
    ...baseRoutes(0),
    "/api/v1/purchase-intents/current": () =>
      jsonResponse({ code: "purchase_intent_not_found" }, 404),
    "/api/v1/clients/current/subscription": () =>
      jsonResponse({ status: "active", subscription: spent, ...view }),
    "/api/v1/clients/current/home": () => jsonResponse(attendedTwice),
    ...overrides,
  });
  const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
  await waitFor(() => expect(screen.getByTestId("home-plan-card")).toBeOnTheScreen(), {
    timeout: 10_000,
  });
  return screen;
}

// Idea 13 (owner, 2026-12-23): with nothing left, Inicio offers the renewal.
describe("Inicio once the classes ran out", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("offers «Renovar mi plan», says none are left and opens the plans", async () => {
    const screen = await openHome({ classesRanOut: true });

    expect(await screen.findByText("No te quedan clases")).toBeOnTheScreen();
    expect(screen.queryByText(/esta semana/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Reservar una clase" })).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Renovar mi plan" }));
    expect(await screen.findByText("Elige tu plan")).toBeOnTheScreen();
  });

  it("keeps the booking button while the API does not say so", async () => {
    const screen = await openHome({});

    expect(await screen.findByText("¡Llevas 2 clases esta semana! 💪")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Reservar una clase" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Renovar mi plan" })).toBeNull();
  });

  it("offers no second renewal while a receipt is in review", async () => {
    const screen = await openHome(
      { classesRanOut: true },
      { "/api/v1/payments/current": () => jsonResponse({ ...payment, state: "pending" }) },
    );

    await screen.findByRole("link", { name: "Ver estado del pago" });
    expect(screen.queryByRole("button", { name: "Renovar mi plan" })).toBeNull();
  });
});
