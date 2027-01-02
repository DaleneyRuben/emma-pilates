import { act, cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { boliviaCivilDate, civilDateRange, clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import {
  active,
  at,
  baseRoutes,
  facts,
  hour,
  insideWindow,
  openMyBookings,
} from "./my-bookings-fixtures";

jest.setTimeout(20_000);

const minute = 60_000;
// Noon in Bolivia, so her class and the other ones stay on the same day.
const noon = new Date(`${boliviaCivilDate(new Date())}T16:00:00.000Z`);

const todaysNote = "Faltan menos de 2 h 30: se descuenta de tu plan.";
const offerNote =
  "Faltan menos de 2 h 30: si cancelas, se descuenta de tu plan. Si la pasas a otra hora de hoy, no la pierdes.";

const other = (id: string, startsIn: number, availableSeats = 8) => ({
  id,
  branchId: "branch-centro",
  classTypeId: "class-reformer",
  trainerStaffMemberId: "trainer-1",
  classTypeName: "Reformer Pilates",
  trainerName: "Emma Vargas",
  ...facts(at(startsIn)),
  capacity: 12,
  bookedCount: 12 - availableSeats,
  availableSeats,
  waitlistCount: 0,
});

// Idea 14 (owner, 2026-12-23): before she loses the class, the late-cancel
// sheet offers another hour of the same day, when the server would take it.
describe("The late-cancel sheet with other classes that day", () => {
  beforeEach(() => {
    jest.useFakeTimers({ advanceTimers: true, now: noon });
  });

  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.useRealTimers();
  });

  async function openLateSheet({
    alternatives,
    fromReservar = false,
    others = [],
    routes = {},
    soon = {},
    view = active,
  }: {
    alternatives: () => Response;
    fromReservar?: boolean;
    others?: unknown[];
    routes?: Parameters<typeof openMyBookings>[0];
    soon?: object;
    view?: object;
  }) {
    const mine = { ...insideWindow, ...facts(at(hour)), subscriptionId: "subscription-1", ...soon };
    const { from, until } = civilDateRange(boliviaCivilDate(new Date()));
    const asked = jest.fn(alternatives);
    const screen = await openMyBookings({
      ...baseRoutes(() => [mine, ...others]),
      "/api/v1/clients/current/subscription": () => jsonResponse(view),
      "/api/v1/branches": () =>
        jsonResponse([{ id: "branch-centro", name: "Centro", address: "Calle 1" }]),
      [`/api/v1/sessions?branchId=branch-centro&from=${encodeURIComponent(from)}&until=${encodeURIComponent(until)}&limit=100`]:
        asked,
      "/api/v1/sessions/session-soon": () =>
        jsonResponse({
          id: "session-soon",
          branch: { id: "branch-urubo", name: "Urubó", address: "Av. Principal 1" },
          classType: {
            id: "class-mat",
            name: "Mat Pilates",
            description: "Fortalece el centro.",
            durationMinutes: 50,
          },
          trainerName: "Daniela Ortiz",
          startsAt: mine.startsAt,
          endsAt: mine.endsAt,
          capacity: 12,
          bookedCount: 6,
          availableSeats: 6,
          waitlistCount: 0,
          yourBooking: {
            relation: "this_class",
            bookingId: "booking-soon",
            classTypeName: "Mat Pilates",
            startsAt: mine.startsAt,
            endsAt: mine.endsAt,
          },
        }),
      ...routes,
    });
    if (fromReservar) {
      await fireEvent.press(screen.getByRole("tab", { name: /^Reservar$/ }));
      await fireEvent.press(await screen.findByRole("button", { name: /^Mat Pilates 13:00/ }));
      const footer = within(await screen.findByTestId("session-footer"));
      await fireEvent.press(await footer.findByRole("button", { name: "Cancelar reserva" }));
    } else {
      const hero = within(await screen.findByTestId("bookings-next-class"));
      await fireEvent.press(await hero.findByRole("button", { name: "Cancelar reserva" }));
    }
    const sheet = within(await screen.findByTestId("session-late-cancel-sheet"));
    return { asked, screen, sheet };
  }

  /** The sheet as it was, once the day's classes were read (or never asked for). */
  async function expectTodaysSheet({ sheet }: Awaited<ReturnType<typeof openLateSheet>>) {
    // Timers are real here (package.json), so this waits for real, inside act:
    // the tab bar settles 32 ms after its last change, on a slow machine now.
    await act(async () => new Promise((done) => setTimeout(done, 100)));
    expect(await sheet.findByText(todaysNote)).toBeOnTheScreen();
    expect(sheet.queryByRole("button", { name: "Ver otras clases de hoy" })).toBeNull();
    expect(
      sheet.getByRole("button", { name: "Sí, cancelar y descontar la clase" }),
    ).toBeOnTheScreen();
  }

  it("offers the other classes first and keeps the late cancel under them", async () => {
    const cancelled = jest.fn();
    const { screen, sheet } = await openLateSheet({
      alternatives: () => jsonResponse([other("session-alt", 3 * hour)]),
      routes: {
        "DELETE /api/v1/bookings/booking-soon": () => {
          cancelled();
          return new Response(null, { status: 204 });
        },
      },
    });

    // Idea 18: the class under the sheet says what a cancel costs.
    expect(
      await screen.findByText("Si cancelas, se descuenta la clase", {
        includeHiddenElements: true,
      }),
    ).toBeTruthy();
    const move = await sheet.findByRole("button", { name: "Ver otras clases de hoy" });
    expect(move).toHaveStyle({ backgroundColor: "#93615D" });
    expect(sheet.getByText(offerNote)).toBeOnTheScreen();
    expect(sheet.queryByText(todaysNote)).toBeNull();
    expect(
      sheet.getAllByRole("button").map((button) => button.props.accessibilityLabel as string),
    ).toEqual(["Ver otras clases de hoy", "Sí, cancelar y descontar la clase", "Cerrar"]);

    await fireEvent.press(sheet.getByRole("button", { name: "Sí, cancelar y descontar la clase" }));
    await waitFor(() => expect(cancelled).toHaveBeenCalledTimes(1));
  });

  it("opens Cambiar clase, comes back to the class, and leaves the sheet closed", async () => {
    const { screen, sheet } = await openLateSheet({
      alternatives: () => jsonResponse([other("session-alt", 3 * hour)]),
    });

    await fireEvent.press(await sheet.findByRole("button", { name: "Ver otras clases de hoy" }));

    expect(await screen.findByText("Otras clases de hoy")).toBeOnTheScreen();
    const current = within(screen.getByTestId("reschedule-current"));
    expect(current.getByText(/^Hoy · /)).toBeOnTheScreen();
    expect(current.getByText("Daniela Ortiz · 50 min")).toBeOnTheScreen();
    expect(screen.queryByTestId("session-late-cancel-sheet")).toBeNull();

    // Idea 14 (audit 1-78): the arrow says «Volver», read once.
    expect(screen.getByText("Volver")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Volver" }));
    await waitFor(() => expect(screen.queryByTestId("reschedule-current")).toBeNull());
    expect(screen.getByText("Sobre la clase")).toBeOnTheScreen();
    expect(screen.queryByTestId("session-late-cancel-sheet")).toBeNull();
  });

  /** «Confirmar cambio» for the 15:00 class, with what the server was asked. */
  async function confirmMove(screen: Awaited<ReturnType<typeof openLateSheet>>["screen"]) {
    await fireEvent.press(await screen.findByRole("button", { name: /^Reformer Pilates 15:00/ }));
    await fireEvent.press(screen.getByRole("button", { name: "Confirmar cambio" }));
    expect(await screen.findByText("Clase cambiada")).toBeOnTheScreen();
    expect(screen.queryByTestId("reschedule-current")).toBeNull();
  }

  const movedRoute = (moved: jest.Mock) => ({
    "/api/v1/bookings/booking-soon/reschedule": (init?: RequestInit) => {
      moved(JSON.parse(init?.body as string));
      return jsonResponse({ id: "booking-new", subscriptionId: "subscription-1" }, 201);
    },
  });

  it("moves the class and ends in Mis reservas", async () => {
    const moved = jest.fn();
    const { screen, sheet } = await openLateSheet({
      alternatives: () => jsonResponse([other("session-alt", 3 * hour)]),
      routes: movedRoute(moved),
    });
    await fireEvent.press(await sheet.findByRole("button", { name: "Ver otras clases de hoy" }));

    await confirmMove(screen);

    expect(moved).toHaveBeenCalledWith({ targetSessionId: "session-alt" });
    expect(screen.queryByText("Sobre la clase")).toBeNull();
  });

  it("moves a class opened from Reservar and leaves that tab on its list", async () => {
    const moved = jest.fn();
    const own = { ...other("session-soon", hour), classTypeName: "Mat Pilates" };
    const { screen, sheet } = await openLateSheet({
      alternatives: () => jsonResponse([own, other("session-alt", 3 * hour)]),
      fromReservar: true,
      routes: {
        ...movedRoute(moved),
        "/api/v1/class-types": () =>
          jsonResponse([{ id: "class-reformer", name: "Reformer Pilates", description: "" }]),
      },
    });
    await fireEvent.press(await sheet.findByRole("button", { name: "Ver otras clases de hoy" }));

    await confirmMove(screen);

    expect(moved).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("bookings-header")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("tab", { name: /^Reservar$/ }));
    expect(await screen.findByTestId("browse-header")).toBeOnTheScreen();
    expect(screen.queryByText("Sobre la clase")).toBeNull();
  });

  it("keeps today's sheet when no class of the day has a place", async () => {
    const opened = await openLateSheet({
      alternatives: () => jsonResponse([other("session-full", 3 * hour, 0)]),
    });
    await expectTodaysSheet(opened);
    expect(opened.asked).toHaveBeenCalled();
  });

  it("keeps today's sheet when the day's classes do not load", async () => {
    const opened = await openLateSheet({
      alternatives: () => {
        throw new TypeError("Network request failed");
      },
    });
    await expectTodaysSheet(opened);
  });

  // The server refuses a class that shares a minute with any booking of hers,
  // the one she is moving included (booking_overlap).
  it("keeps today's sheet when the only class overlaps the one she is leaving", async () => {
    const opened = await openLateSheet({
      alternatives: () => jsonResponse([other("session-half-hour", hour + 30 * minute)]),
    });
    await expectTodaysSheet(opened);
  });

  it("keeps today's sheet when the only class overlaps another booking of hers", async () => {
    const opened = await openLateSheet({
      alternatives: () => jsonResponse([other("session-alt", 3 * hour)]),
      others: [
        {
          ...insideWindow,
          bookingId: "booking-later",
          sessionId: "session-later",
          ...facts(at(3 * hour + 30 * minute)),
        },
      ],
    });
    await expectTodaysSheet(opened);
  });

  // The server refuses any move while a payment holds the plan (booking ADR-0015).
  it("never asks for other classes while her plan is on hold", async () => {
    const opened = await openLateSheet({
      alternatives: () => jsonResponse([other("session-alt", 3 * hour)]),
      view: { ...active, pause: { state: "awaiting_receipt", paymentId: "payment-1" } },
    });
    await expectTodaysSheet(opened);
    expect(opened.asked).not.toHaveBeenCalled();
  });

  // Owner, 2026-12-23: a guest keeps her sheet, also when a plan now covers the day.
  it("never offers to move a class her Guest Pass paid for", async () => {
    const opened = await openLateSheet({
      alternatives: () => jsonResponse([other("session-alt", 3 * hour)]),
      soon: { subscriptionId: "subscription-guest" },
    });
    await expectTodaysSheet(opened);
  });
});
