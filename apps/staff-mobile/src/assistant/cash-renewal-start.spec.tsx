import { cleanup, fireEvent, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import { assistantRoutes, openLucia, overview, subscription } from "./assistant-fixtures";

jest.setTimeout(20_000);

const studioRules = {
  cancellationWindowHours: 2.5,
  openingDate: "2026-01-01",
  startDateLimitDays: 14,
};

const renewalOverview = {
  ...overview,
  subscription: {
    status: "active",
    subscription,
    renewalStartsOn: "2026-10-13",
  },
};

describe("Confirming cash for a renewal", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  // booking ADR-0013: the next Plan picks a day from the day after the
  // current end through 28 days after it (design follow-up 254 § 4).
  it("offers the next Plan's days from the day after the current end", async () => {
    const paid = jest.fn();
    const screen = await openLucia({
      ...assistantRoutes(),
      "/api/v1/assistant/clients/client-lucia": () => jsonResponse(renewalOverview),
      "/api/v1/studio-rules": () => jsonResponse(studioRules),
      "POST /api/v1/assistant/clients/client-lucia/cash-payments": (init) => {
        paid(JSON.parse(String(init?.body)));
        return jsonResponse({ code: "service_unavailable" }, 503);
      },
    });

    await fireEvent.press(screen.getByRole("button", { name: "Registrar pago" }));
    await fireEvent.press(await screen.findByRole("button", { name: /^Paquete de 8 clases,/ }));

    await waitFor(() => {
      expect(screen.getByTestId("start-date-2026-10-13")).toHaveProp("accessibilityState", {
        selected: true,
      });
    });
    expect(screen.getByTestId("start-date-2026-11-09")).toBeOnTheScreen();
    expect(screen.queryByTestId("start-date-2026-11-10")).toBeNull();
    expect(screen.queryByText(/al terminar el actual/)).toBeNull();
    await fireEvent.press(screen.getByTestId("start-date-2026-10-20"));
    // Staff pick E3 C: the current end beside «Empieza», the rest under the days.
    expect(screen.getByText("el actual vence el lun 12 oct")).toBeOnTheScreen();
    // E-P04: one line under the days, and no loose line at the foot.
    expect(screen.getByText("Se puede elegir hasta el lun 9 nov.")).toBeOnTheScreen();
    expect(screen.queryByText(/El nuevo empieza/)).toBeNull();
    expect(screen.queryByText(/Confirma con el efectivo en mano/)).toBeNull();

    await fireEvent.press(screen.getByRole("radio", { name: "Efectivo" }));
    await fireEvent.press(screen.getByRole("button", { name: "Confirmar Bs 560 en efectivo" }));

    await waitFor(() => {
      expect(paid).toHaveBeenCalledWith(expect.objectContaining({ startsOn: "2026-10-20" }));
    });
  });

  it("keeps the dates with no loose line when nothing is left to renew", async () => {
    const screen = await openLucia({
      ...assistantRoutes(),
      "/api/v1/studio-rules": () => jsonResponse(studioRules),
    });

    await fireEvent.press(screen.getByRole("button", { name: "Registrar pago" }));
    await fireEvent.press(await screen.findByRole("button", { name: /^Paquete de 8 clases,/ }));

    await waitFor(() => {
      expect(screen.getByTestId("start-date-chooser")).toBeOnTheScreen();
    });
    expect(screen.queryByText(/Confirma con el efectivo en mano/)).toBeNull();
    expect(screen.queryByText(/El plan queda programado/)).toBeNull();
  });

  it("waits for the Client overview before offering the Plans", async () => {
    let overviewReads = 0;
    let overviewFails = false;
    const screen = await openLucia({
      ...assistantRoutes(),
      "/api/v1/assistant/clients/client-lucia": () => {
        overviewReads += 1;
        return overviewFails
          ? jsonResponse({ code: "service_unavailable" }, 503)
          : jsonResponse(renewalOverview);
      },
      "/api/v1/studio-rules": () => jsonResponse(studioRules),
    });
    const readsOnOverview = overviewReads;
    overviewFails = true;

    await fireEvent.press(screen.getByRole("button", { name: "Registrar pago" }));

    expect(await screen.findByText("No pudimos cargar los planes.")).toBeOnTheScreen();
    expect(overviewReads).toBeGreaterThan(readsOnOverview);
    expect(screen.queryByRole("button", { name: /^Paquete de 8 clases,/ })).toBeNull();

    overviewFails = false;
    await fireEvent.press(screen.getByRole("button", { name: "Reintentar" }));
    await fireEvent.press(await screen.findByRole("button", { name: /^Paquete de 8 clases,/ }));

    await waitFor(() => {
      expect(screen.getByLabelText("Registrar pago")).toBeOnTheScreen();
    });
    expect(screen.getByTestId("start-date-2026-10-13")).toBeOnTheScreen();
  });

  it("explains a start before her booked guest class (FIX-019)", async () => {
    const screen = await openLucia({
      ...assistantRoutes(),
      "/api/v1/studio-rules": () => jsonResponse(studioRules),
      "POST /api/v1/assistant/clients/client-lucia/cash-payments": () =>
        jsonResponse({ code: "start_date_before_booked_class" }, 409),
    });

    await fireEvent.press(screen.getByRole("button", { name: "Registrar pago" }));
    await fireEvent.press(await screen.findByRole("button", { name: /^Paquete de 8 clases,/ }));
    await fireEvent.press(await screen.findByRole("radio", { name: "Efectivo" }));
    await fireEvent.press(
      await screen.findByRole("button", { name: "Confirmar Bs 560 en efectivo" }),
    );

    expect(
      await screen.findByText(
        "La clienta tiene una clase reservada con su acceso actual. Elige un inicio después de esa clase.",
      ),
    ).toBeOnTheScreen();
  });
});
