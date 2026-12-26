import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
import { addCivilDays, boliviaCivilDate, clearMobileQueryCache } from "@pilates/mobile-core";
import { AppState, type AppStateStatus } from "react-native";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher, studioRules } from "../test-support";
import { baseRoutes, payment } from "./purchase-test-support";

jest.setTimeout(30_000);

type Listener = (state: AppStateStatus) => void;

// Tester item 3: the admin confirms while Estado del pago is open; coming back
// to the app, or waiting on the screen, shows the result without a pull.
describe("Estado del pago coming back to the foreground", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  it("asks for the payment again and shows it confirmed", async () => {
    const listeners: Listener[] = [];
    jest.spyOn(AppState, "addEventListener").mockImplementation((_event, listener) => {
      listeners.push(listener as Listener);
      return { remove: () => listeners.splice(listeners.indexOf(listener as Listener), 1) };
    });
    let state = "pending";
    const fetcher = routeFetcher({
      ...baseRoutes(0),
      "/api/v1/payments/current": () => jsonResponse({ ...payment, state }),
    });
    const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
    await fireEvent.press(
      await screen.findByRole("button", { name: "Ver estado del pago" }, { timeout: 10_000 }),
    );
    await screen.findByText("Suele tomar unos minutos en horario de atención.");

    state = "confirmed";
    await act(async () => {
      for (const listener of [...listeners]) listener("background");
    });
    await act(async () => {
      for (const listener of [...listeners]) listener("active");
    });

    await waitFor(() => expect(screen.getByText("¡Pago confirmado!")).toBeOnTheScreen());
  });

  // Booking ADR-0022: a confirmed Plan offers no class before booking opens.
  it("leaves only «Listo» on a confirmed payment before booking opens", async () => {
    let state = "pending";
    const fetcher = routeFetcher({
      ...baseRoutes(0),
      "/api/v1/studio-rules": () =>
        jsonResponse({
          ...studioRules,
          openingDate: addCivilDays(boliviaCivilDate(new Date()), 4),
          bookingOpen: false,
        }),
      "/api/v1/payments/current": () => jsonResponse({ ...payment, state }),
    });
    const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
    const status = await screen.findByRole(
      "button",
      { name: "Ver estado del pago" },
      { timeout: 10_000 },
    );
    state = "confirmed";
    await fireEvent.press(status);

    expect(await screen.findByRole("button", { name: "Listo" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Reservar una clase" })).toBeNull();
  });

  it("asks again every few seconds while the payment is in review", async () => {
    const timers: (() => void)[] = [];
    const setInterval = globalThis.setInterval;
    jest.spyOn(globalThis, "setInterval").mockImplementation(((
      callback: () => void,
      ms?: number,
    ) => {
      if (ms === 15_000) timers.push(callback);
      return setInterval(callback, ms);
    }) as typeof globalThis.setInterval);
    let state = "pending";
    const fetcher = routeFetcher({
      ...baseRoutes(0),
      "/api/v1/payments/current": () => jsonResponse({ ...payment, state }),
    });
    const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
    await fireEvent.press(
      await screen.findByRole("button", { name: "Ver estado del pago" }, { timeout: 10_000 }),
    );
    await screen.findByText("Suele tomar unos minutos en horario de atención.");

    state = "confirmed";
    await act(async () => {
      for (const timer of timers) timer();
    });

    await waitFor(() => expect(screen.getByText("¡Pago confirmado!")).toBeOnTheScreen());
  });
});
