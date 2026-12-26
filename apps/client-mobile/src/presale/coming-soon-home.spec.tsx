import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher, studioRules } from "../test-support";

jest.setTimeout(30_000);

const profile = {
  id: "client-1",
  name: "Gilian Torres",
  email: "gilian@example.com",
  phone: "+59170000021",
  referralCode: "REF-GILIAN",
};

async function openHome(plansFromPriceCentavos: number | null) {
  const fetcher = routeFetcher({
    "/api/v1/clients/current": () => jsonResponse(profile),
    "/api/v1/clients/current/subscription": () =>
      jsonResponse({ status: "none", subscription: null }),
    "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
    "/api/v1/studio-rules": () => jsonResponse({ ...studioRules, plansFromPriceCentavos }),
    "/api/v1/plans": () => jsonResponse([]),
  });
  const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
  await waitFor(() => expect(screen.getByText("Hola, Gilian")).toBeOnTheScreen(), {
    timeout: 10_000,
  });
  return screen;
}

// Follow-up 338b (C02m, 02Tm): while no Plan is visible Inicio says the studio
// opens soon instead of offering a Plan nobody can buy.
describe("Inicio while no plan is visible", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("swaps the plan card for «Muy pronto» and the studio's shortcuts (C02m)", async () => {
    const screen = await openHome(null);

    const card = within(await screen.findByTestId("home-coming-soon-card"));
    expect(card.getByText("Muy pronto")).toBeOnTheScreen();
    expect(card.getByText("Abrimos Emma Pilates Studio")).toBeOnTheScreen();
    expect(screen.queryByTestId("home-purchase-card")).toBeNull();
    expect(screen.queryByRole("button", { name: "Comprar un plan" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Reservar una clase" })).toBeNull();
    expect(screen.getByRole("button", { name: "El estudio" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Cómo funciona el estudio" })).toBeOnTheScreen();

    await fireEvent.press(card.getByRole("button", { name: "Ver lo que viene" }));
    await waitFor(() => {
      expect(
        screen.getByRole("header", { name: "Muy pronto abrimos Emma Pilates Studio" }),
      ).toBeOnTheScreen();
    });
  });

  it("opens «Cómo funciona el estudio» from its shortcut", async () => {
    const screen = await openHome(null);

    await fireEvent.press(await screen.findByRole("button", { name: "Cómo funciona el estudio" }));
    await waitFor(() => {
      expect(screen.getByRole("header", { name: "Cómo funciona el estudio" })).toBeOnTheScreen();
    });
  });

  it("keeps the plan card once a Plan is visible (C02b)", async () => {
    const screen = await openHome(56_000);

    expect(await screen.findByTestId("home-purchase-card")).toBeOnTheScreen();
    expect(screen.queryByTestId("home-coming-soon-card")).toBeNull();
  });
});
