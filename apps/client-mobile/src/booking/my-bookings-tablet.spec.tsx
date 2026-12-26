import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { boliviaCivilDate, civilDateRange, clearMobileQueryCache } from "@pilates/mobile-core";
import { Dimensions, StyleSheet } from "react-native";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(20_000);

const hidden = { includeHiddenElements: true };
const profile = {
  id: "client-1",
  name: "Lucía Fernández",
  email: "lucia@example.com",
  phone: null,
  referralCode: "REF-LUCIA",
};
const active = {
  status: "active",
  subscription: {
    id: "subscription-1",
    planName: "Paquete de 8 clases",
    originalClassAllowance: 8,
    remainingClassAllowance: 5,
    startsOn: "2026-09-11",
    endsOn: "2026-10-11",
  },
};
const hour = 60 * 60 * 1_000;
const facts = (startsAt: Date) => ({
  startsAt: startsAt.toISOString(),
  endsAt: new Date(startsAt.getTime() + 50 * 60 * 1_000).toISOString(),
});
const booking = (id: string, startsIn: number) => ({
  kind: "booking",
  bookingId: id,
  sessionId: `session-${id}`,
  classTypeName: "Mat Pilates",
  trainerName: "Daniela Ortiz",
  branchName: "Urubó",
  ...facts(new Date(Date.now() + startsIn)),
});
// Inside the Cancellation Window, so it offers «Reprogramar».
const soon = booking("booking-soon", hour);
const alternative = {
  id: "session-alt",
  branchId: "branch-centro",
  classTypeId: "class-reformer",
  trainerStaffMemberId: "trainer-1",
  classTypeName: "Reformer Pilates",
  trainerName: "Emma Vargas",
  ...facts(new Date(Date.now() + 3 * hour)),
  capacity: 12,
  bookedCount: 4,
  availableSeats: 8,
  waitlistCount: 0,
};
const history = ["2026-09-07", "2026-09-05", "2026-09-03", "2026-09-01"].map((day, index) => ({
  bookingId: `past-${index}`,
  sessionId: `past-session-${index}`,
  classTypeName: "Reformer Pilates",
  trainerName: "Emma Vargas",
  trainerPhoto: null,
  branchName: "Centro",
  startsAt: `${day}T13:00:00.000Z`,
  endsAt: `${day}T13:50:00.000Z`,
  // Item 11: the second class is one she missed.
  outcome: index === 2 ? "absent" : "attended",
}));

function windowWidth(width: number) {
  jest.spyOn(Dimensions, "get").mockReturnValue({ fontScale: 1, height: 1194, scale: 2, width });
}

async function openMyBookings() {
  const { from, until } = civilDateRange(boliviaCivilDate(new Date(soon.startsAt)));
  const fetcher = routeFetcher({
    "/api/v1/clients/current": () => jsonResponse(profile),
    "/api/v1/clients/current/subscription": () => jsonResponse(active),
    "/api/v1/bookings": () =>
      jsonResponse([soon, booking("booking-2", 30 * hour), booking("booking-3", 54 * hour)]),
    "/api/v1/bookings/history?includeAbsences=true": () => jsonResponse(history),
    "/api/v1/branches": () =>
      jsonResponse([{ id: "branch-centro", name: "Centro", address: "Calle 1" }]),
    [`/api/v1/sessions?branchId=branch-centro&from=${encodeURIComponent(from)}&until=${encodeURIComponent(until)}&limit=100`]:
      () => jsonResponse([alternative]),
  });
  const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
  await waitFor(() => expect(screen.getByTestId("tab-bookings", hidden)).toBeOnTheScreen(), {
    timeout: 10_000,
  });
  await fireEvent.press(screen.getByTestId("tab-bookings", hidden));
  await waitFor(() => expect(screen.getByTestId("bookings-next-class")).toBeOnTheScreen());
  return screen;
}

