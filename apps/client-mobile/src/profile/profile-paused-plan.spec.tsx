import { cleanup } from "@testing-library/react-native";
import { addCivilDays, boliviaCivilDate, clearMobileQueryCache } from "@pilates/mobile-core";

import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";
import { expired, openProfile, readRoutes } from "./profile-test-support";

jest.setTimeout(20_000);

const today = boliviaCivilDate(new Date());

const openWithPause = (startsOn: string, daysLeft = 5) =>
  openProfile(
    createClientRuntime(
      routeFetcher({
        ...readRoutes,
        "/api/v1/clients/current/subscription": () =>
          jsonResponse({
            status: "active",
            subscription: { ...expired.subscription, endsOn: addCivilDays(today, daysLeft) },
            nextSubscription: null,
            freeze: {
              id: "pause-1",
              state: "approved",
              startsOn,
              endsOn: addCivilDays(startsOn, 3),
            },
            canRequestFreeze: false,
          }),
      }),
    ),
  );

// Follow-up 347, rule 46: Perfil and Mi plan say the same.
describe("Perfil and a paused plan", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("says «En pausa», not «Por vencer», while the pause runs", async () => {
    const screen = await openWithPause(today);
    expect(await screen.findByText(/En pausa/)).toBeOnTheScreen();
    expect(screen.queryByText(/Por vencer/)).toBeNull();
  });

  it("keeps «Por vencer» until its first day", async () => {
    const screen = await openWithPause(addCivilDays(today, 1));
    expect(await screen.findByText(/Por vencer/)).toBeOnTheScreen();
    expect(screen.queryByText(/En pausa/)).toBeNull();
  });

  // Owner, 2026-12-24: five days before the end, whatever the server calls it.
  it("says nothing six days before the end", async () => {
    const screen = await openWithPause(addCivilDays(today, 1), 6);
    expect(await screen.findByTestId("profile-plan")).toBeOnTheScreen();
    expect(screen.queryByText(/Por vencer/)).toBeNull();
  });
});
