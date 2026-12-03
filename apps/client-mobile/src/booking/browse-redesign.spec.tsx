import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import {
  addCivilDays,
  boliviaCivilDate,
  civilDateRange,
  clearMobileQueryCache,
  textVariants,
} from "@pilates/mobile-core";

import App from "../../App";
import { weekNoticeLine } from "./browse-week-notice";
import { createClientRuntime, jsonResponse, routeFetcher, studioRules } from "../test-support";

jest.setTimeout(20_000);

const hidden = { includeHiddenElements: true };

const active = {
  status: "active",
  subscription: {
    id: "subscription-1",
    planName: "Trimestral",
    originalClassAllowance: 36,
    remainingClassAllowance: 25,
    startsOn: "2026-09-11",
    endsOn: "2099-10-11",
  },
};
const classTypes = [
  { id: "class-reformer", name: "Reformer Pilates", description: "", durationMinutes: 50 },
  { id: "class-mat", name: "Mat Pilates", description: "", durationMinutes: 50 },
];
const today = boliviaCivilDate(new Date());
const { from, until } = civilDateRange(today);
const sessionsPath = `/api/v1/sessions?branchId=branch-centro&from=${encodeURIComponent(from)}&until=${encodeURIComponent(until)}&limit=100`;

const session = (id: string, hoursAhead: number, availableSeats: number, left: number | null) => {
  const startsAt = new Date(Date.now() + hoursAhead * 60 * 60_000);
  return {
    id,
    branchId: "branch-centro",
    classTypeId: "class-reformer",
    trainerStaffMemberId: "trainer-1",
    classTypeName: "Reformer Pilates",
    trainerName: "Emma Vargas",
    trainerPhoto: null,
    startsAt: startsAt.toISOString(),
    endsAt: new Date(startsAt.getTime() + 50 * 60_000).toISOString(),
    capacity: 12,
    bookedCount: 12 - availableSeats,
    availableSeats,
    waitlistCount: 0,
    classesLeftThisWeek: left,
  };
};

async function openBrowse(
  sessions: unknown[],
  windowDays = 7,
  subscription: unknown = active,
  bookings: unknown[] = [],
) {
  const screen = await render(
    <App
      runtime={createClientRuntime(
        routeFetcher({
          "/api/v1/clients/current": () =>
            jsonResponse({
              id: "client-1",
              name: "Carla Méndez",
              email: "carla@example.com",
              phone: null,
              referralCode: "REF-CARLA",
            }),
          "/api/v1/clients/current/subscription": () => jsonResponse(subscription),
          "/api/v1/branches": () =>
            jsonResponse([{ id: "branch-centro", name: "Centro", address: "Calle Ayacucho 245" }]),
          "/api/v1/class-types": () => jsonResponse(classTypes),
          "/api/v1/studio-rules": () =>
            jsonResponse({ ...studioRules, bookingWindowDays: windowDays }),
          [sessionsPath]: () => jsonResponse(sessions),
          "/api/v1/bookings": () => jsonResponse(bookings),
        }),
      )}
    />,
  );
  await waitFor(() => expect(screen.getByRole("tab", { name: /^Reservar$/ })).toBeOnTheScreen());
  await fireEvent.press(screen.getByRole("tab", { name: /^Reservar$/ }));
  await waitFor(() =>
    expect(screen.getAllByRole("button", { name: /^Reformer Pilates \d/ }).length).toBeGreaterThan(
      0,
    ),
  );
  return screen;
}

