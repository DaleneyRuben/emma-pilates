import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { boliviaCivilDate, civilDateRange, clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import {
  assistantRoutes,
  from,
  openLucia,
  overview,
  session,
  soonBooking,
  until,
} from "./assistant-fixtures";

jest.setTimeout(20_000);

const todaySessions = `/api/v1/sessions?branchId=branch-centro&from=${encodeURIComponent(from)}&until=${encodeURIComponent(until)}&limit=100&includeCancelled=true`;
const serverError = () => jsonResponse({ code: "internal_error", status: 500 }, 500);

// Audit 2-132, 2-137 (common cause A): a server error is never «no hay clases»
// nor «no tiene clases disponibles».
describe("a read that fails while booking for a Client", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("says the day's classes did not load, and loads them on «Reintentar»", async () => {
    let failing = true;
    const screen = await openLucia({
      ...assistantRoutes(),
      [todaySessions]: () => (failing ? serverError() : jsonResponse([session])),
    });
    await fireEvent.press(screen.getByRole("button", { name: "Reservar clase" }));

    expect(await screen.findByText("No pudimos cargar las clases.")).toBeOnTheScreen();
    expect(screen.queryByText("Este día no hay clases")).toBeNull();

    failing = false;
    await fireEvent.press(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByTestId("session-card-session-1")).toBeOnTheScreen();
  });

  it("says the other classes of the day did not load when changing class", async () => {
    const day = civilDateRange(boliviaCivilDate(new Date(soonBooking.startsAt)));
    const screen = await openLucia({
      ...assistantRoutes(),
      [`/api/v1/sessions?branchId=branch-centro&from=${encodeURIComponent(day.from)}&until=${encodeURIComponent(day.until)}&limit=100`]:
        serverError,
    });
    await fireEvent.press(screen.getByTestId("client-overview-bookings"));
    await fireEvent.press(await screen.findByTestId("booking-reschedule-booking-soon"));

    expect(
      await screen.findByText("No pudimos cargar las clases del día.", undefined, {
        timeout: 8_000,
      }),
    ).toBeOnTheScreen();
    expect(screen.queryByText("No hay otras clases disponibles ese día.")).toBeNull();
  });

  it("does not say she has no classes when her file does not load", async () => {
    let failing = false;
    const screen = await openLucia({
      ...assistantRoutes(),
      "/api/v1/assistant/clients/client-lucia": () =>
        failing ? serverError() : jsonResponse(overview),
    });
    await fireEvent.press(await screen.findByRole("button", { name: "Reservar clase" }));
    failing = true;
    clearMobileQueryCache();
    await fireEvent.press(await screen.findByRole("button", { name: /^Reformer Pilates \d/ }));

    const actions = within(await screen.findByTestId("session-detail-actions"));
    expect(await actions.findByText("No pudimos cargar a la clienta.")).toBeOnTheScreen();
    expect(screen.queryByText("Lucía no tiene clases disponibles.")).toBeNull();
    expect(actions.queryByRole("button", { name: "Registrar pago" })).toBeNull();

    failing = false;
    await fireEvent.press(actions.getByRole("button", { name: "Reintentar" }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Reservar para Lucía" })).toBeOnTheScreen(),
    );
  });
});
