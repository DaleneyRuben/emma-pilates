import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache, formatStartTime } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import { expectNeutralReason, expectNoCancelRow } from "./blocked-footer-test-support";
import {
  detail,
  endsAt,
  insideWindowStartsAt,
  openDetail,
  startsAt,
} from "./session-detail-test-support";

jest.setTimeout(20_000);

const thisClass = {
  relation: "this_class",
  bookingId: "booking-1",
  classTypeName: "Reformer Pilates",
  startsAt: startsAt.toISOString(),
  endsAt: endsAt.toISOString(),
};
const otherStartsAt = new Date(startsAt.getTime() - 30 * 60 * 1_000);
const overlapping = {
  relation: "overlapping",
  bookingId: "booking-2",
  classTypeName: "Mat Pilates",
  startsAt: otherStartsAt.toISOString(),
  endsAt: new Date(otherStartsAt.getTime() + 60 * 60 * 1_000).toISOString(),
};

// Walkthrough n.º 1 (C04p, C04q): the class detail knows, when it opens,
// that she booked this class or holds another one at that time.
describe("Client Session detail with her own Booking", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("offers to cancel the class she already booked (C04p)", async () => {
    const cancelled = jest.fn();
    let yourBooking: typeof thisClass | null = thisClass;
    const { screen } = await openDetail({
      "/api/v1/sessions/session-1": () => jsonResponse({ ...detail(3), yourBooking }),
      "DELETE /api/v1/bookings/booking-1": () => {
        cancelled();
        yourBooking = null;
        return new Response(null, { status: 204 });
      },
    });

    const footer = within(screen.getByTestId("session-footer"));
    // C04p (round 2): the footer is only the outline Destructivo «Cancelar
    // reserva»; no status line, no check and no rule line under it. The facts
    // keep the deadline row, never «gratis» (OQ-1).
    const cancel = await footer.findByRole("button", { name: "Cancelar reserva" });
    expect(cancel).toHaveStyle({ borderColor: "#A04640" });
    expect(footer.queryByText("Ya reservaste esta clase")).toBeNull();
    expect(footer.queryByTestId("own-booking-check", { includeHiddenElements: true })).toBeNull();
    expect(footer.queryByText(/^Si cancelas hasta/)).toBeNull();
    expect(screen.getByText("Cancela y vuelve a tu plan hasta")).toBeOnTheScreen();
    expect(screen.queryByText(/gratis/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Reservar esta clase" })).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Cancelar reserva" }));
    await waitFor(() => expect(screen.getByText("¿Cancelar esta reserva?")).toBeOnTheScreen());
    await fireEvent.press(screen.getByRole("button", { name: "Sí, cancelar reserva" }));

    await waitFor(() => expect(cancelled).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Reservar esta clase" })).toBeEnabled(),
    );
    expect(screen.queryByRole("button", { name: "Cancelar reserva" })).toBeNull();
  });

  // M13 (C04z2, ADR-0016): inside the window Cancel stays, and the sheet
  // says the class is deducted and the spot goes to the waitlist.
  it("warns that a late cancellation deducts the class before sending it", async () => {
    const cancelled = jest.fn();
    const lateEndsAt = new Date(insideWindowStartsAt.getTime() + 50 * 60 * 1_000);
    const late = {
      ...thisClass,
      startsAt: insideWindowStartsAt.toISOString(),
      endsAt: lateEndsAt.toISOString(),
    };
    let yourBooking: typeof late | null = late;
    const { screen } = await openDetail(
      {
        "/api/v1/sessions/session-1": () =>
          jsonResponse({
            ...detail(3),
            startsAt: late.startsAt,
            endsAt: late.endsAt,
            yourBooking,
          }),
        "DELETE /api/v1/bookings/booking-1": () => {
          cancelled();
          yourBooking = null;
          return new Response(null, { status: 204 });
        },
      },
      5,
      3,
      {},
      insideWindowStartsAt,
    );

    const footer = within(screen.getByTestId("session-footer"));
    await footer.findByRole("button", { name: "Cancelar reserva" });

    await fireEvent.press(screen.getByRole("button", { name: "Cancelar reserva" }));
    const sheet = within(await screen.findByTestId("session-late-cancel-sheet"));
    expect(sheet.getByText("¿Cancelar esta reserva?")).toBeOnTheScreen();
    expect(
      sheet.getByText(
        // C04z2, 04Tz2: one short line under the question.
        "Faltan menos de 2 h 30: se descuenta de tu plan.",
      ),
    ).toBeOnTheScreen();
    expect(sheet.getByRole("button", { name: "Cerrar" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Sí, cancelar reserva" })).toBeNull();

    await fireEvent.press(sheet.getByRole("button", { name: "Sí, cancelar y descontar la clase" }));

    await waitFor(() => expect(cancelled).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "Cancelar reserva" })).toBeNull(),
    );
  });

  it("keeps the usual confirmation outside the window", async () => {
    const { screen } = await openDetail({
      "/api/v1/sessions/session-1": () => jsonResponse({ ...detail(3), yourBooking: thisClass }),
    });

    await fireEvent.press(await screen.findByRole("button", { name: "Cancelar reserva" }));

    expect(await screen.findByRole("button", { name: "Sí, cancelar reserva" })).toBeOnTheScreen();
    expect(screen.queryByText(/descont/)).toBeNull();
  });

  // Review of PR 442: a usual sheet left open until the window starts would
  // deduct the class without the warning, so it turns into the late sheet.
  it("shows the late warning when the window starts with the usual sheet open", async () => {
    const cancelled = jest.fn();
    const { screen } = await openDetail({
      "/api/v1/sessions/session-1": () => jsonResponse({ ...detail(3), yourBooking: thisClass }),
      "DELETE /api/v1/bookings/booking-1": () => {
        cancelled();
        return new Response(null, { status: 204 });
      },
    });
    await fireEvent.press(await screen.findByRole("button", { name: "Cancelar reserva" }));
    await screen.findByRole("button", { name: "Sí, cancelar reserva" });

    jest.spyOn(Date, "now").mockReturnValue(startsAt.getTime() - 60 * 60 * 1_000);
    try {
      await fireEvent.press(screen.getByRole("button", { name: "Sí, cancelar reserva" }));

      expect(await screen.findByTestId("session-late-cancel-sheet")).toBeOnTheScreen();
      expect(cancelled).not.toHaveBeenCalled();
    } finally {
      jest.restoreAllMocks();
    }
  });

  it("says she holds another class at that time and opens it (C04q)", async () => {
    const { screen } = await openDetail({
      "/api/v1/sessions/session-1": () => jsonResponse({ ...detail(3), yourBooking: overlapping }),
      "/api/v1/bookings": () => jsonResponse([]),
    });

    // Follow-up 337h (Option A, C04q): one neutral line and the outlined way to it.
    const reason = `Ya tienes otra reserva a las ${formatStartTime(overlapping.startsAt)}.`;
    await waitFor(() => expect(screen.getByText(reason)).toBeOnTheScreen());
    expectNeutralReason(screen, reason);
    expect(screen.queryByRole("button", { name: "Reservar esta clase" })).toBeNull();
    expectNoCancelRow(screen);

    await fireEvent.press(screen.getByRole("button", { name: "Ver esa reserva" }));
    // Mis reservas opens on its upcoming list (empty here).
    await waitFor(() => expect(screen.getByText("Aún no tienes reservas")).toBeOnTheScreen());
  });
});
