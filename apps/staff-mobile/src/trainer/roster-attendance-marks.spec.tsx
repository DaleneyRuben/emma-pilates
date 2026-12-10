import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache, deviceStorage } from "@pilates/mobile-core";
import { Dimensions } from "react-native";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import { trainerRosterBooking } from "../test-support/usability-fixtures";
import { preClassMarksKey } from "./pre-class-marks";

jest.setTimeout(20_000);

const minute = 60_000;

const bookings = [
  trainerRosterBooking({ bookingId: "booking-1", clientName: "Lucía Fernández", classNumber: 12 }),
  trainerRosterBooking({ bookingId: "booking-2", clientName: "Valeria Quiroga", classNumber: 1 }),
  trainerRosterBooking({ bookingId: "booking-3", clientName: "Isabel Arce", classNumber: 3 }),
];

// A class `offset` minutes from now that lasts an hour.
async function openRoster(offset: number, roster: unknown[] = bookings) {
  const startsAt = new Date(Date.now() + offset * minute).toISOString();
  const endsAt = new Date(Date.now() + (offset + 60) * minute).toISOString();
  const session = {
    bookedCount: roster.length,
    branchName: "Achumani",
    capacity: 8,
    classTypeName: "Mat Pilates",
    endsAt,
    sessionId: "session-1",
    startsAt,
  };
  const fetcher = routeFetcher({
    "/api/v1/trainer/sessions": () => jsonResponse([session]),
    "/api/v1/trainer/sessions/session-1/roster": () =>
      jsonResponse({ ...session, bookings: roster }),
    "POST /api/v1/sessions/session-1/attendance": () => new Response(null, { status: 201 }),
    "/api/v1/staff-members/current": () =>
      jsonResponse({
        id: "staff-1",
        name: "Daniela Rojas",
        email: "daniela@example.com",
        phone: null,
        role: "trainer",
        branches: [],
      }),
    "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
  });
  const screen = await render(<App runtime={createStaffRuntime(fetcher)} />);
  await openFromAgenda(screen);
  return { fetcher, screen };
}

async function openFromAgenda(screen: Awaited<ReturnType<typeof render>>) {
  await fireEvent.press(
    await screen.findByRole(/^(button|link)$/, { name: /^(Próxima[^:]*: )?Mat Pilates,/ }),
  );
  await screen.findByTestId("roster-block");
}

const choice = (screen: Awaited<ReturnType<typeof render>>, name: string) =>
  screen.getByRole("button", { name });

