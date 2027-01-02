import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { assistantRoutes, openLucia } from "./assistant-fixtures";

jest.setTimeout(20_000);

// Staff usability 3.2: staff cancel inside the Cancellation Window like the
// Client, spending the class once the sheet has said so.
describe("Assistant late cancellation (E-R13)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  // E-R13: inside the window «Cancelar» spends the class, through late-cancellation.
  it("cancels a Booking inside the window after saying the class is spent", async () => {
    const late = jest.fn();
    const deleted = jest.fn();
    const screen = await openLucia({
      ...assistantRoutes(),
      "POST /api/v1/bookings/booking-soon/late-cancellation": () => {
        late();
        return new Response(null, { status: 204 });
      },
      "DELETE /api/v1/bookings/booking-soon": () => {
        deleted();
        return new Response(null, { status: 409 });
      },
    });

    await fireEvent.press(screen.getByTestId("client-overview-bookings"));
    await fireEvent.press(await screen.findByTestId("booking-cancel-booking-soon"));
    const sheet = within(await screen.findByTestId("assistant-cancel-booking-sheet"));
    expect(sheet.getByText("¿Cancelar esta reserva de Lucía Fernández?")).toBeOnTheScreen();
    expect(sheet.getByText("Faltan menos de 2 h 30 para la clase")).toBeOnTheScreen();
    // E-R08: the hour goes with its day, never alone on a line.
    expect(
      sheet.getByText(/^Mat Pilates · Hoy,\u00a0\d\d:\d\d$/, { normalizer: (text) => text }),
    ).toBeOnTheScreen();
    await fireEvent.press(sheet.getByRole("button", { name: "Sí, cancelar y descontar la clase" }));
    await waitFor(() => expect(late).toHaveBeenCalledTimes(1));
    expect(deleted).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.getByText("Reserva cancelada")).toBeOnTheScreen());
    expect(screen.queryByText("La clase volvió a su plan")).toBeNull();
  });
});
