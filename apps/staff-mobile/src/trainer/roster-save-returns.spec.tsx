import { cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache, deviceStorage } from "@pilates/mobile-core";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import { preClassMarksKey } from "./pre-class-marks";

jest.setTimeout(20_000);

const minute = 60_000;
const bookings = [
  { bookingId: "booking-1", clientName: "Lucía Fernández", classNumber: 12 },
  { bookingId: "booking-2", clientName: "Elena Prueba", classNumber: 1 },
];

// A class that started ten minutes ago, so the roster takes attendance.
async function openRoster(saveStatus: number, change?: () => typeof bookings) {
  let current = bookings;
  const session = {
    bookedCount: bookings.length,
    branchName: "Achumani",
    capacity: 8,
    classTypeName: "Mat Pilates",
    startsAt: new Date(Date.now() - 10 * minute).toISOString(),
    endsAt: new Date(Date.now() + 50 * minute).toISOString(),
    sessionId: "session-1",
  };
  const fetcher = routeFetcher({
    "/api/v1/trainer/sessions": () => jsonResponse([session]),
    "/api/v1/trainer/sessions/session-1/roster": () =>
      jsonResponse({ ...session, bookings: current }),
    "POST /api/v1/sessions/session-1/attendance": () => {
      if (change !== undefined && current === bookings) {
        current = change();
        return jsonResponse({ code: "attendance_roster_incomplete", status: 409 }, 409);
      }
      return saveStatus === 201
        ? new Response(null, { status: 201 })
        : jsonResponse({ code: "service_unavailable" }, saveStatus);
    },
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
  await fireEvent.press(
    await screen.findByRole(/^(button|link)$/, { name: /^(Próxima[^:]*: )?Mat Pilates,/ }),
  );
  await screen.findByTestId("roster-block");
  await fireEvent.press(screen.getByRole("button", { name: "Lucía Fernández: Asistió" }));
  await fireEvent.press(screen.getByRole("button", { name: "Elena Prueba: Faltó" }));
  await fireEvent.press(screen.getByRole("button", { name: "Guardar asistencia" }));
  return screen;
}

// Owner, 2026-11-28: once attendance is saved the roster has done its job, so
// the Trainer is back on her Agenda with «Asistencia guardada»; a failed save
// keeps her on the roster with her marks.
describe("saving the Trainer's attendance", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    // Unsaved marks live on the device (decision 1.2b): each case starts clean.
    await deviceStorage.setItem(preClassMarksKey, "{}");
  });

  it("goes back to the Agenda and says it was saved there", async () => {
    const screen = await openRoster(201);

    await waitFor(() => expect(screen.queryByTestId("roster-block")).toBeNull());
    expect(screen.getByText("Asistencia guardada")).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "Hoy" })).toBeOnTheScreen();
  });

  // Audit V06-4: a late cancellation left the roster unable to save, unexplained.
  it("reads the list again when someone cancelled, and saves on the next tap", async () => {
    const screen = await openRoster(201, () => bookings.slice(1));

    expect(
      await screen.findByText("La lista cambió. Revísala y guarda otra vez."),
    ).toBeOnTheScreen();
    expect(screen.queryByText("No pudimos guardar la asistencia.")).toBeNull();
    expect(screen.queryByText("Lucía Fernández")).toBeNull();
    expect(screen.getByRole("button", { name: "Elena Prueba: Faltó" })).toBeSelected();

    await fireEvent.press(screen.getByRole("button", { name: "Guardar asistencia" }));
    expect(await screen.findByText("Asistencia guardada")).toBeOnTheScreen();
  });

  it("asks for the mark of someone who booked meanwhile", async () => {
    const added = { bookingId: "booking-3", clientName: "Rosa Nueva", classNumber: 2 };
    const screen = await openRoster(201, () => [...bookings, added]);

    expect(await screen.findByText("Rosa Nueva")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Lucía Fernández: Asistió" })).toBeSelected();
    expect(screen.getByRole("button", { name: "Guardar asistencia" })).toBeDisabled();
  });

  it("stays on the roster with the error and keeps the marks when saving fails", async () => {
    const screen = await openRoster(503);

    // E-I06b (tester Android A2): the ruled kit aviso, its words in Destructivo
    // and announced as an alert, as the other round 2 errors.
    const error = await screen.findByText("No pudimos guardar la asistencia.");
    expect(error).toHaveStyle({ color: "#A04640", fontSize: 16 });
    expect(error).toHaveProp("accessibilityRole", "alert");
    expect(screen.getByTestId("roster-block")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Lucía Fernández: Asistió" })).toBeSelected();
    expect(screen.getByRole("button", { name: "Elena Prueba: Faltó" })).toBeSelected();
    expect(screen.queryByText("Asistencia guardada")).toBeNull();
  });
});
