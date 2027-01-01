import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import { formatListDate } from "@pilates/api-contracts";
import { boliviaCivilDate, civilDateRange, formatStartTime } from "@pilates/mobile-core";

import {
  at,
  baseRoutes,
  cancellable,
  facts,
  hour,
  insideWindow,
  openMyBookings,
  waitlisted,
} from "./my-bookings-fixtures";

jest.setTimeout(20_000);

describe("Client My Bookings", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("shows the three card states with their actions", async () => {
    const screen = await openMyBookings(baseRoutes(() => [insideWindow, cancellable, waitlisted]));

    await waitFor(() => {
      expect(screen.getByText("Reformer Pilates")).toBeOnTheScreen();
    });
    // Decision 6 (C05): a following booking is a row that opens its detail,
    // without links of its own; the next one and a waitlist place keep theirs.
    expect(screen.getByTestId("booking-row-booking-far")).toBeOnTheScreen();
    expect(screen.getByText(/ · faltan menos de 2 h 30$/)).toBeOnTheScreen();
    // M13 (ADR-0016): inside the window she may reschedule or still cancel.
    const hero = within(screen.getByTestId("bookings-next-class"));
    expect(hero.getByRole("button", { name: "Cambiar clase" })).toBeOnTheScreen();
    expect(hero.getByRole("button", { name: "Cancelar reserva" })).toBeOnTheScreen();
    expect(screen.getAllByRole("button", { name: "Cancelar reserva" })).toHaveLength(1);
    expect(screen.getByText("En lista de espera")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Salir de la lista de espera" })).toBeOnTheScreen();
    // Walkthrough n.º 8: Próximas | Historial replaces «Ver historial».
    expect(screen.queryByRole("button", { name: "Ver historial" })).toBeNull();
    expect(screen.getByRole("tab", { name: "Próximas" })).toBeSelected();
    expect(screen.getByRole("tab", { name: "Historial" })).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "Mis reservas" })).toBeOnTheScreen();
  });

  // C05l2: a waitlist place is a row of «Después», in date order with the
  // bookings; a following booking inside the window keeps «Cambiar clase».
  it("lists the waitlist place among the following bookings by date", async () => {
    const late = {
      ...cancellable,
      bookingId: "booking-late",
      sessionId: "session-late",
      ...facts(at(50 * hour)),
    };
    const alsoSoon = {
      ...insideWindow,
      bookingId: "booking-soon-2",
      sessionId: "session-soon-2",
      ...facts(at(2 * hour)),
    };
    const screen = await openMyBookings(
      baseRoutes(() => [insideWindow, alsoSoon, cancellable, late, waitlisted]),
    );

    const later = within(await screen.findByTestId("bookings-later"));
    expect(later.getAllByTestId(/^booking-row-/).map((row) => row.props.testID as string)).toEqual([
      "booking-row-booking-soon-2",
      "booking-row-booking-far",
      "booking-row-entry-1",
      "booking-row-booking-late",
    ]);
    expect(later.getByText("En lista de espera")).toBeOnTheScreen();
    expect(later.getByRole("button", { name: "Salir de la lista de espera" })).toBeOnTheScreen();
    expect(later.getByTestId("booking-reschedule-booking-soon-2")).toBeOnTheScreen();
    expect(later.getAllByText(/ · faltan menos de 2 h 30$/)).toHaveLength(1);
    // Audit CD-13 (C05i): a following booking today says «Hoy», not its date.
    const civil = boliviaCivilDate(new Date(alsoSoon.startsAt));
    const day = civil === boliviaCivilDate(new Date()) ? "Hoy" : formatListDate(civil);
    expect(
      within(later.getByTestId("booking-row-booking-soon-2")).getByText(
        `${day} · ${formatStartTime(alsoSoon.startsAt)}`,
      ),
    ).toBeOnTheScreen();
    // The waitlist place opens nothing: no chevron and no button of its own.
    expect(within(later.getByTestId("booking-row-entry-1")).queryByTestId("chevron")).toBeNull();
    expect(later.getByTestId("booking-row-entry-1").props.accessibilityRole).toBeUndefined();
  });

  // C05l: only a waitlist place, so no main card and no «Después» over it.
  it("shows a lone waitlist place as a row without «Después»", async () => {
    const screen = await openMyBookings(baseRoutes(() => [waitlisted]));

    const later = within(await screen.findByTestId("bookings-later"));
    expect(later.getByTestId("booking-row-entry-1")).toBeOnTheScreen();
    expect(screen.queryByText("Después")).toBeNull();
    expect(screen.queryByTestId("bookings-next-class")).toBeNull();
  });

  // Decision 6 (C05): a following booking's row opens its class detail.
  it("opens the class detail from a following booking's row", async () => {
    const screen = await openMyBookings(baseRoutes(() => [insideWindow, cancellable]));

    await fireEvent.press(await screen.findByTestId("booking-row-booking-far"));

    // The detail screen opens in Mis reservas' stack and asks for the class.
    expect(
      await screen.findByText(/No pudimos cargar la clase|Cancela y vuelve a tu plan hasta/),
    ).toBeOnTheScreen();
  });

  // M13 (ADR-0016): a late cancellation is confirmed on the class detail,
  // where the sheet says the class is deducted.
  it("opens the class detail to cancel the next class inside the window", async () => {
    const screen = await openMyBookings(baseRoutes(() => [insideWindow]));

    await fireEvent.press(await screen.findByRole("button", { name: "Cancelar reserva" }));

    expect(await screen.findByText(/No pudimos cargar la clase|Sobre la clase/)).toBeOnTheScreen();
    expect(screen.queryByTestId("booking-cancel-sheet")).toBeNull();
  });

  // Review of PR 442: a screen opened just before the window must not offer
  // the plain cancel once the window has started, because the server now
  // accepts it as late and deducts the class.
  describe("when the window starts while Mis reservas is open", () => {
    const realNow = Date.now;
    const almost = {
      ...cancellable,
      bookingId: "booking-almost",
      sessionId: "session-almost",
      ...facts(at(2.5 * hour + 60_000)),
    };
    const later = () => jest.spyOn(Date, "now").mockReturnValue(realNow() + 2 * 60_000);
    afterEach(() => jest.restoreAllMocks());

    it("opens the class detail instead of the plain sheet", async () => {
      const screen = await openMyBookings(baseRoutes(() => [almost]));
      const cancel = await screen.findByRole("button", { name: "Cancelar reserva" });

      later();
      await fireEvent.press(cancel);

      expect(
        await screen.findByText(/No pudimos cargar la clase|Sobre la clase/),
      ).toBeOnTheScreen();
      expect(screen.queryByTestId("booking-cancel-sheet")).toBeNull();
    });

    it("sends no plain cancel from a sheet left open past the start of the window", async () => {
      const cancelled = jest.fn();
      const screen = await openMyBookings({
        ...baseRoutes(() => [almost]),
        "DELETE /api/v1/bookings/booking-almost": () => {
          cancelled();
          return new Response(null, { status: 204 });
        },
      });
      await fireEvent.press(await screen.findByRole("button", { name: "Cancelar reserva" }));
      await screen.findByText("¿Cancelar esta reserva?");

      later();
      await fireEvent.press(screen.getByRole("button", { name: "Sí, cancelar reserva" }));

      expect(
        await screen.findByText(/No pudimos cargar la clase|Sobre la clase/),
      ).toBeOnTheScreen();
      expect(cancelled).not.toHaveBeenCalled();
    });
  });

  it("shows an empty state that leads to booking", async () => {
    const screen = await openMyBookings(baseRoutes(() => []));

    await waitFor(() => {
      expect(screen.getByText("Aún no tienes reservas")).toBeOnTheScreen();
    });
    expect(screen.queryByText("Cuando reserves una clase, aparecerá aquí.")).toBeNull();
    // Audit (C05e): the board's side drawing, not a small icon.
    expect(
      screen.getAllByTestId(/-illustration$/, { includeHiddenElements: true }),
    ).not.toHaveLength(0);
    await fireEvent.press(screen.getByRole("button", { name: "Reservar una clase" }));

    // FIX-090: the screen's title is its tab's label.
    await waitFor(() => {
      expect(screen.getByRole("header", { name: "Reservar" })).toHaveTextContent("Reservar");
    });
  });

  it("cancels a Booking after confirming", async () => {
    let upcoming = [cancellable];
    const cancelled = jest.fn();
    const screen = await openMyBookings({
      ...baseRoutes(() => upcoming),
      "DELETE /api/v1/bookings/booking-far": () => {
        cancelled();
        upcoming = [];
        return new Response(null, { status: 204 });
      },
    });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Cancelar reserva" })).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: "Cancelar reserva" }));

    await waitFor(() => {
      expect(screen.getByText("¿Cancelar esta reserva?")).toBeOnTheScreen();
    });
    // C05c (audit row 24): the sheet's facts are rows with icon discs, no card.
    expect(screen.getByText("La clase vuelve a tu plan")).toBeOnTheScreen();
    expect(screen.getByTestId("cancel-facts")).not.toHaveStyle({ backgroundColor: "#FFFDFA" });
    const discs = screen.getAllByTestId("sheet-fact-disc");
    expect(discs).toHaveLength(2);
    expect(discs[0]).toHaveStyle({ backgroundColor: "#EFE1DD", height: 40, width: 40 });
    await fireEvent.press(screen.getByRole("button", { name: "Sí, cancelar reserva" }));

    await waitFor(() => {
      expect(cancelled).toHaveBeenCalled();
      expect(screen.queryByText("Reformer Pilates")).not.toBeOnTheScreen();
    });
  });

  // E12 (redesign-coverage, C05c2): while the cancellation is in flight the
  // sheet says so and «Volver» cannot close it.
  it("shows the cancellation busy and locks the way back while it is sent", async () => {
    const upcoming = [cancellable];
    const screen = await openMyBookings({
      ...baseRoutes(() => upcoming),
      // The answer never comes: the request stays in flight.
      "DELETE /api/v1/bookings/booking-far": (() =>
        new Promise<Response>(() => undefined)) as unknown as () => Response,
    });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Cancelar reserva" })).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: "Cancelar reserva" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Sí, cancelar reserva" }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Sí, cancelar reserva" })).toBeBusy();
    });
    expect(screen.getByRole("button", { name: "Cerrar" })).toBeDisabled();
  });

  // FIX-089: leaving is destructive, so it asks first like a cancellation.
  it("leaves the Waitlist after confirming", async () => {
    let upcoming = [waitlisted];
    const left = jest.fn();
    const screen = await openMyBookings({
      ...baseRoutes(() => upcoming),
      "DELETE /api/v1/waitlist-entries/entry-1": () => {
        left();
        upcoming = [];
        return new Response(null, { status: 204 });
      },
    });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Salir de la lista de espera" })).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: "Salir de la lista de espera" }));

    await waitFor(() => {
      expect(screen.getByText("¿Salir de la lista de espera?")).toBeOnTheScreen();
    });
    expect(screen.queryByText(/^Dejas tu lugar/)).toBeNull(); // Round 2 (C05f): the question only.
    expect(left).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole("button", { name: "Sí, salir de la lista" }));

    await waitFor(() => {
      expect(left).toHaveBeenCalled();
      expect(screen.queryByText("Pilates Prenatal")).not.toBeOnTheScreen();
    });
    // FIX-090 (states review Y1): leaving says so afterwards.
    expect(screen.getByText("Saliste de la lista de espera")).toBeOnTheScreen();
  });

  it("reschedules a Booking inside the Cancellation Window to a same-day Session", async () => {
    // The screen asks for the Booking's own civil day, which is tomorrow's
    // when the test runs within an hour of midnight in Bolivia.
    const { from, until } = civilDateRange(boliviaCivilDate(new Date(insideWindow.startsAt)));
    const alternative = {
      id: "session-alt",
      branchId: "branch-centro",
      classTypeId: "class-reformer",
      trainerStaffMemberId: "trainer-1",
      classTypeName: "Reformer Pilates",
      trainerName: "Emma Vargas",
      ...facts(at(3 * hour)),
      capacity: 12,
      bookedCount: 4,
      availableSeats: 8,
      waitlistCount: 0,
    };
    let upcoming = [insideWindow];
    const rescheduled = jest.fn();
    const screen = await openMyBookings({
      ...baseRoutes(() => upcoming),
      "/api/v1/branches": () =>
        jsonResponse([{ id: "branch-centro", name: "Centro", address: "Calle 1" }]),
      [`/api/v1/sessions?branchId=branch-centro&from=${encodeURIComponent(from)}&until=${encodeURIComponent(until)}&limit=100`]:
        () => jsonResponse([alternative]),
      "POST /api/v1/bookings/booking-soon/reschedule": (init) => {
        rescheduled(
          JSON.parse(String(init?.body)),
          new Headers(init?.headers).get("idempotency-key"),
        );
        upcoming = [{ ...insideWindow, bookingId: "booking-new", ...facts(at(3 * hour)) }];
        return jsonResponse({ id: "booking-new" }, 201);
      },
      "DELETE /api/v1/bookings/booking-new": () => {
        upcoming = [];
        return new Response(null, { status: 204 });
      },
    });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Cambiar clase" })).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: "Cambiar clase" }));

    await waitFor(() => {
      expect(screen.getByText("Cambiar clase")).toBeOnTheScreen();
    });
    // Audit CD-08 (C06): the back control names Mis reservas.
    expect(
      within(screen.getByTestId("screen-top-bar")).getByText("Mis reservas"),
    ).toBeOnTheScreen();
    // C06: the current booking is marked as replaced, the others are «de hoy».
    expect(screen.getByText("Se reemplaza")).toBeOnTheScreen();
    // Audit CD-07 (C06): the current booking is a class row with its drawing,
    // «Hoy · 11:00» in serif and the «Se reemplaza» label in its text column.
    const current = within(screen.getByTestId("reschedule-current"));
    expect(current.getByTestId("class-thumb")).toBeOnTheScreen();
    const civil = boliviaCivilDate(new Date(insideWindow.startsAt));
    const day = civil === boliviaCivilDate(new Date()) ? "Hoy" : formatListDate(civil);
    expect(current.getByText(`${day} · ${formatStartTime(insideWindow.startsAt)}`)).toHaveStyle({
      fontFamily: "FiraSans_600SemiBold",
      fontSize: 20,
    });
    expect(current.getByText("Mat Pilates")).toHaveStyle({ fontSize: 14 });
    // A screen reader hears that this booking is the one replaced.
    expect(current.getByLabelText(/^.+, Mat Pilates, .+, Se reemplaza$/)).toBeOnTheScreen();
    expect(current.getByText("Se reemplaza").parent).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderColor: "#C8A09D",
      borderRadius: 8,
      minHeight: 24,
    });
    expect(screen.getByText("Otras clases de hoy")).toBeOnTheScreen();

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /^Reformer Pilates \d/ })).toBeOnTheScreen();
    });
    expect(screen.getByRole("button", { name: "Confirmar cambio" })).toBeDisabled();
    // Round 2 (C06n): just disabled, with no reason line or hint.
    expect(screen.queryByText("Elige una clase para continuar")).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: /^Reformer Pilates \d/ }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /^Reformer Pilates \d/ })).toHaveProp(
        "accessibilityState",
        { selected: true },
      );
      expect(screen.getByRole("button", { name: "Confirmar cambio" })).toBeEnabled();
    });
    await fireEvent.press(screen.getByRole("button", { name: "Confirmar cambio" }));

    await waitFor(() => {
      expect(rescheduled).toHaveBeenCalledWith(
        { targetSessionId: "session-alt" },
        expect.stringMatching(/^[0-9a-f-]{36}$/),
      );
      // FIX-090 (states review Y8): a change says the class moved, with its
      // new day and time, and does not count the plan again.
      expect(screen.getByText("Clase cambiada")).toBeOnTheScreen();
    });
    expect(screen.getByText(/^Reformer Pilates · \S+ \d+ \S+ · \d{2}:\d{2}$/)).toBeOnTheScreen();
    expect(screen.queryByText("Reserva confirmada")).toBeNull();
    expect(screen.queryByText(/Te quedan/)).toBeNull();

    // MOB-074 walk: once that Booking is cancelled, the change's notice no
    // longer holds, so the toast goes with it.
    await fireEvent.press(screen.getByRole("button", { name: "Cancelar reserva" }));
    await waitFor(() => {
      expect(screen.getByText("¿Cancelar esta reserva?")).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: "Sí, cancelar reserva" }));
    await waitFor(() => {
      expect(screen.getByText("Aún no tienes reservas")).toBeOnTheScreen();
    });
    expect(screen.queryByText("Clase cambiada")).toBeNull();
  });

  // MOB-070: a double tap must replay the same Reschedule, as Reservar and
  // the Waitlist already do, so the key is sent and reused.
  it("sends one Idempotency-Key and reuses it when Confirmar cambio is tapped twice", async () => {
    const { from, until } = civilDateRange(boliviaCivilDate(new Date(insideWindow.startsAt)));
    const alternative = {
      id: "session-alt",
      branchId: "branch-centro",
      classTypeId: "class-reformer",
      trainerStaffMemberId: "trainer-1",
      classTypeName: "Reformer Pilates",
      trainerName: "Emma Vargas",
      ...facts(at(3 * hour)),
      capacity: 12,
      bookedCount: 4,
      availableSeats: 8,
      waitlistCount: 0,
    };
    const keys: Array<string | null> = [];
    const screen = await openMyBookings({
      ...baseRoutes(() => [insideWindow]),
      "/api/v1/branches": () =>
        jsonResponse([{ id: "branch-centro", name: "Centro", address: "Calle 1" }]),
      [`/api/v1/sessions?branchId=branch-centro&from=${encodeURIComponent(from)}&until=${encodeURIComponent(until)}&limit=100`]:
        () => jsonResponse([alternative]),
      "POST /api/v1/bookings/booking-soon/reschedule": (init) => {
        keys.push(new Headers(init?.headers).get("idempotency-key"));
        return jsonResponse({ code: "reschedule_target_ineligible", status: 409 }, 409);
      },
    });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Cambiar clase" })).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: "Cambiar clase" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /^Reformer Pilates \d/ })).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: /^Reformer Pilates \d/ }));
    await fireEvent.press(screen.getByRole("button", { name: "Confirmar cambio" }));
    await waitFor(() => {
      expect(keys).toHaveLength(1);
    });
    await fireEvent.press(screen.getByRole("button", { name: "Confirmar cambio" }));

    await waitFor(() => {
      expect(keys).toHaveLength(2);
    });
    expect(keys[0]).toEqual(expect.stringMatching(/^[0-9a-f-]{36}$/));
    expect(keys[1]).toBe(keys[0]);
  });
});
