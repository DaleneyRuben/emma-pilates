import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse, studioRules } from "../test-support";
import { assistantRoutes, openLucia } from "./assistant-fixtures";

jest.setTimeout(20_000);

// BKM-004 (ADR-0101): S21 reads the Cancellation Window from GET /studio-rules,
// so the Assistant sees the same edge as the API when the setting changes.
describe("Assistant Client Bookings and the Studio Settings", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  const openBookings = async (rules: () => Response) => {
    const screen = await openLucia({
      ...assistantRoutes(),
      "/api/v1/studio-rules": rules,
    });
    await fireEvent.press(screen.getByTestId("client-overview-bookings"));
    await waitFor(() => {
      expect(screen.getByLabelText("Reservas de Lucía")).toBeOnTheScreen();
    });
    return screen;
  };

  // Staff usability 3.2 (E-R07): «Cambiar clase» and «Cancelar» on every
  // booking, whatever the window; the card line keeps trainer and branch.
  it("offers both actions on both Bookings inside a 30-hour window", async () => {
    const screen = await openBookings(() =>
      jsonResponse({ ...studioRules, cancellationWindowMinutes: 30 * 60 }),
    );

    await waitFor(() => {
      expect(screen.getAllByRole("button", { name: "Cambiar clase" })).toHaveLength(2);
    });
    expect(screen.getAllByRole("button", { name: "Cancelar" })).toHaveLength(2);
    for (const id of ["booking-far", "booking-soon"]) {
      expect(screen.getByTestId(`booking-reschedule-${id}`)).toBeEnabled();
      expect(screen.getByTestId(`booking-cancel-${id}`)).toBeEnabled();
    }
    expect(screen.queryByText(/faltan menos de/)).not.toBeOnTheScreen();
    // R18: as her own Mis reservas, the day and only the hour it starts.
    const rows = within(screen.getByTestId("client-bookings"));
    expect(rows.getAllByText(/^Emma Vargas · Centro$/)).toHaveLength(2);
    expect(rows.getAllByText(/^(Hoy|[a-záé]{3} \d+ [a-z]{3}) · \d{2}:\d{2}$/)).toHaveLength(3);
    // 344u (E-R07): «Cancelar» ends with the line.
    expect(screen.getByTestId("booking-cancel-booking-soon")).toHaveStyle({ paddingRight: 0 });
  });

  it("keeps «Cambiar clase» visible but off outside the window", async () => {
    const screen = await openBookings(() => jsonResponse(studioRules));

    await waitFor(() => {
      expect(screen.getByTestId("booking-reschedule-booking-far")).toBeOnTheScreen();
    });
    expect(screen.getByTestId("booking-reschedule-booking-far")).toBeDisabled();
    // Tester OBS18: the off link says why, in the window the Studio set.
    expect(screen.getByText("Cambiar clase · desde 2 h 30 antes")).toBeOnTheScreen();
    expect(screen.getByTestId("booking-cancel-booking-far")).toBeEnabled();
    expect(screen.getByTestId("booking-reschedule-booking-soon")).toBeEnabled();
    expect(screen.getByTestId("booking-cancel-booking-soon")).toBeEnabled();
  });

  it("shows both actions off while the window is unknown", async () => {
    const screen = await openBookings(() => jsonResponse({}, 503));

    await waitFor(() => {
      expect(screen.getByText("En lista de espera")).toBeOnTheScreen();
    });
    expect(screen.queryByText(/faltan menos de/)).not.toBeOnTheScreen();
    for (const id of ["booking-far", "booking-soon"]) {
      expect(screen.getByTestId(`booking-reschedule-${id}`)).toBeDisabled();
      expect(screen.getByTestId(`booking-cancel-${id}`)).toBeDisabled();
    }
  });
});