// Redesign round 2, E-I06, E-I07, E-I16, E-I16aT, E-I09a.
describe("Trainer attendance marks", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    await deviceStorage.setItem(preClassMarksKey, "{}");
  });

  it("marks only the unmarked Clients with «Marcar a todas: asistió», then hides it", async () => {
    const { fetcher, screen } = await openRoster(-10, [
      bookings[0],
      { ...bookings[1], attendanceOutcome: "no_show" },
      bookings[2],
    ]);

    const markAll = screen.getByRole("button", { name: "Marcar a todas: asistió" });
    // Board E-I06: an outline pill on the left, 44 pt, above the list.
    expect(markAll).toHaveStyle({ alignSelf: "flex-start", borderWidth: 1, minHeight: 44 });
    await fireEvent.press(markAll);

    expect(choice(screen, "Lucía Fernández: Asistió")).toHaveProp("accessibilityState", {
      selected: true,
    });
    expect(choice(screen, "Valeria Quiroga: Faltó")).toHaveProp("accessibilityState", {
      selected: true,
    });
    expect(choice(screen, "Isabel Arce: Asistió")).toHaveProp("accessibilityState", {
      selected: true,
    });
    expect(screen.getByText("Marcadas 3 de 3")).toBeOnTheScreen();
    // E-I16aT: once all are marked the secondary is gone.
    expect(screen.queryByRole("button", { name: "Marcar a todas: asistió" })).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Guardar asistencia" }));
    await waitFor(() =>
      expect(fetcher).toHaveBeenCalledWith(
        "/api/v1/sessions/session-1/attendance",
        expect.objectContaining({
          body: JSON.stringify({
            outcomes: [
              { bookingId: "booking-1", outcome: "attended" },
              { bookingId: "booking-2", outcome: "no_show" },
              { bookingId: "booking-3", outcome: "attended" },
            ],
          }),
        }),
      ),
    );
  });

  it("starts the Clients the front desk saw arrive as «Asistió», editable", async () => {
    const { screen } = await openRoster(-90, [
      { ...bookings[0], arrived: true },
      { ...bookings[1], arrived: true, attendanceOutcome: "no_show" },
      bookings[2],
    ]);

    expect(screen.getByText("12.ª clase · llegó a recepción")).toBeOnTheScreen();
    expect(screen.getByText("Primera clase · llegó a recepción")).toBeOnTheScreen();
    expect(choice(screen, "Lucía Fernández: Asistió")).toHaveProp("accessibilityState", {
      selected: true,
    });
    // A saved outcome wins over the front desk's arrival.
    expect(choice(screen, "Valeria Quiroga: Faltó")).toHaveProp("accessibilityState", {
      selected: true,
    });
    expect(screen.getByText("Marcadas 2 de 3")).toBeOnTheScreen();

    await fireEvent.press(choice(screen, "Lucía Fernández: Faltó"));
    expect(choice(screen, "Lucía Fernández: Faltó")).toHaveProp("accessibilityState", {
      selected: true,
    });
  });

  // Owner decision 1.2b (E-I07T): marks made before the class survive leaving the screen.
  it("keeps the marks made before the class when the Trainer leaves and comes back", async () => {
    const { screen } = await openRoster(30);

    await fireEvent.press(screen.getByRole("button", { name: "Tomar asistencia" }));
    await fireEvent.press(choice(screen, "Lucía Fernández: Asistió"));
    await fireEvent.press(choice(screen, "Valeria Quiroga: Faltó"));
    await waitFor(async () =>
      expect(JSON.parse((await deviceStorage.getItem(preClassMarksKey)) ?? "{}")).toEqual({
        "session-1": { "booking-1": "attended", "booking-2": "no_show" },
      }),
    );
    await fireEvent.press(screen.getByTestId("back-bar"));
    await openFromAgenda(screen);

    // She comes back to attendance, with her marks.
    await waitFor(() =>
      expect(choice(screen, "Lucía Fernández: Asistió")).toHaveProp("accessibilityState", {
        selected: true,
      }),
    );
    expect(choice(screen, "Valeria Quiroga: Faltó")).toHaveProp("accessibilityState", {
      selected: true,
    });
    expect(screen.getByText("Marcadas 2 de 3")).toBeOnTheScreen();
  });

  it("forgets the stored marks once attendance is saved", async () => {
    await deviceStorage.setItem(
      preClassMarksKey,
      JSON.stringify({ "session-1": { "booking-1": "no_show" }, other: { b: "attended" } }),
    );
    const { fetcher, screen } = await openRoster(-10);

    await waitFor(() =>
      expect(choice(screen, "Lucía Fernández: Faltó")).toHaveProp("accessibilityState", {
        selected: true,
      }),
    );
    await fireEvent.press(screen.getByRole("button", { name: "Marcar a todas: asistió" }));
    await fireEvent.press(screen.getByRole("button", { name: "Guardar asistencia" }));

    await waitFor(() => expect(screen.getByText("Asistencia guardada")).toBeOnTheScreen());
    expect(fetcher).toHaveBeenCalledWith(
      "/api/v1/sessions/session-1/attendance",
      expect.objectContaining({
        body: JSON.stringify({
          outcomes: [
            { bookingId: "booking-1", outcome: "no_show" },
            { bookingId: "booking-2", outcome: "attended" },
            { bookingId: "booking-3", outcome: "attended" },
          ],
        }),
      }),
    );
    await waitFor(async () =>
      expect(JSON.parse((await deviceStorage.getItem(preClassMarksKey)) ?? "{}")).toEqual({
        other: { b: "attended" },
      }),
    );
  });

  // Board E-I09a: a finished class nobody booked keeps the fault link.
  it("keeps the fault link on a finished class with no bookings", async () => {
    const { screen } = await openRoster(-90, []);

    expect(screen.getByText("Marcadas 0 de 0")).toBeOnTheScreen();
    expect(screen.getByText("Sin reservas")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Marcar a todas: asistió" })).toBeNull();
    expect(screen.getByRole("button", { name: "Reportar una falla de equipo" })).toBeOnTheScreen();
  });

  // Board E-I01T con lista: beside Mi agenda, «Asistencia» titles the list over the secondary.
  it("titles the panel's attendance list above «Marcar a todas: asistió» on a tablet", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const { screen } = await openRoster(-10);

    const panel = within(screen.getByTestId("agenda-roster-panel"));
    expect(panel.getByRole("header", { name: "Asistencia" })).toBeOnTheScreen();
    expect(panel.getByRole("button", { name: "Marcar a todas: asistió" })).toBeOnTheScreen();
    expect(panel.getByRole("button", { name: "Guardar asistencia" })).toHaveProp(
      "accessibilityState",
      { busy: false, disabled: true },
    );
    expect(panel.queryByText(/^Faltan \d+ por marcar$/)).toBeNull();
    jest.restoreAllMocks();
  });
});
