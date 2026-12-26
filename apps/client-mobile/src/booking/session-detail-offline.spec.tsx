import { act, cleanup, fireEvent, screen as current, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { onlineManager } from "@tanstack/react-query";
import { ScrollView, StyleSheet } from "react-native";

import { jsonResponse } from "../test-support";
import { at, baseRoutes, cancellable, facts, hour, openMyBookings } from "./my-bookings-fixtures";
import { detail } from "./session-detail-test-support";

jest.setTimeout(20_000);

const strip = "Sin conexión. Mostrando lo último guardado.";
const failed = "No pudimos cargar la clase.";
const later = {
  ...cancellable,
  bookingId: "booking-later",
  sessionId: "session-later",
  ...facts(at(50 * hour)),
};

/** The studio's server, which can go away while the phone keeps its network. */
function server() {
  const state = { broken: false, reachable: true };
  const answer = (body: () => Response) => () => {
    if (!state.reachable) throw new TypeError("Network request failed");
    return body();
  };
  const routes = Object.fromEntries(
    Object.entries({
      ...baseRoutes(() => [cancellable, later]),
      "/api/v1/bookings/booking-later": () => jsonResponse({}, 500),
      "/api/v1/sessions/session-later": () =>
        state.broken
          ? jsonResponse({}, 500)
          : jsonResponse({
              ...detail(3),
              ...facts(at(50 * hour)),
              id: "session-later",
              yourBooking: {
                relation: "this_class",
                bookingId: "booking-later",
                classTypeName: "Reformer Pilates",
                ...facts(at(50 * hour)),
              },
            }),
    }).map(([path, body]) => [path, answer(body as () => Response)]),
  );
  return { routes, state };
}

const openClass = async () =>
  fireEvent.press(await current.findByTestId("booking-row-booking-later"));
const goBack = () => fireEvent.press(current.getByRole("button", { name: /^Volver/ }));

// Device round of 1.7.0 (2026-12-23): the strip said «Mostrando lo último
// guardado» over «No pudimos cargar la clase», as Mis reservas did before.
describe("Client Session detail without a connection", () => {
  afterEach(async () => {
    await cleanup();
    onlineManager.setOnline(true);
    clearMobileQueryCache();
  });

  it("keeps the saved class under the strip when the server is out of reach", async () => {
    const { routes, state } = server();
    const screen = await openMyBookings(routes);
    await openClass();
    await screen.findByText("Sobre la clase");
    await goBack();

    state.reachable = false;
    await openClass();

    expect(await screen.findByText(strip)).toBeOnTheScreen();
    expect(screen.getByText("Sobre la clase")).toBeOnTheScreen();
    expect(screen.getByTestId("session-cancel")).toBeOnTheScreen();
    expect(screen.queryByText(failed)).toBeNull();
  });

  it("keeps the error and «Reintentar» with nothing saved", async () => {
    const { routes, state } = server();
    const screen = await openMyBookings(routes);
    await screen.findByTestId("booking-row-booking-later");

    state.reachable = false;
    await openClass();

    expect(await screen.findByText(failed)).toBeOnTheScreen();
    state.reachable = true;
    await fireEvent.press(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("Sobre la clase")).toBeOnTheScreen();
  });

  it("says a class never opened could not load when the phone has no network", async () => {
    const { routes } = server();
    const screen = await openMyBookings(routes);
    await screen.findByTestId("booking-row-booking-later");

    await act(async () => onlineManager.setOnline(false));
    await openClass();

    expect(await screen.findByText(failed)).toBeOnTheScreen();
  });

  it("keeps the error when the server answers badly", async () => {
    const { routes, state } = server();
    const screen = await openMyBookings(routes);
    await openClass();
    await screen.findByText("Sobre la clase");
    await goBack();

    state.broken = true;
    await openClass();

    expect(await screen.findByText(failed)).toBeOnTheScreen();
    expect(screen.queryByText(strip)).toBeNull();
  });

  // C04p7: the alert stands beside its sentence, also when it takes two lines.
  it("keeps the alert beside a cancellation's two lines", async () => {
    const { routes, state } = server();
    const screen = await openMyBookings(routes);
    await openClass();
    await screen.findByText("Sobre la clase");

    state.reachable = false;
    await fireEvent.press(screen.getByTestId("session-cancel"));
    await fireEvent.press(await screen.findByTestId("session-cancel-confirm"));

    const sentence = await within(screen.getByTestId("session-footer")).findByText(
      "No pudimos cancelar la reserva. Revisa tu conexión e inténtalo otra vez.",
    );
    expect(StyleSheet.flatten(sentence.props.style).textAlign).toBeUndefined();
  });

  // With the class not scrolled the sentence landed under the tab bar, as if
  // the class had been cancelled (iPhone and Android tablet, 2026-12-23).
  it("scrolls to a cancellation's failure once it is laid out", async () => {
    const scrollToEnd = jest
      .spyOn(ScrollView.prototype as { scrollToEnd: (to: object) => void }, "scrollToEnd")
      .mockImplementation(() => undefined);
    const { routes, state } = server();
    const screen = await openMyBookings(routes);
    await openClass();
    await screen.findByText("Sobre la clase");

    state.reachable = false;
    await fireEvent.press(screen.getByTestId("session-cancel"));
    await fireEvent.press(await screen.findByTestId("session-cancel-confirm"));
    const failure = await screen.findByTestId("session-cancel-failure");
    expect(scrollToEnd).not.toHaveBeenCalled();

    await fireEvent(failure, "layout", {
      nativeEvent: { layout: { height: 42, width: 343, x: 0, y: 60 } },
    });
    expect(scrollToEnd).toHaveBeenCalledWith({ animated: true });
    scrollToEnd.mockRestore();
  });
});
