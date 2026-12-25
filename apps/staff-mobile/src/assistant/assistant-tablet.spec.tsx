import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { Dimensions, Keyboard } from "react-native";

import { jsonResponse } from "../test-support";
import {
  assistantRoutes,
  expiredOverview,
  from,
  invitation,
  minute,
  newClient,
  openClientSearch,
  session,
  until,
} from "./assistant-fixtures";

const dayList = `/api/v1/sessions?branchId=branch-centro&from=${encodeURIComponent(from)}&until=${encodeURIComponent(until)}&limit=100&includeCancelled=true`;
// Today's next class leads as the hero (ClaseE); the later one fills the grid.
const later = {
  ...session,
  id: "session-2",
  classTypeName: "Mat Pilates",
  startsAt: new Date(Date.parse(session.startsAt) + 60 * minute).toISOString(),
  endsAt: new Date(Date.parse(session.endsAt) + 60 * minute).toISOString(),
};

jest.setTimeout(20_000);

const emptyPanel = "Selecciona una clienta para ver sus detalles";
const searchField = "Nombre, teléfono o correo";

async function selectLucia(routes: Parameters<typeof openClientSearch>[0]) {
  const screen = await openClientSearch(routes);
  expect(screen.getByText(emptyPanel)).toBeOnTheScreen();
  await fireEvent.changeText(screen.getByPlaceholderText(searchField), "luc");
  await waitFor(() => {
    expect(screen.getByRole("button", { name: /^Ver clienta Lucía Fernández/ })).toBeOnTheScreen();
  });
  await fireEvent.press(screen.getByRole("button", { name: /^Ver clienta Lucía Fernández/ }));
  await waitFor(() => {
    expect(screen.getByLabelText("Lucía Fernández")).toBeOnTheScreen();
  });
  return screen;
}

const cashPayment = {
  payment: {
    id: "payment-cash",
    method: "cash",
    state: "confirmed",
    planId: "plan-8",
    planName: "Paquete de 8 clases",
    planPriceCentavos: 56_000,
    creditAppliedCentavos: 6_000,
    amountDueCentavos: 50_000,
    submittedAt: new Date().toISOString(),
    decidedAt: new Date().toISOString(),
    rejectionReason: null,
    subscriptionId: "subscription-2",
  },
  subscription: {
    id: "subscription-2",
    planName: "Paquete de 8 clases",
    originalClassAllowance: 8,
    remainingClassAllowance: 8,
    startsOn: "2026-09-22",
    endsOn: "2026-10-22",
  },
};

