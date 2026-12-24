import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { Linking } from "react-native";

import App from "../../App";
import { assistantRoutes, lucia, overview } from "../assistant/assistant-fixtures";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import { loggedContact } from "../test-support/usability-fixtures";

jest.setTimeout(20_000);
jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);

const carolina = {
  id: "staff-carolina",
  name: "Carolina Rivas",
  email: "carolina.rivas@example.com",
  phone: null,
  role: "coordinator",
  branches: [],
};

async function openLuciaAsCoordinator(extra: Parameters<typeof routeFetcher>[0] = {}) {
  const routes = {
    ...assistantRoutes(),
    "/api/v1/staff-members/current": () => jsonResponse(carolina),
    "/api/v1/administrator/contact-alerts": () => jsonResponse({ items: [], totalItems: 0 }),
    "/api/v1/administrator/clients/client-lucia/contacts": () => jsonResponse({ items: [] }),
    ...extra,
  };
  const screen = await render(
    <App runtime={createStaffRuntime(routeFetcher(routes), "coordinator")} />,
  );
  await fireEvent.press(await screen.findByTestId("tab-clients"));
  await waitFor(() => expect(screen.getByLabelText("Buscar clienta")).toBeOnTheScreen());
  await fireEvent.changeText(screen.getByPlaceholderText("Nombre, teléfono o correo"), "luc");
  await fireEvent.press(
    await screen.findByRole("button", { name: /^Ver clienta Lucía Fernández/ }),
  );
  await waitFor(() => expect(screen.getByLabelText(lucia.name)).toBeOnTheScreen());
  return screen;
}

// Redesign round 2, decision 1.5: the Coordinator sells (E-C10b, E-C14).
describe("the Coordinator's ficha", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.mocked(Linking.openURL).mockClear();
  });

  // E-C10b: «Sin plan activo» keeps its note; WhatsApp outline, then «Registrar pago» solid.
  it("sells from «Sin plan activo» between WhatsApp and «Contactos»", async () => {
    const screen = await openLuciaAsCoordinator({
      "/api/v1/assistant/clients/client-lucia": () =>
        jsonResponse({ ...overview, subscription: { status: "none", subscription: null } }),
    });

    const state = within(screen.getByTestId("client-no-plan"));
    expect(state.getByText("Sin plan activo")).toBeOnTheScreen();
    expect(
      state.getByText("Registra un pago para activar un plan y poder reservarle clases."),
    ).toBeOnTheScreen();
    expect(state.queryByRole("button", { name: "Registrar pago" })).toBeNull();
    expect(screen.queryByText("La clienta necesita un plan activo para reservar.")).toBeNull();

    const actions = within(screen.getByTestId("client-overview-actions"));
    expect(actions.getByRole("button", { name: /^WhatsApp a / })).toBeOnTheScreen();
    // E-C10b, E-C14: the app's own mark and a handset.
    const hidden = { includeHiddenElements: true };
    expect(actions.getByTestId("button-icon-whatsapp", hidden)).toBeOnTheScreen();
    expect(actions.getByTestId("glyph-handset", hidden)).toBeOnTheScreen();
    expect(screen.getByTestId("client-overview-cash-payment")).toBeEnabled();
    expect(screen.getByTestId("client-contacts-card")).toBeOnTheScreen();
    const rows = within(screen.getByTestId("client-overview-rows"));
    expect(rows.queryByRole("button", { name: "Registrar pago" })).toBeNull();
    expect(rows.queryByRole("button", { name: "Reservar clase" })).toBeNull();
  });

  // Tester BUG6: the title takes what is left and «Anotar contacto» keeps its width.
  it("keeps «Anotar contacto» whole beside «Contactos»", async () => {
    const screen = await openLuciaAsCoordinator();

    const title = await screen.findByTestId("client-contacts-title");
    expect(title).toHaveStyle({ flex: 1, minWidth: 0 });
    expect(within(title).getByRole("header", { name: "Contactos" })).toBeOnTheScreen();
    expect(screen.getByTestId("client-overview-log-contact")).toHaveStyle({ flexShrink: 0 });
  });

  // ST-CONTACTS handover: the notices ride over the tab bar, not inside the scroll.
  it("shows the logged-contact toast outside the ficha's scroll", async () => {
    const screen = await openLuciaAsCoordinator({
      "POST /api/v1/administrator/clients/client-lucia/contacts": () =>
        jsonResponse(loggedContact({ outcome: "will_book" }), 201),
    });

    await fireEvent.press(await screen.findByRole("button", { name: "Anotar contacto" }));
    const sheet = within(await screen.findByTestId("log-contact-sheet"));
    await fireEvent.press(sheet.getByRole("radio", { name: "Va a reservar" }));
    await fireEvent.press(sheet.getByRole("button", { name: "Guardar" }));

    expect(await screen.findByText("Contacto anotado · Va a reservar")).toBeOnTheScreen();
    expect(
      within(screen.getByTestId("client-overview-scroll")).queryByText(
        "Contacto anotado · Va a reservar",
      ),
    ).toBeNull();
  });
});
