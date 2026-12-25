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

const history = [
  loggedContact({
    contactId: "contact-3",
    outcome: "responded",
    note: "Dice que reserva la semana que viene.",
    contactedAt: "2026-11-19T15:00:00.000Z",
    contactedByName: "Ana Méndez",
  }),
  loggedContact({
    contactId: "contact-2",
    outcome: "no_answer",
    contactedAt: "2026-11-16T15:00:00.000Z",
    contactedByName: "Ana Méndez",
  }),
  loggedContact({
    contactId: "contact-1",
    outcome: "will_book",
    note: "Quería la clase de las 18:00, se lo reservó recepción.",
    contactedAt: "2026-11-10T15:00:00.000Z",
    contactedByName: "Lucía Paredes",
  }),
];

async function openLuciaAsCoordinator(extra: Parameters<typeof routeFetcher>[0] = {}) {
  const routes = {
    ...assistantRoutes(),
    "/api/v1/staff-members/current": () => jsonResponse(carolina),
    "/api/v1/administrator/contact-alerts": () => jsonResponse({ items: [], totalItems: 0 }),
    "/api/v1/assistant/clients/client-lucia": () => jsonResponse(overview),
    "/api/v1/administrator/clients/client-lucia/contacts": () => jsonResponse({ items: history }),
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

describe("the Coordinator's contacts on the ficha", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.mocked(Linking.openURL).mockClear();
  });

  // E-C14: WhatsApp + the phone button, then the «Contactos» card.
  it("shows WhatsApp, the phone button and her latest contact", async () => {
    const screen = await openLuciaAsCoordinator();

    const actions = within(screen.getByTestId("client-overview-actions"));
    await fireEvent.press(actions.getByRole("button", { name: /^WhatsApp a / }));
    expect(Linking.openURL).toHaveBeenCalledWith("https://wa.me/59170011001");
    await fireEvent.press(actions.getByRole("button", { name: `Llamar a ${lucia.name}` }));
    expect(Linking.openURL).toHaveBeenCalledWith("tel:+59170011001");

    const card = within(screen.getByTestId("client-contacts-card"));
    expect(card.getByText("Contactos")).toBeOnTheScreen();
    expect(await card.findByText("Respondió · jue 19 nov · Ana Méndez")).toBeOnTheScreen();
    expect(card.getByRole("button", { name: "Anotar contacto" })).toBeOnTheScreen();
    expect(screen.queryByText("Último contacto")).toBeNull();
    expect(screen.queryByText(/Está en Para contactar/)).toBeNull();
  });

  // E-C14a: no phone, no contacts yet; «Anotar contacto» still there (OQ-19).
  it("says she has no phone and no contacts yet", async () => {
    const screen = await openLuciaAsCoordinator({
      "/api/v1/assistant/clients/client-lucia": () =>
        jsonResponse({ ...overview, client: { ...lucia, phone: null } }),
      "/api/v1/administrator/clients/client-lucia/contacts": () => jsonResponse({ items: [] }),
    });

    expect(screen.getByText("Sin teléfono: háblale en el estudio.")).toBeOnTheScreen();
    // 344u (E-C14a): one line between the note and «Contactos».
    expect(screen.getByTestId("client-contacts-card")).toHaveStyle({
      borderTopWidth: 0,
      marginTop: -10,
    });
    expect(screen.queryByRole("button", { name: /^WhatsApp a / })).toBeNull();
    expect(await screen.findByText("Todavía no hay contactos anotados.")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Anotar contacto" })).toBeOnTheScreen();
  });

  it("names an incomplete number on the ficha", async () => {
    const screen = await openLuciaAsCoordinator({
      "/api/v1/assistant/clients/client-lucia": () =>
        jsonResponse({ ...overview, client: { ...lucia, phone: "7001" } }),
    });
    expect(screen.getByText("Celular 7001 incompleto: háblale en el estudio.")).toBeOnTheScreen();
  });

  it("logs a contact from the card", async () => {
    const posted = jest.fn();
    const screen = await openLuciaAsCoordinator({
      "POST /api/v1/administrator/clients/client-lucia/contacts": (init) => {
        posted(JSON.parse(String(init?.body)));
        return jsonResponse(loggedContact({ outcome: "will_book" }), 201);
      },
    });

    await fireEvent.press(await screen.findByRole("button", { name: "Anotar contacto" }));
    const sheet = within(await screen.findByTestId("log-contact-sheet"));
    await fireEvent.press(sheet.getByRole("radio", { name: "Va a reservar" }));
    await fireEvent.press(sheet.getByRole("button", { name: "Guardar" }));

    expect(await screen.findByText("Contacto anotado · Va a reservar")).toBeOnTheScreen();
    expect(posted).toHaveBeenCalledWith({ outcome: "will_book" });
  });

  // E-C16: the history under «‹ Lucía Fernández».
  it("opens her contact history from the latest contact", async () => {
    const screen = await openLuciaAsCoordinator();

    await fireEvent.press(
      await screen.findByRole("button", { name: "Respondió · jue 19 nov · Ana Méndez" }),
    );
    await waitFor(() => {
      expect(screen.getByRole("header", { name: "Contactos" })).toBeOnTheScreen();
    });
    expect(screen.getByRole("button", { name: new RegExp(lucia.name) })).toBeOnTheScreen();
    expect(screen.getByText("3 contactos")).toBeOnTheScreen();
    expect(screen.getByText("jue 19 nov · Respondió")).toBeOnTheScreen();
    expect(screen.getByText("«Dice que reserva la semana que viene.»")).toBeOnTheScreen();
    expect(screen.getAllByText("Anotó Ana Méndez")).toHaveLength(2);
    expect(screen.getByText("lun 16 nov · No respondió")).toBeOnTheScreen();
    expect(screen.getByText("mar 10 nov · Va a reservar")).toBeOnTheScreen();
    expect(screen.getByText("Anotó Lucía Paredes")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Anotar contacto" }));
    expect(await screen.findByTestId("log-contact-sheet")).toBeOnTheScreen();
  });
});
