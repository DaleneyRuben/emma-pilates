import { act, cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { onlineManager } from "@tanstack/react-query";
import { Dimensions } from "react-native";

import { jsonResponse } from "../test-support";
import {
  baseRoutes,
  cancellable,
  insideWindow,
  openMyBookings,
  waitlisted,
} from "./my-bookings-fixtures";

jest.setTimeout(20_000);

const strip = "Sin conexión. Mostrando lo último guardado.";
const failed = "No pudimos cargar tus reservas.";
const historyFailed = "No pudimos cargar tu historial.";
const past = {
  bookingId: "history-1",
  branchName: "Centro",
  classTypeName: "Barre",
  endsAt: "2026-12-01T13:50:00.000Z",
  sessionId: "session-past",
  startsAt: "2026-12-01T13:00:00.000Z",
  trainerName: "Emma Vargas",
  trainerPhoto: null,
};

/** The studio's server, which can go away while the phone keeps its network. */
function server({ reachable = true } = {}) {
  const state = { reachable };
  const answer = (body: () => Response) => () => {
    if (!state.reachable) throw new TypeError("Network request failed");
    return body();
  };
  const routes = Object.fromEntries(
    Object.entries({
      ...baseRoutes(() => [cancellable, waitlisted]),
      "/api/v1/bookings/booking-far": () => jsonResponse({}, 500),
      "/api/v1/bookings/history?includeAbsences=true": () => jsonResponse([past]),
      "/api/v1/waitlist-entries/entry-1": () => jsonResponse({}, 500),
    }).map(([path, body]) => [path, answer(body as () => Response)]),
  );
  return { routes, state };
}

type Screen = Awaited<ReturnType<typeof openMyBookings>>;
const openTab = (screen: Screen, name: RegExp | string) =>
  fireEvent.press(screen.getByRole("tab", { name }));

/** Leaves Mis reservas and comes back, which asks the server again. */
async function comeBack(screen: Screen) {
  await openTab(screen, /^Perfil$/);
  await openTab(screen, /^Mis reservas$/);
}

// Owner, 2026-12-22: the strip said «Mostrando lo último guardado» over «No
// pudimos cargar tus reservas». With something saved, it shows.
describe("Mis reservas without a connection", () => {
  afterEach(async () => {
    await cleanup();
    onlineManager.setOnline(true);
    clearMobileQueryCache();
    Dimensions.set({
      screen: { fontScale: 1, height: 1334, scale: 2, width: 750 },
      window: { fontScale: 1, height: 1334, scale: 2, width: 750 },
    });
  });

  it("keeps the saved bookings under the strip, without the error", async () => {
    const { routes, state } = server();
    const screen = await openMyBookings(routes);
    await screen.findByTestId("bookings-next-class");

    state.reachable = false;
    await comeBack(screen);

    expect(await screen.findByText(strip)).toBeOnTheScreen();
    expect(screen.getByTestId("bookings-next-class")).toBeOnTheScreen();
    expect(screen.queryByText(failed)).toBeNull();
  });

  it("keeps the error and «Reintentar» with nothing saved", async () => {
    const { routes, state } = server();
    const bookings = routes["/api/v1/bookings"]!;
    routes["/api/v1/bookings"] = () => {
      state.reachable = false;
      return bookings();
    };
    const screen = await openMyBookings(routes);

    expect(await screen.findByText(failed)).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeOnTheScreen();
  });

  it("keeps the error when the server answers badly, with no strip", async () => {
    const { routes } = server();
    let broken = false;
    const bookings = routes["/api/v1/bookings"]!;
    routes["/api/v1/bookings"] = () => {
      if (broken) throw new SyntaxError("JSON Parse error: Unexpected character: <");
      return bookings();
    };
    const screen = await openMyBookings(routes);
    await screen.findByTestId("bookings-next-class");

    broken = true;
    await comeBack(screen);

    expect(await screen.findByText(failed)).toBeOnTheScreen();
    expect(screen.queryByText(strip)).toBeNull();
  });

  it("says why a cancellation did not go through, over the saved list", async () => {
    const { routes, state } = server();
    const screen = await openMyBookings(routes);
    const hero = within(await screen.findByTestId("bookings-next-class"));

    state.reachable = false;
    await fireEvent.press(hero.getByRole("button", { name: "Cancelar reserva" }));
    await fireEvent.press(await screen.findByTestId("booking-cancel-confirm"));

    expect(
      await screen.findByText(
        "No pudimos cancelar la reserva. Revisa tu conexión e inténtalo otra vez.",
      ),
    ).toBeOnTheScreen();
    expect(await screen.findByText(strip)).toBeOnTheScreen();
    expect(screen.getByTestId("bookings-next-class")).toBeOnTheScreen();
  });

  it("says why she is still on the waitlist", async () => {
    const { routes, state } = server();
    const screen = await openMyBookings(routes);

    const leave = await screen.findByRole("button", { name: "Salir de la lista de espera" });
    state.reachable = false;
    await fireEvent.press(leave);
    await fireEvent.press(await screen.findByTestId("booking-leave-confirm"));

    expect(
      await screen.findByText(
        "No pudimos sacarte de la lista de espera. Revisa tu conexión e inténtalo otra vez.",
      ),
    ).toBeOnTheScreen();
  });

  it("keeps her saved history too", async () => {
    const { routes, state } = server();
    const screen = await openMyBookings(routes);
    await openTab(screen, "Historial");
    await screen.findByText(/Barre/);

    state.reachable = false;
    await comeBack(screen);

    expect(await screen.findByText(strip)).toBeOnTheScreen();
    expect(screen.getByText(/Barre/)).toBeOnTheScreen();
    expect(screen.queryByText(historyFailed)).toBeNull();
  });

  it("keeps both columns on a tablet", async () => {
    Dimensions.set({
      screen: { fontScale: 1, height: 834, scale: 2, width: 1210 },
      window: { fontScale: 1, height: 834, scale: 2, width: 1210 },
    });
    const { routes, state } = server();
    const screen = await openMyBookings(routes);
    await screen.findByTestId("bookings-next-class");
    await screen.findByText(/Barre/);

    state.reachable = false;
    await comeBack(screen);

    await waitFor(() => expect(screen.getByText(strip)).toBeOnTheScreen());
    expect(screen.getByTestId("bookings-next-class")).toBeOnTheScreen();
    expect(screen.getByText(/Barre/)).toBeOnTheScreen();
    expect(screen.queryByText(failed)).toBeNull();
    expect(screen.queryByText(historyFailed)).toBeNull();
  });

  // The phone itself offline: TanStack pauses the request instead of failing it.
  it("says the history could not load when the phone lost its network before it", async () => {
    const { routes } = server();
    const screen = await openMyBookings(routes);
    await screen.findByTestId("bookings-next-class");

    await act(async () => onlineManager.setOnline(false));
    await openTab(screen, "Historial");

    expect(await screen.findByText(historyFailed)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Reintentar" }));
    expect(screen.getByText(historyFailed)).toBeOnTheScreen();

    await act(async () => onlineManager.setOnline(true));
    expect(await screen.findByText(/Barre/)).toBeOnTheScreen();
  });

  it("says the day's classes could not load, and reads them once it can", async () => {
    const { routes, state } = server();
    routes["/api/v1/bookings"] = () => jsonResponse([insideWindow]);
    let branchReads = 0;
    routes["/api/v1/branches"] = () => {
      branchReads += 1;
      if (!state.reachable) throw new TypeError("Network request failed");
      return jsonResponse([]);
    };
    const screen = await openMyBookings(routes);
    const hero = within(await screen.findByTestId("bookings-next-class"));

    state.reachable = false;
    await fireEvent.press(hero.getByRole("button", { name: "Cambiar clase" }));
    expect(await screen.findByText("No pudimos cargar las clases del día.")).toBeOnTheScreen();

    const before = branchReads;
    state.reachable = true;
    await fireEvent.press(screen.getByRole("button", { name: "Reintentar" }));
    await waitFor(() => expect(branchReads).toBe(before + 1));
    await waitFor(() =>
      expect(screen.queryByText("No pudimos cargar las clases del día.")).toBeNull(),
    );
  });
});