// Follow-up 289 (05T, 06T, 07T): on a tablet the Próximas/Historial switch
// sits at the end of the title's row, the bookings and the past classes go
// two to a row, and Reprogramar puts the booking beside today's classes.
describe("Mis reservas on a tablet", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  // Redesign 05T (decision 6): Próximas and Historial side by side, no selector.
  it("puts the bookings beside the history, without the selector", async () => {
    windowWidth(834);
    const screen = await openMyBookings();

    expect(screen.queryByRole("tab", { name: "Próximas" })).toBeNull();
    expect(
      within(screen.getByTestId("tablet-columns-left")).getByTestId("bookings-next-class"),
    ).toBeOnTheScreen();
    await waitFor(() =>
      expect(
        within(screen.getByTestId("tablet-columns-right")).getAllByTestId("recent-class-row"),
      ).not.toHaveLength(0),
    );
    // Decision 6: the following bookings are rows of one card that open their detail.
    const later = within(screen.getByTestId("bookings-later"));
    expect(later.queryByTestId("bookings-next-class")).toBeNull();
    expect(later.queryAllByRole("button", { name: "Cancelar reserva" })).toHaveLength(0);
    // Follow-up 378: its own scroll, not a shared one.
    expect(screen.getByTestId("bookings-scroll")).toHaveProp("showsVerticalScrollIndicator", false);
    expect(
      StyleSheet.flatten(screen.getByTestId("bookings-scroll").props.contentContainerStyle),
    ).toMatchObject({ gap: 12 });
  });

  // 05T: her last classes as compact rows with «Asististe», then the link.
  it("shows her last three classes with «Asististe» beside the bookings", async () => {
    windowWidth(834);
    const screen = await openMyBookings();

    const column = within(screen.getByTestId("tablet-columns-right"));
    await waitFor(() => expect(column.getAllByTestId("recent-class-row")).toHaveLength(3));
    expect(column.getAllByText("Asististe")).toHaveLength(2);
    // Item 11: a class she missed says so, its disc muted.
    const missed = column.getAllByTestId("recent-class-row")[2];
    expect(within(missed).getByText("No asististe")).toBeOnTheScreen();
    expect(within(missed).getByTestId("class-thumb")).toHaveStyle({ opacity: 0.45 });
    expect(missed.props.accessibilityLabel).toMatch(/No asististe$/);
    expect(column.getByText("sáb 5 sept · 09:00")).toBeOnTheScreen();
    expect(column.queryByText("mar 1 sept · 09:00")).toBeNull();
    expect(column.getAllByText("Emma Vargas · Centro")).toHaveLength(3);
    expect(column.queryByTestId("class-history-summary")).toBeNull();
    expect(column.queryByTestId("class-history-row")).toBeNull();
  });

  // 07T: «Ver todo el historial» opens the whole list, cards two to a row.
  it("opens the whole history from «Ver todo el historial»", async () => {
    windowWidth(834);
    const screen = await openMyBookings();

    await fireEvent.press(await screen.findByRole("button", { name: "Ver todo el historial" }));

    await waitFor(() =>
      expect(screen.getByRole("header", { name: "Historial" })).toBeOnTheScreen(),
    );
    expect(screen.getByTestId("class-history-summary")).toBeOnTheScreen();
    expect(screen.getByTestId("class-history-grid")).toHaveStyle({ gap: 12 });
    const rows = screen.getAllByTestId("class-history-row");
    expect(rows).toHaveLength(4);
    expect(rows[0]).toHaveStyle({ backgroundColor: "#FFFDFA", borderRadius: 20 });
    await fireEvent.press(screen.getByRole("button", { name: /Mis reservas/ }));
    await waitFor(() => expect(screen.getByTestId("bookings-next-class")).toBeOnTheScreen());
  });

  it("puts the booking beside today's other classes in Reprogramar", async () => {
    windowWidth(834);
    const screen = await openMyBookings();

    await fireEvent.press(screen.getByRole("button", { name: "Reprogramar" }));
    await waitFor(() => expect(screen.getByText("Otras clases de hoy")).toBeOnTheScreen());
    expect(screen.getByTestId("tablet-columns-left")).toHaveStyle({ width: 300 });
    expect(
      within(screen.getByTestId("tablet-columns-left")).getByText("Tu reserva actual"),
    ).toBeOnTheScreen();
    expect(
      within(screen.getByTestId("tablet-columns-right")).getByText("Otras clases de hoy"),
    ).toBeOnTheScreen();
    // Audit CD-10 (06T): the note and the button sit under both columns, in
    // their own centred 480 pt column.
    expect(
      within(screen.getByTestId("tablet-columns")).queryByTestId("reschedule-confirm"),
    ).toBeNull();
    const footer = screen.getByTestId("reschedule-footer-column");
    expect(footer).toHaveStyle({ alignSelf: "center", maxWidth: 480 });
    expect(within(footer).getByTestId("reschedule-confirm")).toBeOnTheScreen();
  });

  it("keeps the phone's band, list and Reprogramar under 768 pt", async () => {
    windowWidth(390);
    const screen = await openMyBookings();

    expect(screen.queryByTestId("bookings-band-tabs")).toBeNull();
    expect(screen.queryByTestId("recent-class-history")).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Reprogramar" }));
    await waitFor(() => expect(screen.getByText("Otras clases de hoy")).toBeOnTheScreen());
    expect(screen.queryByTestId("tablet-columns")).toBeNull();
    expect(screen.queryByTestId("tablet-column")).toBeNull();
  });
});
