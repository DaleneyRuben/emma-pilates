import { cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
import { formatListDate } from "@pilates/api-contracts";
import { clearMobileQueryCache, deviceStorage } from "@pilates/mobile-core";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import { preClassMarksKey } from "./pre-class-marks";

const session = {
  bookedCount: 0,
  branchName: "Centro",
  capacity: 8,
  classTypeName: "Reformer Pilates",
  endsAt: "2000-09-10T11:00:00.000Z",
  sessionId: "session-1",
  startsAt: "2000-09-10T10:00:00.000Z",
};

const staff = {
  id: "staff-1",
  name: "Emma Vargas",
  email: "emma.vargas@example.com",
  phone: null,
  role: "trainer",
  branches: [],
};

async function openRoster(
  bookings: unknown[],
  endsAt = session.endsAt,
  startsAt = session.startsAt,
) {
  const fetcher = routeFetcher({
    "/api/v1/trainer/sessions": () => jsonResponse([{ ...session, startsAt, endsAt }]),
    "/api/v1/trainer/sessions/session-1/roster": () =>
      jsonResponse({ ...session, startsAt, endsAt, bookings }),
    "/api/v1/staff-members/current": () => jsonResponse(staff),
    "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
  });
  const screen = await render(<App runtime={createStaffRuntime(fetcher)} />);
  // A class still to come is the agenda's hero (ClaseE, FIX-089); one already
  // started is a row of the class list.
  const opens = await waitFor(() =>
    screen.getByRole(/^(button|link)$/, { name: /^(Próxima[^:]*: )?Reformer Pilates,/ }),
  );
  await fireEvent.press(opens);
  return { fetcher, screen };
}

// UX-009: a past Session with no bookings draws the plain empty state and
// keeps «Guardar asistencia» disabled, because there is nothing to save.
describe("Trainer roster empty state (UX-009)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    // Unsaved marks live on the device (decision 1.2b): each case starts clean.
    await deviceStorage.setItem(preClassMarksKey, "{}");
  });

  it("draws the plain empty state and disables Guardar asistencia when nobody booked", async () => {
    const { fetcher, screen } = await openRoster([]);

    await waitFor(() => {
      expect(screen.getByText("Sin reservas")).toHaveStyle({
        fontFamily: "CrimsonPro_600SemiBold",
        fontSize: 24,
        textAlign: "center",
      });
    });
    // Redesign E-I09a: the title alone, no loose sentence under it.
    expect(screen.queryByText("No hay reservas para esta clase.")).toBeNull();
    expect(screen.getByTestId("empty-state-illustration")).toHaveStyle({ height: 148 });
    // 1.7.0: the empty block is flat on Marfil with a line above and below.
    expect(screen.getByText("Sin reservas").parent?.parent).toHaveStyle({
      backgroundColor: "transparent",
      borderColor: "#DABDB8",
      borderRadius: 0,
    });
    expect(screen.getByRole("button", { name: "Guardar asistencia" })).toHaveProp(
      "accessibilityState",
      { busy: false, disabled: true },
    );

    await fireEvent.press(screen.getByRole("button", { name: "Guardar asistencia" }));
    expect(fetcher).not.toHaveBeenCalledWith(
      "/api/v1/sessions/session-1/attendance",
      expect.anything(),
    );
  });

  it("keeps the roster and an enabled save when the past Session has bookings", async () => {
    const { screen } = await openRoster([
      { bookingId: "booking-1", clientName: "Ana Pérez", attendanceOutcome: "attended" },
    ]);

    await waitFor(() => {
      expect(screen.getByText("Ana Pérez")).toBeOnTheScreen();
    });
    expect(screen.queryByText("Sin reservas")).toBeNull();
    expect(screen.getByRole("button", { name: "Guardar asistencia" })).toHaveProp(
      "accessibilityState",
      { busy: false, disabled: false },
    );
  });

  // Redesign E-I09: an upcoming class nobody booked gives the day and branch, no places.
  it("gives an upcoming class with no bookings its day and branch only", async () => {
    const { screen } = await openRoster([], "2099-09-10T11:00:00.000Z", "2099-09-10T10:00:00.000Z");

    await waitFor(() => expect(screen.getByText("Sin reservas")).toBeOnTheScreen());
    expect(
      screen.getByText(`${formatListDate("2099-09-10T10:00:00.000Z")} · Centro`),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/\d+\/\d+ reservas/)).toBeNull();
    expect(screen.getByRole("header", { name: "Quién viene" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Tomar asistencia" })).toBeNull();
    expect(screen.getByRole("button", { name: "Reportar una falla de equipo" })).toBeOnTheScreen();
  });

  it("keeps an upcoming Session with bookings on who is coming and «Tomar asistencia»", async () => {
    const { screen } = await openRoster(
      [{ bookingId: "booking-1", clientName: "Ana Pérez" }],
      "2099-09-10T11:00:00.000Z",
      "2099-09-10T10:00:00.000Z",
    );

    await waitFor(() => {
      expect(screen.getByText("Ana Pérez")).toBeOnTheScreen();
    });
    expect(screen.getByRole("button", { name: "Tomar asistencia" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Guardar asistencia" })).toBeNull();
    expect(screen.queryByText("Sin reservas")).toBeNull();
  });

  // Owner, 2026-11-03: attendance opens when the class starts.
  it("lets the Trainer mark attendance while the class is on", async () => {
    const startsAt = new Date(Date.now() - 10 * 60_000).toISOString();
    const endsAt = new Date(Date.now() + 40 * 60_000).toISOString();
    const { screen } = await openRoster(
      [{ bookingId: "booking-1", clientName: "Ana Pérez" }],
      endsAt,
      startsAt,
    );

    expect(await screen.findByRole("button", { name: "Guardar asistencia" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Tomar asistencia" })).toBeNull();
  });

  // A Trainer who opens the roster just before the class keeps it open: the
  // attendance controls appear at the start without leaving the screen.
  it("opens attendance at the start while the roster stays open", async () => {
    const startsAt = new Date(Date.now() + 1500).toISOString();
    const endsAt = new Date(Date.now() + 50 * 60_000).toISOString();
    const { screen } = await openRoster(
      [{ bookingId: "booking-1", clientName: "Ana Pérez" }],
      endsAt,
      startsAt,
    );

    expect(await screen.findByRole("button", { name: "Tomar asistencia" })).toBeOnTheScreen();
    expect(
      await screen.findByRole("button", { name: "Guardar asistencia" }, { timeout: 5000 }),
    ).toBeOnTheScreen();
  });
});
