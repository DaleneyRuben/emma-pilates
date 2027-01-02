import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import {
  boliviaCivilDate,
  civilDateRange,
  clearMobileQueryCache,
  textVariants,
} from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import { assistantRoutes, minute, openLucia, session, soonBooking } from "./assistant-fixtures";

jest.setTimeout(20_000);

const hidden = { includeHiddenElements: true };

// MOB-048, E-R12: the Assistant's reschedule draws each option as the class
// row on its own white card (type bar, Lora start time), the free seats as a
// pill instead of the chevron, and filled 600 with white words once selected
// (audit SB-04).
describe("Assistant reschedule option card", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  async function openReschedule(routes: Record<string, (init?: RequestInit) => Response> = {}) {
    const alternativeStart = new Date(new Date(soonBooking.startsAt).getTime() + minute);
    const { from: dayFrom, until: dayUntil } = civilDateRange(boliviaCivilDate(alternativeStart));
    const alternative = {
      ...session,
      id: "session-alt",
      startsAt: alternativeStart.toISOString(),
      endsAt: new Date(alternativeStart.getTime() + 50 * minute).toISOString(),
    };
    const screen = await openLucia({
      ...assistantRoutes(),
      [`/api/v1/sessions?branchId=branch-centro&from=${encodeURIComponent(dayFrom)}&until=${encodeURIComponent(dayUntil)}&limit=100`]:
        () => jsonResponse([alternative]),
      ...routes,
    });
    await fireEvent.press(screen.getByTestId("client-overview-bookings"));
    await fireEvent.press(await screen.findByTestId("booking-reschedule-booking-soon"));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /^Reformer Pilates \d/ })).toBeOnTheScreen();
    });
    // Her Bookings stay mounted under the reschedule with their own Trainer
    // lines, so the assertions stay inside the option card.
    const button = screen.getByRole("button", { name: /^Reformer Pilates \d/ });
    return { button, card: within(button), screen };
  }

  it("draws the option as a class row with the seats as a pill", async () => {
    const { button, card } = await openReschedule();

    expect(button).not.toHaveStyle({ borderWidth: 2 });
    expect(card.getByTestId("class-row-time")).toHaveTextContent(/^\d\d:\d\d$/);
    expect(card.getByTestId("class-row-time")).toHaveStyle(textVariants["hora-lista"]);
    expect(card.getByText("Reformer Pilates")).toHaveStyle({ color: "#4A4A4A" });
    // The owner's pick C: her name only, without her face or initials.
    expect(card.queryByText("EV")).toBeNull();
    expect(card.getByText("Emma Vargas")).toHaveStyle({ color: "#4A4A4A" });
    expect(card.getByTestId("exception-pill")).toHaveStyle({ backgroundColor: "#FFFDFA" });
    // Owner answer 13: «N/M reservas» here too, never «N lugares libres».
    expect(card.getByText("6/12 reservas")).toBeOnTheScreen();
    expect(card.queryByTestId("chevron", hidden)).toBeNull();
  });

  // Redesign E-R12: «Cambiar clase», with no banner and no intro line.
  it("is titled «Cambiar clase» with only the current booking above the options", async () => {
    const { screen } = await openReschedule();

    expect(screen.getByRole("header", { name: "Cambiar clase" })).toBeOnTheScreen();
    expect(screen.queryByText(/^Viendo reservas de/)).toBeNull();
    expect(
      screen.queryByText("Puedes cambiarla por otra clase disponible el mismo día."),
    ).toBeNull();
    expect(screen.getByText("Reserva actual")).toBeOnTheScreen();
    // R18: the day, on the booking she leaves and over the classes to choose.
    expect(
      screen.getByLabelText(/^Emma Vargas · [a-záé]{3} \d+ [a-z]{3}, \d{2}:\d{2} – /),
    ).toBeOnTheScreen();
    expect(screen.getByText(/^Otras clases del [a-záé]{3} \d+ [a-z]{3}$/)).toBeOnTheScreen();
    // E-R12, E-R12T «pie-de-accion»: 4 under the options, 8 between actions.
    expect(screen.getByTestId("reschedule-actions")).toHaveStyle({ gap: 8, marginTop: 4 });
  });

  it("fills the chosen option 600 with white words and a white pill", async () => {
    const { button, screen } = await openReschedule();

    await fireEvent.press(button);
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /^Reformer Pilates \d/ })).toHaveProp(
        "accessibilityState",
        { selected: true },
      );
    });
    const chosen = screen.getByRole("button", { name: /^Reformer Pilates \d/ });
    expect(chosen).not.toHaveStyle({ borderWidth: 2 });
    const card = within(chosen);
    expect(card.getByTestId("class-option-row")).toHaveStyle({ backgroundColor: "#93615D" });
    expect(card.getByText("Reformer Pilates")).toHaveStyle({ color: "#FFFDFA" });
    expect(card.getByText("Emma Vargas")).toHaveStyle({ color: "#FFFDFA" });
    expect(card.getByTestId("exception-pill")).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderColor: "#FFFDFA",
    });
  });

  // OBS19: a booking cancelled meanwhile is no longer active, not a Branch
  // she cannot act at; her Bookings reload so it leaves the list.
  it("says the booking is no longer active and reloads her Bookings", async () => {
    const bookingsRead = jest.fn();
    const { button, screen } = await openReschedule({
      "/api/v1/assistant/clients/client-lucia/bookings": () => {
        bookingsRead();
        return jsonResponse([soonBooking]);
      },
      "POST /api/v1/bookings/booking-soon/reschedule": () =>
        jsonResponse({ code: "booking_not_reschedulable", status: 409 }, 409),
    });
    const readsBefore = bookingsRead.mock.calls.length;

    await fireEvent.press(button);
    await fireEvent.press(screen.getByRole("button", { name: "Confirmar cambio" }));

    expect(await screen.findByText("Esta reserva ya no está activa.")).toBeOnTheScreen();
    expect(screen.queryByText("Solo puedes cambiar la clase entre tus sucursales.")).toBeNull();
    await waitFor(() => {
      expect(bookingsRead.mock.calls.length).toBeGreaterThan(readsBefore);
    });
  });

  it.each([
    ["reschedule_target_ineligible", "Esa clase no está disponible para el cambio."],
    [
      "reschedule_outside_window",
      "Solo puedes cambiar la clase dentro de la ventana de cancelación.",
    ],
    ["session_full", "La clase ya no tiene lugares."],
    ["guest_pass_last_place", "Una clase de invitada no puede tomar el último lugar."],
  ])("gives the reason of a refused change: %s", async (code, reason) => {
    const { button, screen } = await openReschedule({
      "POST /api/v1/bookings/booking-soon/reschedule": () =>
        jsonResponse({ code, status: 409 }, 409),
    });

    await fireEvent.press(button);
    await fireEvent.press(screen.getByRole("button", { name: "Confirmar cambio" }));

    expect(await screen.findByText(reason)).toBeOnTheScreen();
    expect(screen.queryByText(/Inténtalo de nuevo/)).toBeNull();
  });
});
