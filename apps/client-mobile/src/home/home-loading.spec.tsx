import { cleanup, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache, WideScreens } from "@pilates/mobile-core";
import { Dimensions } from "react-native";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";
import { todayLabel } from "./home-header";
import { LoadingHome } from "./home-loading";

jest.setTimeout(30_000);

// C02i: while Inicio loads, its title stays and the bones follow Inicio's
// shape: main card, button, plan card with its ring, a title and two tiles.
describe("Inicio while it loads", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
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

  // CLI-004: the tablet's shape had no date, and two equal boxes at its foot.
  it.each([
    [1194, 834],
    [834, 1194],
  ])("waits as Inicio stands on a tablet (%i × %i)", async (width, height) => {
    jest.spyOn(Dimensions, "get").mockReturnValue({ fontScale: 1, height, scale: 2, width });
    const screen = await render(
      <WideScreens>
        <LoadingHome />
      </WideScreens>,
    );

    expect(screen.getByText(todayLabel(new Date()))).toBeOnTheScreen();
    expect(screen.getByTestId("home-loading-upcoming")).toBeOnTheScreen();
    expect(screen.getByTestId("home-loading-tiles")).not.toHaveStyle({ flexDirection: "row" });
    expect(screen.getAllByTestId("home-loading-tile")).toHaveLength(2);
    expect(
      within(screen.getAllByTestId("tablet-columns-right")[0]!).getByTestId("skeleton-button"),
    ).toBeOnTheScreen();
  });

  // 02T Android: Inicio pairs the class and the plan, and puts the button under both.
  it("waits with the button under the pair on a tablet under 820 pt", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ fontScale: 1, height: 1280, scale: 2, width: 800 });
    const screen = await render(
      <WideScreens>
        <LoadingHome />
      </WideScreens>,
    );

    const pair = within(screen.getByTestId("home-loading-pair"));
    expect(pair.getByTestId("skeleton-main-card")).toBeOnTheScreen();
    expect(pair.getByTestId("skeleton-disc-row")).toBeOnTheScreen();
    expect(pair.queryByTestId("skeleton-button")).toBeNull();
    expect(screen.getByTestId("skeleton-button")).toBeOnTheScreen();
  });
});