// FIX-082 (design audit 2026-11-18, Reservar option A): the weekly cap is
// said once above the days. FIX-089 (palette B, ClaseE): the classes are rows
// of one Crema card with a Rubor time box and the seats in bold Rosa profundo,
// «Quedan N» included; the chosen day and Class Type are Rosa profundo chips.
describe("Client Reservar, palette B", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("says the classes left this week once, on a quiet notice", async () => {
    const screen = await openBrowse([session("s-1", 1, 7, 3), session("s-2", 2, 8, 3)]);

    const notice = screen.getByTestId("browse-week-notice");
    expect(notice).toHaveStyle({ backgroundColor: "#FFFBFB" });
    expect(within(notice).getByText("Te quedan 3 clases esta semana")).toBeOnTheScreen();
    expect(screen.getAllByText(/clases esta semana/)).toHaveLength(1);
    expect(within(notice).getByTestId("glyph-calendar", hidden)).toHaveProp("stroke", "#93615D");
    // C03, C03f: a flat white strip (radius 14, 10/12) under the days, 14/600 words.
    expect(notice).toHaveStyle({ borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10 });
    expect(notice).not.toHaveStyle({ borderWidth: 1 });
    expect(within(notice).getByText("Te quedan 3 clases esta semana")).toHaveStyle({
      fontFamily: "WorkSans_600SemiBold",
      fontSize: 14,
    });
    expect(
      screen
        .getAllByTestId(/^browse-(day-strip|week-notice)$/)
        .map((node) => node.props.testID),
    ).toEqual(["browse-day-strip", "browse-week-notice"]);
  });

  it("says the week is used up instead of «0 clases»", async () => {
    const screen = await openBrowse([session("s-1", 1, 7, 0)]);

    expect(
      within(screen.getByTestId("browse-week-notice")).getByText(
        "Ya usaste tus clases de esta semana",
      ),
    ).toBeOnTheScreen();
  });

  // Test session (C04r): with an extra class left the week's classes being
  // used says nothing, as the class detail does; Reservar still books.
  it("leaves the used-week notice out while an extra class is left", async () => {
    const screen = await openBrowse([session("s-1", 1, 7, 0)], 7, {
      ...active,
      subscription: { ...active.subscription, extraClasses: 1 },
    });

    expect((await screen.findAllByText("Reformer Pilates")).length).toBeGreaterThan(0);
    expect(screen.queryByTestId("browse-week-notice")).toBeNull();
    expect(screen.queryByText(/Ya usaste tus clases/)).toBeNull();
  });

  // Review of FIX-082: the count is for the chosen day's week, so a later
  // week never reads as this one.
  it("names a later week as «esa semana»", () => {
    const monday = "2026-11-23";
    expect(weekNoticeLine(3, monday, "2026-11-18")).toBe("Esa semana te quedan 3 clases");
    expect(weekNoticeLine(1, monday, "2026-11-18")).toBe("Esa semana te queda 1 clase");
    expect(weekNoticeLine(0, monday, "2026-11-18")).toBe("Ya usaste tus clases de esa semana");
    expect(weekNoticeLine(3, "2026-11-22", "2026-11-18")).toBe("Te quedan 3 clases esta semana");
    expect(weekNoticeLine(null, monday, "2026-11-18")).toBeNull();
  });

  it("leaves the notice out without a weekly cap", async () => {
    const screen = await openBrowse([session("s-1", 1, 7, null)]);

    expect(screen.queryByTestId("browse-week-notice")).toBeNull();
  });

  it("draws the classes as rows of one card with bold seats, «Quedan N» included", async () => {
    const screen = await openBrowse([
      session("s-1", 1, 7, 3),
      session("s-2", 2, 2, 3),
      session("s-3", 3, 0, 3),
    ]);

    expect(screen.getByTestId("browse-session-group")).toHaveStyle({
      backgroundColor: "#FFFBFB",
      borderRadius: 20,
    });
    expect(screen.getAllByTestId("class-list-divider")).toHaveLength(2);
    const rows = screen
      .getAllByRole("button", { name: /^Reformer Pilates \d/ })
      .map((row) => within(row));
    expect(screen.queryByTestId("seat-pill")).toBeNull();
    // Owner decision 3: the free places in words, a label for a full class.
    const seats = { color: "#93615D", ...textVariants["compacto-600"] };
    expect(rows[0].getByText("7 lugares")).toHaveStyle(seats);
    expect(rows[1].getByText("2 lugares")).toHaveStyle(seats);
    expect(within(rows[2].getByTestId("exception-pill")).getByText("Llena")).toBeOnTheScreen();
    expect(rows[0].getByTestId("class-thumb")).toBeOnTheScreen();
    expect(rows[0].getByTestId("chevron", hidden)).toBeOnTheScreen();
  });

  // Owner decision 3 (2026-12-01): «1 lugar» as a solid label replaces «Queda 1 lugar».
  it("says the free places in words and labels the last one", async () => {
    const screen = await openBrowse([
      session("s-1", 1, 4, 3),
      session("s-2", 2, 3, 3),
      session("s-3", 3, 1, 3),
    ]);

    const rows = screen
      .getAllByRole("button", { name: /^Reformer Pilates \d/ })
      .map((row) => within(row));
    expect(rows[0].getByText("4 lugares")).toBeOnTheScreen();
    expect(rows[1].getByText("3 lugares")).toBeOnTheScreen();
    expect(rows[2].getByTestId("exception-pill")).toHaveStyle({ backgroundColor: "#93615D" });
    expect(rows[2].getByText("1 lugar")).toBeOnTheScreen();
    expect(rows[2].queryByText("Queda 1 lugar")).toBeNull();
  });

  // Owner decision 4 (2026-12-01): a dot under each day she has a booking on.
  it("puts a dot under the days she has a booking on", async () => {
    const tomorrow = addCivilDays(boliviaCivilDate(new Date()), 1);
    const screen = await openBrowse([session("s-1", 1, 7, 3)], 7, active, [
      {
        kind: "booking",
        bookingId: "b-1",
        sessionId: "s-9",
        branchId: "branch-centro",
        classTypeName: "Mat Pilates",
        trainerName: "Emma Vargas",
        branchName: "Centro",
        startsAt: `${tomorrow}T13:00:00.000Z`,
        endsAt: `${tomorrow}T13:50:00.000Z`,
      },
    ]);

    await waitFor(() => expect(screen.getByTestId(`browse-day-dot-${tomorrow}`)).toBeOnTheScreen());
    expect(screen.getByLabelText(/, tienes una reserva$/)).toBeOnTheScreen();
  });

  it("marks the chosen Class Type as a Rosa profundo chip", async () => {
    const screen = await openBrowse([session("s-1", 1, 7, 3)]);

    const strip = within(screen.getByTestId("browse-class-type-strip"));
    expect(strip.getByRole("button", { name: "Todas" })).toHaveStyle({
      backgroundColor: "#93615D",
      minHeight: 38,
    });
    expect(strip.getByText("Todas")).toHaveStyle({ color: "#FFFBFB" });
    expect(strip.getByRole("button", { name: "Mat Pilates" })).toHaveStyle({
      backgroundColor: "#FFFBFB",
      borderColor: "#CDA697",
      borderWidth: 1.5,
    });
    expect(strip.getByText("Mat Pilates")).toHaveStyle({ color: "#93615D" });
  });

  it("draws the days as white tiles in the band, the chosen one Rosa profundo", async () => {
    const screen = await openBrowse([session("s-1", 1, 7, 3)], 14);

    expect(screen.getByTestId("browse-header")).toHaveStyle({ backgroundColor: "transparent" });
    expect(
      within(screen.getByTestId("browse-header")).getByTestId("browse-day-strip"),
    ).toBeTruthy();
    expect(screen.getByTestId("browse-day-other")).toHaveStyle({
      backgroundColor: "#FFFBFB",
      borderRadius: 14,
    });
    expect(screen.getByText("Otra")).toHaveStyle({ color: "#93615D" });
    const chosen = screen.getByTestId(`browse-day-${addCivilDays(today, 0)}`);
    expect(chosen).toHaveStyle({ backgroundColor: "#93615D" });
    expect(within(chosen).getByText("Hoy")).toHaveStyle({ color: "#FFFBFB", fontSize: 12 });
  });
});
