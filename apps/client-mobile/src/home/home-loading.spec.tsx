import { cleanup, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(30_000);

// C02i: while Inicio loads, its title stays and the bones follow Inicio's
// shape: main card, button, plan card with its ring, a title and two tiles.
describe("Inicio while it loads", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("keeps the title and draws Inicio's own shape", async () => {
    const screen = await render(
      <App
        runtime={createClientRuntime(
          routeFetcher({
            "/api/v1/clients/current": () =>
              jsonResponse({ id: "client-1", name: "Lucía", email: "lucia@example.com" }),
            "/api/v1/clients/current/subscription": () =>
              new Promise<never>(() => {}) as unknown as Response,
          }),
        )}
      />,
    );

    const loading = await waitFor(() =>
      screen.getByRole("progressbar", { name: "Cargando inicio" }),
    );
    expect(screen.getByRole("header", { name: "Inicio" })).toBeOnTheScreen();
    expect(within(loading).getByTestId("skeleton-main-card")).toHaveStyle({ height: 168 });
    expect(within(loading).getByTestId("skeleton-button")).toBeOnTheScreen();
    expect(within(loading).getByTestId("skeleton-disc-row")).toBeOnTheScreen();
    expect(within(loading).getAllByTestId("home-loading-tile")).toHaveLength(2);
    expect(within(loading).queryByTestId("skeleton-list")).toBeNull();
  });
});
