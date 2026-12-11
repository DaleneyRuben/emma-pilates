import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";
import { bookingRejectionMessage } from "./booking-rejection-copy";
import { boliviaCivilDate, civilDateRange } from "@pilates/mobile-core";

const hidden = { includeHiddenElements: true };

jest.setTimeout(20_000);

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
const at = (offsetMs: number) => new Date(Date.now() + offsetMs);
const facts = (startsAt: Date) => ({
  startsAt: startsAt.toISOString(),
  endsAt: new Date(startsAt.getTime() + 50 * 60 * 1_000).toISOString(),
});
const cancellable = {
  kind: "booking",
  bookingId: "booking-far",
  sessionId: "session-far",
  classTypeName: "Reformer Pilates",
  trainerName: "Emma Vargas",
  branchName: "Centro",
  ...facts(at(26 * hour)),
};
const insideWindow = {
  kind: "booking",
  bookingId: "booking-soon",
  sessionId: "session-soon",
  classTypeName: "Mat Pilates",
  trainerName: "Daniela Ortiz",
  branchName: "Urubó",
  ...facts(at(1 * hour)),
};

const problem = (code: string) => jsonResponse({ code, status: 409, title: "Conflict" }, 409);

async function openMyBookings(routes: Parameters<typeof routeFetcher>[0]) {
  const screen = await render(<App runtime={createClientRuntime(routeFetcher(routes))} />);
  await waitFor(
    () => {
      expect(screen.getByRole("tab", { name: /^Mis reservas$/ })).toBeOnTheScreen();
    },
    { timeout: 10_000 },
  );
  await fireEvent.press(screen.getByRole("tab", { name: /^Mis reservas$/ }));
  await waitFor(() => {
    expect(screen.getByRole("header", { name: "Mis reservas" })).toBeOnTheScreen();
  });
  return screen;
}

describe("Client booking rejection messages", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it.each([
    ["session_already_started", "La clase ya empezó: ya no se puede cancelar."],
    // C04k3: the short refusal.
    ["booking_before_start_date", "Tu plan todavía no empieza."],
  ])("names a refused cancellation by %s", async (code, message) => {
    const screen = await openMyBookings({
      "/api/v1/clients/current": () => jsonResponse(profile),
      "/api/v1/clients/current/subscription": () => jsonResponse(active),
      "/api/v1/bookings": () => jsonResponse([cancellable]),
      "DELETE /api/v1/bookings/booking-far": () => problem(code),
    });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Cancelar reserva" })).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: "Cancelar reserva" }));
    await fireEvent.press(screen.getByRole("button", { name: "Sí, cancelar reserva" }));

    await waitFor(() => {
      expect(screen.getByText(message)).toBeOnTheScreen();
    });
    // C05i: one white aviso strip, one Destructivo alert, compacto words.
    const notice = screen.getByTestId("bookings-failure");
    expect(notice).toHaveStyle({ backgroundColor: "#FFFBFB", borderRadius: 14 });
    expect(notice).not.toHaveStyle({ borderWidth: 1.5 });
    expect(within(notice).getAllByTestId(/^glyph-|^inline-error-icon/, hidden)).toHaveLength(1);
    expect(screen.getByText(message)).toHaveStyle({ color: "#A04640", fontSize: 14 });
    expect(
      screen.queryByText("No pudimos cancelar la reserva. Inténtalo de nuevo."),
    ).not.toBeOnTheScreen();
  });

  it("clears the failure after a cancellation succeeds", async () => {
    let cancelled = false;
    const screen = await openMyBookings({
      "/api/v1/clients/current": () => jsonResponse(profile),
      "/api/v1/clients/current/subscription": () => jsonResponse(active),
      "/api/v1/bookings": () => jsonResponse(cancelled ? [] : [cancellable]),
      "DELETE /api/v1/bookings/booking-far": () => {
        cancelled = true;
        return new Response(null, { status: 204 });
      },
    });
    await fireEvent.press(await screen.findByRole("button", { name: "Cancelar reserva" }));
    await fireEvent.press(screen.getByRole("button", { name: "Sí, cancelar reserva" }));

    await waitFor(() => {
      expect(screen.getByText("Aún no tienes reservas")).toBeOnTheScreen();
    });
    expect(
      screen.queryByText("No pudimos cancelar la reserva. Inténtalo de nuevo."),
    ).not.toBeOnTheScreen();
  });

  it.each([
    ["reschedule_outside_window", "Solo puedes reprogramar dentro de la ventana de cancelación."],
    ["reschedule_target_ineligible", "Esa clase no está disponible para reprogramar."],
    // OBS19: the booking was cancelled meanwhile.
    ["booking_not_reschedulable", "Esta reserva ya no está activa."],
    ["session_full", "La clase ya no tiene lugares."],
    // C04k3: the short refusal.
    ["booking_before_start_date", "Tu plan todavía no empieza."],
    ["booking_during_freeze", "Tu plan está congelado en esa fecha."],
    ["booking_window_exceeded", "Esa clase todavía no abre para reservar."],
  ])("names a refused reschedule by %s", async (code, message) => {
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
    const screen = await openMyBookings({
      "/api/v1/clients/current": () => jsonResponse(profile),
      "/api/v1/clients/current/subscription": () => jsonResponse(active),
      "/api/v1/bookings": () => jsonResponse([insideWindow]),
      "/api/v1/branches": () =>
        jsonResponse([{ id: "branch-centro", name: "Centro", address: "Calle 1" }]),
      [`/api/v1/sessions?branchId=branch-centro&from=${encodeURIComponent(from)}&until=${encodeURIComponent(until)}&limit=100`]:
        () => jsonResponse([alternative]),
      "POST /api/v1/bookings/booking-soon/reschedule": () => problem(code),
    });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Reprogramar" })).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: "Reprogramar" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /^Reformer Pilates \d/ })).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: /^Reformer Pilates \d/ }));
    await fireEvent.press(screen.getByRole("button", { name: "Confirmar cambio" }));

    await waitFor(() => {
      expect(screen.getByText(message)).toBeOnTheScreen();
    });
    // C06f–C06j: the Destructivo aviso strip sits between the options and the footer.
    expect(screen.getByTestId("reschedule-failure")).toHaveStyle({
      backgroundColor: "#FFFBFB",
      borderRadius: 14,
    });
    expect(screen.getByText(message)).toHaveStyle({ color: "#A04640", fontSize: 14 });
    expect(
      screen.getAllByTestId(/^reschedule-(failure|footer)$/).map((node) => node.props.testID),
    ).toEqual(["reschedule-failure", "reschedule-footer"]);
    expect(
      screen.queryByText("No pudimos reprogramar la reserva. Inténtalo de nuevo."),
    ).not.toBeOnTheScreen();
  });
});

// C04b3: a place freed up before she joined the waitlist.
describe("session_has_capacity", () => {
  it("says she can book now", () => {
    expect(bookingRejectionMessage("session_has_capacity")).toBe(
      "Se liberó un lugar: ya puedes reservar.",
    );
  });
});

// ADR-0016: the Weekly Cap and the closed Cancellation Window are gone, so
// their codes no longer have words of their own.
describe("retired booking rejection codes", () => {
  it.each(["booking_cancellation_window", "weekly_cap_reached"])("leaves %s unnamed", (code) => {
    expect(bookingRejectionMessage(code)).toBeNull();
  });
});
