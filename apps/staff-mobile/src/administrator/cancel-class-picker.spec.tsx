import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { session } from "../assistant/assistant-fixtures";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(20_000);

const administrator = {
  id: "staff-2",
  name: "Paola Mendoza",
  email: "paola.mendoza@example.com",
  phone: null,
  role: "administrator",
  branches: [],
};

const routes = {
  "/api/v1/staff-members/current": () => jsonResponse(administrator),
  "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
  "/api/v1/administrator/payments/pending": () => jsonResponse([]),
  "/api/v1/branches": () =>
    jsonResponse([{ id: "branch-centro", name: "Centro", address: "Calle Ayacucho 245" }]),
  "/api/v1/class-types": () => jsonResponse([]),
  "/api/v1/administrator/sessions": () => jsonResponse([]),
  "/api/v1/sessions": () => jsonResponse([]),
};

const openCancelClass = async (extra: Record<string, () => Response> = {}) => {
  const screen = await render(
    <App runtime={createStaffRuntime(routeFetcher({ ...routes, ...extra }), "administrator")} />,
  );
  // E-D01 (owner, 2026-11-28): «Cancelar una clase» lives in Horario only.
  await fireEvent.press(await screen.findByTestId("tab-schedule", {}, { timeout: 10_000 }));
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Cancelar una clase" })).toBeOnTheScreen(),
  );
  await fireEvent.press(screen.getByRole("button", { name: "Cancelar una clase" }));
  await waitFor(() => expect(screen.getByTestId("cancel-class-day-strip")).toBeOnTheScreen());
  return screen;
};

// v2 S13 (walkthrough 7 and 23): one Branch is fixed, and the dates reach 30 days.
describe("Cancelar una clase (S13)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("shows the only Branch fixed, with nothing to open", async () => {
    const screen = await openCancelClass();

    expect(screen.getByTestId("branch-field-fixed")).toHaveTextContent("Sucursal Centro");
    // E-D12 (344u): the Branch, the days and the filters share one closed card.
    expect(screen.getByTestId("cancel-class-filters")).toHaveStyle({
      borderRadius: 20,
      borderWidth: 1,
      paddingHorizontal: 12,
    });
    expect(screen.queryByRole("button", { name: /^Sucursal/ })).toBeNull();
  });

  // Audit 2-132 (common cause A): a server error is not a day with no classes.
  it("says the classes did not load when the server fails", async () => {
    const screen = await openCancelClass({
      "/api/v1/sessions": () => jsonResponse({ code: "internal_error", status: 500 }, 500),
    });

    expect(await screen.findByText("No pudimos cargar las clases.")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeOnTheScreen();
    expect(screen.queryByText("Hoy no hay clases para cancelar")).toBeNull();
  });

  it("reaches a class 30 days ahead from «Otra»", async () => {
    const screen = await openCancelClass();

    await fireEvent.press(screen.getByRole("button", { name: "Elegir otra fecha, hasta 30 días" }));
    const days = screen.getAllByTestId(/^cancel-class-other-/);
    expect(days).toHaveLength(24);
    await fireEvent.press(days[days.length - 1]!);
    expect(screen.getByRole("button", { name: "Elegir otra fecha, hasta 30 días" })).toHaveProp(
      "accessibilityState",
      { selected: true },
    );
    // STA-035: on a short phone it scrolls, so the button clears the bar.
    expect(
      within(screen.getByTestId("cancel-class-empty")).getByText("Este día no hay clases"),
    ).toBeOnTheScreen();
    // Boards E-D13*: the side drawing in a 104 pt disc.
    expect(screen.getByTestId("state-screen-illustration")).toHaveStyle({
      width: (240 * 104) / 148,
    });
  });

  // FIX-090 (audit S8): a day whose classes were all cancelled says so.
  it("says every class of today was cancelled", async () => {
    const cancelled = {
      ...session,
      cancellation: { cause: "studio", cancelledAt: session.startsAt, bookedCount: 0 },
    };
    const screen = await openCancelClass({
      ...routes,
      "/api/v1/sessions": () => jsonResponse([cancelled]),
    });

    await waitFor(() =>
      expect(screen.getByText("Todas las clases de hoy se cancelaron")).toBeOnTheScreen(),
    );
    expect(screen.queryByText("Hoy no hay clases para cancelar")).toBeNull();
  });
});
