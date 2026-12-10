import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { formatListDate } from "@pilates/api-contracts";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse, routeFetcher } from "../test-support";
import { pickCalendarDay } from "./days-off-fixtures";
import { addCivilDays } from "./nutritionist-format";
import {
  block,
  centro,
  inDays,
  openAvailability,
  pickTime,
  routes,
  today,
} from "./nutritionist-test-support";

jest.setTimeout(30_000);

// Redesign E-N07, N08 (BG-6): «Hasta (opcional)» ends a block on its last day;
// the API's effectiveUntil is exclusive, so the app sends that day + 1.
describe("Availability block «Hasta (opcional)»", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("sends the day after the chosen last day as effectiveUntil", async () => {
    const last = inDays(20);
    const fetcher = routeFetcher(
      routes({
        "POST /api/v1/nutritionist/availability-blocks": () => jsonResponse(block(), 201),
      }),
    );
    const screen = await openAvailability(fetcher);
    await fireEvent.press(screen.getAllByRole("button", { name: "Nuevo horario" })[0]!);
    await waitFor(() => expect(screen.getByRole("button", { name: "Martes" })).toBeOnTheScreen());

    // E-N07: no line about generated turnos while the hours are unset.
    expect(screen.queryByText(/El sistema generará/)).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Martes" }));
    await fireEvent.press(screen.getByRole("button", { name: "Hora de inicio: Elegir" }));
    await pickTime(screen, "10:00");
    await fireEvent.press(screen.getByRole("button", { name: "Hora de fin: Elegir" }));
    await pickTime(screen, "11:30");
    await fireEvent.press(screen.getByRole("button", { name: "Hasta: Sin fecha de fin" }));
    await pickCalendarDay(screen, last);
    expect(
      screen.getByRole("button", { name: `Hasta: ${formatListDate(last)}` }),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(fetcher).toHaveBeenCalledWith(
        "/api/v1/nutritionist/availability-blocks",
        expect.objectContaining({
          body: JSON.stringify({
            branchId: centro.id,
            weekday: 2,
            startsAtLocal: "10:00",
            endsAtLocal: "11:30",
            effectiveFrom: today,
            effectiveUntil: addCivilDays(last, 1),
          }),
          method: "POST",
        }),
      ),
    );
  });

  it("shows a block's last day and keeps its booked count in the turnos line (E-N08)", async () => {
    const fetcher = routeFetcher(
      routes({
        "/api/v1/nutritionist/availability-blocks": () =>
          jsonResponse([block({ effectiveUntil: "2099-12-19", upcomingBookedCount: 1 })]),
      }),
    );
    const screen = await openAvailability(fetcher);
    await waitFor(() => expect(screen.getByText("Hasta el vie 18 dic")).toBeOnTheScreen());
    await fireEvent.press(
      screen.getByRole("button", { name: "Editar horario Lunes, 9:00 – 13:00" }),
    );

    await waitFor(() => expect(screen.getByText("Aplicar cambios desde")).toBeOnTheScreen());
    expect(screen.getByRole("button", { name: "Hasta: vie 18 dic" })).toBeOnTheScreen();
    expect(screen.getByText("5 turnos de 45 min · 1 ya tiene reserva")).toBeOnTheScreen();
    expect(screen.queryByText(/se mantiene/)).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Quitar horario" }));
    const sheet = within(screen.getByTestId("block-change-sheet"));
    expect(sheet.getByText("La evaluación ya reservada se mantiene.")).toBeOnTheScreen();
    expect(sheet.queryByRole("button", { name: /^Volver/ })).toBeNull();
  });
});
