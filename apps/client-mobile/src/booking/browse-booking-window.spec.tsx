import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { boliviaCivilDate, clearMobileQueryCache, upcomingCivilDates } from "@pilates/mobile-core";

import { focusManager } from "@tanstack/react-query";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher, studioRules } from "../test-support";

jest.setTimeout(20_000);

const routes = {
  "/api/v1/clients/current": () =>
    jsonResponse({
      id: "client-1",
      name: "Lucía Fernández",
      email: "lucia@example.com",
      phone: null,
      referralCode: "REF-LUCIA",
    }),
  "/api/v1/clients/current/subscription": () => jsonResponse({ status: "none" }),
  "/api/v1/branches": () =>
    jsonResponse([{ id: "branch-centro", name: "Centro", address: "Calle Ayacucho 245" }]),
  "/api/v1/class-types": () => jsonResponse([]),
};

async function openBrowse(bookingWindowDays: number | (() => number)) {
  const base = routeFetcher(routes);
  const days = () =>
    typeof bookingWindowDays === "number" ? bookingWindowDays : bookingWindowDays();
  const fetcher = ((input: RequestInfo | URL, init?: RequestInit) =>
    String(input) === "/api/v1/studio-rules"
      ? Promise.resolve(jsonResponse({ ...studioRules, bookingWindowDays: days() }))
      : base(input, init)) as typeof globalThis.fetch;
  const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
  await waitFor(() => expect(screen.getByRole("tab", { name: /^Reservar$/ })).toBeOnTheScreen(), {
    timeout: 10_000,
  });
  await fireEvent.press(screen.getByRole("tab", { name: /^Reservar$/ }));
  await waitFor(() => expect(screen.getByTestId("browse-day-strip")).toBeOnTheScreen());
  return screen;
}

// FIX-026: the strip reads the Studio Rule's booking window, counting today,
// instead of a fixed week.
describe("Client Reservar booking window (FIX-026)", () => {
  afterEach(async () => {
    jest.restoreAllMocks();
    focusManager.setFocused(undefined);
    await cleanup();
    clearMobileQueryCache();
  });

  it("offers only the days the booking window allows", async () => {
    const screen = await openBrowse(3);
    const dates = upcomingCivilDates(boliviaCivilDate(new Date()), 4);

    await waitFor(() =>
      expect(screen.queryByTestId(`browse-day-${dates[3]}`)).not.toBeOnTheScreen(),
    );
    const strip = within(screen.getByTestId("browse-day-strip"));
    expect(strip.getAllByRole("button")).toHaveLength(3);
    expect(screen.getByTestId(`browse-day-${dates[2]}`)).toBeOnTheScreen();
  });

  it("offers seven days and no «Otra» for a week-long window", async () => {
    const screen = await openBrowse(7);
    const dates = upcomingCivilDates(boliviaCivilDate(new Date()), 7);

    await waitFor(() => expect(screen.getByTestId(`browse-day-${dates[6]}`)).toBeOnTheScreen());
    expect(screen.queryByTestId("browse-day-other")).not.toBeOnTheScreen();
  });

  // FIX-031 (follow-up 234, C03d): a wider window keeps today and five days
  // on the strip and reaches the rest through «Otra».
  it("reaches the later days of a wider window through «Otra»", async () => {
    const screen = await openBrowse(14);
    const dates = upcomingCivilDates(boliviaCivilDate(new Date()), 14);

    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Elegir otra fecha, hasta 14 días" }),
      ).toBeOnTheScreen(),
    );
    expect(screen.getByTestId(`browse-day-${dates[5]}`)).toBeOnTheScreen();
    expect(screen.queryByTestId(`browse-day-${dates[6]}`)).not.toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId("browse-day-other"));
    await waitFor(() => expect(screen.getByText("Elige otra fecha")).toBeOnTheScreen());
    expect(screen.getByTestId(`browse-other-${dates[6]}`)).toBeOnTheScreen();
    // Audit CB-04 (C03d): the shared grabber, 28 pt corners, the day number in Lora 18.
    expect(screen.getByTestId("sheet-grabber")).toHaveStyle({ backgroundColor: "#D8C9BB" });
    expect(screen.getByTestId("other-date-sheet")).toHaveStyle({
      borderTopLeftRadius: 28,
      paddingHorizontal: 16,
      paddingTop: 12,
    });
    // Design principles §2: the X closes it, no «Cerrar» link in the body.
    expect(screen.getByRole("button", { name: "Cerrar" })).toBeOnTheScreen();
    expect(screen.queryByText("Cerrar")).toBeNull();
    expect(within(screen.getByTestId(`browse-other-${dates[6]}`)).getByText(/^\d+$/)).toHaveStyle({
      fontFamily: "FiraSans_600SemiBold",
      fontSize: 17,
    });
    expect(screen.getByTestId(`browse-other-${dates[13]}`)).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId(`browse-other-${dates[10]}`));

    await waitFor(() =>
      expect(screen.getByTestId("browse-day-other")).toHaveProp("accessibilityState", {
        selected: true,
      }),
    );
    expect(screen.queryByText("Elige otra fecha")).not.toBeOnTheScreen();
  });

  it("goes back to today when the window turns out shorter than the chosen day", async () => {
    let days = 7;
    const screen = await openBrowse(() => days);
    const [today, , , , , sixthDay] = upcomingCivilDates(boliviaCivilDate(new Date()), 6);

    await fireEvent.press(screen.getByTestId(`browse-day-${sixthDay}`));
    // Back in the app later, the rules are read again.
    days = 3;
    const later = Date.now() + 2 * 60_000;
    jest.spyOn(Date, "now").mockReturnValue(later);
    await act(() => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
    });

    await waitFor(() =>
      expect(screen.queryByTestId(`browse-day-${sixthDay}`)).not.toBeOnTheScreen(),
    );
    expect(screen.getByTestId(`browse-day-${today}`)).toHaveProp("accessibilityState", {
      selected: true,
    });
  });
});