describe("Assistant flows on a tablet", () => {
  beforeEach(() => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
  });

  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  it("draws the empty panel as the board's white card with a rosa 50 disc", async () => {
    const screen = await openClientSearch(assistantRoutes());

    // Boards E-C01T/E-C04T: a block between lines (344u), a rosa 50 disc ringed in
    // rosa 200 and a Work Sans 16/600 title.
    expect(screen.getByTestId("client-panel-empty-card")).toHaveStyle({
      backgroundColor: "transparent",
      borderRadius: 0,
      paddingHorizontal: 0,
      paddingVertical: 28,
    });
    expect(screen.getByTestId("empty-state-disc", { includeHiddenElements: true })).toHaveStyle({
      backgroundColor: "#FAF7F2",
      borderColor: "#DABDB8",
    });
    expect(screen.getByText(emptyPanel)).toHaveStyle({
      fontFamily: "FiraSans_500Medium",
      fontSize: 16,
    });
  });

  it("shows the Client overview, Bookings, and history beside the search instead of navigating away", async () => {
    const dismissKeyboard = jest.spyOn(Keyboard, "dismiss");
    const screen = await selectLucia(assistantRoutes());

    // The panel stays beside a focused search field, so selecting a Client
    // dismisses the keyboard; otherwise the panel's first tap only closes it.
    expect(dismissKeyboard).toHaveBeenCalled();

    expect(screen.getByPlaceholderText(searchField)).toBeOnTheScreen();
    expect(screen.queryByText(emptyPanel)).toBeNull();
    expect(screen.queryByRole("button", { name: /^Volver/ })).toBeNull();
    expect(screen.getByRole("button", { name: /^Ver clienta Lucía Fernández/ })).toBeSelected();

    await fireEvent.press(screen.getByTestId("client-overview-bookings"));
    await waitFor(() => {
      expect(screen.getByLabelText("Reservas de Lucía")).toBeOnTheScreen();
    });
    expect(screen.getByPlaceholderText(searchField)).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: /^Volver/ }));
    await waitFor(() => {
      expect(screen.getByTestId("client-overview-history")).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByTestId("client-overview-history"));
    await waitFor(() => {
      expect(screen.getByRole("tab", { name: "Historial" })).toHaveProp("accessibilityState", {
        selected: true,
      });
    });
    expect(screen.getByPlaceholderText(searchField)).toBeOnTheScreen();
  });

  it("books a Session in a two-column grid and returns to the split with her Bookings", async () => {
    const screen = await selectLucia({
      ...assistantRoutes(),
      [dayList]: () => jsonResponse([session, later]),
      "POST /api/v1/sessions/session-1/bookings": () => jsonResponse({ id: "booking-new" }, 201),
    });

    await fireEvent.press(screen.getByRole("button", { name: "Reservar clase" }));
    await waitFor(() => {
      expect(screen.getByLabelText("Reservar una clase")).toBeOnTheScreen();
    });
    await waitFor(() => {
      expect(screen.getAllByTestId("assistant-session-grid-row")[0]).toHaveStyle({
        flexDirection: "row",
      });
    });
    // Spare tablet height must not stretch the strips, nor a long list squash
    // them (FIX-024: the day numbers clipped and the type chips drew empty).
    for (const strip of ["assistant-day-strip", "assistant-class-type-strip"]) {
      expect(screen.getByTestId(strip)).toHaveStyle({ flexGrow: 0, flexShrink: 0 });
    }
    await fireEvent.press(screen.getByRole("button", { name: /^Reformer Pilates \d/ }));
    await waitFor(() => {
      expect(screen.getByText("reservas")).toBeOnTheScreen();
    });
    expect(screen.getByTestId("assistant-centered-card")).toHaveStyle({
      maxWidth: 640,
    });
    // Audit SB-13 (E-R03T): the header keeps the page margin, outside the column.
    expect(
      within(screen.getByTestId("assistant-centered-card")).queryByTestId("back-bar-block"),
    ).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Reservar para Lucía" }));
    await waitFor(() => {
      expect(screen.getByText("Reserva confirmada")).toBeOnTheScreen();
    });
    expect(screen.getByPlaceholderText(searchField)).toBeOnTheScreen();
    expect(screen.queryByLabelText("Reservar una clase")).toBeNull();
  });

  it("takes cash with Plans in a two-column grid and returns to the split overview", async () => {
    const screen = await selectLucia({
      ...assistantRoutes(),
      "/api/v1/assistant/clients/client-lucia": () => jsonResponse(expiredOverview),
      "POST /api/v1/assistant/clients/client-lucia/cash-payments": () =>
        jsonResponse(cashPayment, 201),
    });

    await fireEvent.press(screen.getByRole("button", { name: "Registrar pago" }));
    await waitFor(() => {
      expect(screen.getAllByTestId("assistant-plan-grid-row")[0]).toHaveStyle({
        flexDirection: "row",
      });
    });
    await fireEvent.press(screen.getByRole("button", { name: /^Paquete de 8 clases,/ }));
    await waitFor(() => {
      expect(screen.getByLabelText("Registrar pago")).toBeOnTheScreen();
    });
    expect(screen.getByTestId("assistant-centered-card")).toHaveStyle({
      maxWidth: 520,
    });
    // 15A: the back link and the title keep the form's edges.
    expect(screen.getByTestId("back-bar-block-content")).toHaveStyle({ maxWidth: 520 });
    await fireEvent.press(screen.getByRole("radio", { name: "Efectivo" }));
    await fireEvent.press(screen.getByRole("button", { name: "Confirmar Bs 560 en efectivo" }));
    await waitFor(() => {
      expect(screen.getByText("¡Pago registrado!")).toBeOnTheScreen();
    });
    // 15A: the result's back link keeps the same edges.
    expect(screen.getByTestId("back-bar-block-content")).toHaveStyle({ maxWidth: 520 });
    expect(screen.getByTestId("assistant-centered-card")).toHaveStyle({ maxWidth: 520 });

    await fireEvent.press(screen.getByRole("button", { name: "Volver a Clientas" }));
    await waitFor(() => {
      expect(screen.getByLabelText("Lucía Fernández")).toBeOnTheScreen();
    });
    expect(screen.getByPlaceholderText(searchField)).toBeOnTheScreen();
    expect(screen.queryByText("¡Pago registrado!")).toBeNull();
  });

  it("creates a Client from a centered form, shows her beside the search, and clears the panel when the invitation is cancelled", async () => {
    const screen = await openClientSearch({
      ...assistantRoutes(),
      "POST /api/v1/assistant/client-invitations": () =>
        jsonResponse({ status: "invited", clientId: "client-new", email: "ana@example.com" }, 201),
      "/api/v1/assistant/clients/client-new": () =>
        jsonResponse({
          client: newClient,
          subscription: { status: "none", subscription: null },
          nextBooking: null,
          recentHistory: [],
          creditAvailableCentavos: 0,
        }),
      "/api/v1/assistant/client-invitations/client-new": () => jsonResponse(invitation),
      "POST /api/v1/assistant/client-invitations/client-new/cancellation": () =>
        new Response(null, { status: 204 }),
    });

    await fireEvent.press(screen.getByTestId("client-search-new-client"));
    await waitFor(() => {
      expect(screen.getByLabelText("Nueva clienta")).toBeOnTheScreen();
    });
    expect(screen.getByTestId("assistant-centered-card")).toHaveStyle({
      maxWidth: 560,
    });
    // Audit SB-13 (E-C05T): the header keeps the page margin, outside the column.
    expect(
      within(screen.getByTestId("assistant-centered-card")).queryByTestId("back-bar-block"),
    ).toBeNull();
    await fireEvent.changeText(screen.getByLabelText("Nombre"), "Ana Nueva");
    await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "ana@example.com");
    await fireEvent.changeText(screen.getByLabelText("Celular"), "70000001");
    await fireEvent.press(screen.getByRole("radio", { name: "Instagram" }));
    await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));
    await waitFor(() => {
      expect(screen.getByLabelText("Ana Nueva")).toBeOnTheScreen();
    });
    expect(screen.getByPlaceholderText(searchField)).toBeOnTheScreen();

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Más opciones de la invitación" }),
      ).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: "Más opciones de la invitación" }));
    await fireEvent.press(screen.getByRole("button", { name: /^Cancelar invitación/ }));
    await fireEvent.press(screen.getByRole("button", { name: "Sí, cancelar invitación" }));
    await waitFor(() => {
      expect(screen.getByText(emptyPanel)).toBeOnTheScreen();
    });
  });

  it("refreshes the panel when the same email reopens the invitation already beside the search", async () => {
    let invites = 0;
    const screen = await openClientSearch({
      ...assistantRoutes(),
      "POST /api/v1/assistant/client-invitations": () =>
        jsonResponse(
          {
            status: (invites += 1) === 1 ? "invited" : "invitation_resent",
            clientId: "client-new",
            email: "ana@example.com",
          },
          201,
        ),
      "/api/v1/assistant/clients/client-new": () =>
        jsonResponse({
          client: newClient,
          subscription: { status: "none", subscription: null },
          nextBooking: null,
          recentHistory: [],
          creditAvailableCentavos: 0,
        }),
      "/api/v1/assistant/client-invitations/client-new": () => jsonResponse(invitation),
    });

    for (let round = 0; round < 2; round += 1) {
      await fireEvent.press(screen.getByTestId("client-search-new-client"));
      await waitFor(() => {
        expect(screen.getByLabelText("Nueva clienta")).toBeOnTheScreen();
      });
      await fireEvent.changeText(screen.getByLabelText("Nombre"), "Ana Nueva");
      await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "ana@example.com");
      await fireEvent.changeText(screen.getByLabelText("Celular"), "70000001");
      await fireEvent.press(screen.getByRole("radio", { name: "Instagram" }));
      await fireEvent.press(screen.getByRole("button", { name: "Crear cuenta" }));
      await waitFor(() => {
        expect(screen.getByText("Cuenta pendiente de activación")).toBeOnTheScreen();
      });
    }

    expect(screen.getByText("Ya estaba pendiente: le enviamos un enlace nuevo.")).toBeOnTheScreen();
  });
});
