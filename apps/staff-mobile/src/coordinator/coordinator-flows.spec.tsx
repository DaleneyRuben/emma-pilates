import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import {
  assistantRoutes,
  invitation,
  lucia,
  newClient,
  overview,
} from "../assistant/assistant-fixtures";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(20_000);

// IDN-009 / ADR-0102 (follow-up 158): the Coordinator's own stack searches
// Clients and manages their Bookings like the Assistant, sells (redesign
// round 2, decision 1.5), and
// cancels a class like the Administrator. FIX-040 (2026-11-05): she registers
// new Clients with the Assistant's form and follows up their invitation.
const carolina = {
  id: "staff-carolina",
  name: "Carolina Rivas",
  email: "carolina.rivas@example.com",
  phone: null,
  role: "coordinator",
  branches: [],
};

const coordinatorRoutes = (extra: Parameters<typeof routeFetcher>[0] = {}) => ({
  ...assistantRoutes(),
  "/api/v1/staff-members/current": () => jsonResponse(carolina),
  "/api/v1/assistant/clients?query=ana": () => jsonResponse([newClient]),
  "/api/v1/assistant/clients/client-new": () =>
    jsonResponse({
      ...overview,
      client: newClient,
      subscription: { status: "none", subscription: null },
      nextBooking: null,
      recentHistory: [],
      creditAvailableCentavos: 0,
    }),
  "/api/v1/assistant/client-invitations/client-new": () => jsonResponse(invitation),
  "/api/v1/assistant/clients?query=zzz": () => jsonResponse([]),
  "/api/v1/administrator/sessions": () => jsonResponse([]),
  "/api/v1/administrator/contact-alerts": () => jsonResponse({ items: [], totalItems: 0 }),
  ...extra,
});

async function openAsCoordinator(routes = coordinatorRoutes()) {
  const fetcher = routeFetcher(routes);
  const screen = await render(<App runtime={createStaffRuntime(fetcher, "coordinator")} />);
  // E-K06: she lands on Inicio; Buscar clienta is the Clientas tab.
  await fireEvent.press(await screen.findByTestId("tab-clients"));
  await waitFor(() => {
    expect(screen.getByLabelText("Buscar clienta")).toBeOnTheScreen();
  });
  return { screen, fetcher };
}

async function openClient(
  screen: Awaited<ReturnType<typeof openAsCoordinator>>["screen"],
  query: string,
  name: string,
) {
  await fireEvent.changeText(screen.getByPlaceholderText("Nombre, teléfono o correo"), query);
  await waitFor(() => {
    expect(
      screen.getByRole("button", { name: new RegExp(`^Ver clienta ${name}`) }),
    ).toBeOnTheScreen();
  });
  await fireEvent.press(screen.getByRole("button", { name: new RegExp(`^Ver clienta ${name}`) }));
  await waitFor(() => {
    expect(screen.getByLabelText(name)).toBeOnTheScreen();
  });
}

describe("the Coordinator's Staff app", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  // E-K06: Para contactar opens from Inicio; Horario keeps «Cancelar una clase».
  it("opens Buscar clienta with «Nueva clienta», beside her own tabs", async () => {
    const { screen } = await openAsCoordinator();

    expect(screen.getByTestId("client-search-new-client")).toBeOnTheScreen();
    // E-C04: «Facturas por subir» moved to her Inicio.
    expect(screen.queryByTestId("client-search-invoices")).toBeNull();
    expect(screen.queryByRole("button", { name: "Cancelar una clase" })).toBeNull();
    expect(screen.getByTestId("tab-home")).toBeOnTheScreen();
    expect(screen.getByTestId("tab-schedule")).toBeOnTheScreen();
  });

  // E-K06a: she lands on Inicio, its tiles and «Facturas por subir», no money.
  it("lands on Inicio with Para contactar, her tiles and Facturas por subir", async () => {
    const screen = await render(
      <App runtime={createStaffRuntime(routeFetcher(coordinatorRoutes()), "coordinator")} />,
    );

    expect(await screen.findByText("Nadie para contactar")).toBeOnTheScreen();
    for (const label of ["Pausas", "Días libres", "Fallas de equipos", "Clases de hoy"]) {
      expect(screen.getByText(label)).toBeOnTheScreen();
    }
    expect(screen.getByTestId("coordinator-home-invoices")).toBeOnTheScreen();
    expect(screen.queryByText(/Bs/)).toBeNull();
  });

  // E-C14: «Reservar clase» and «Registrar pago» are rows above Reservas.
  it("books for a Client and sells her a Plan from rows on her file", async () => {
    const { screen } = await openAsCoordinator();
    await openClient(screen, "luc", lucia.name);

    const rows = screen.getByTestId("client-overview-rows");
    expect(within(rows).getByRole("button", { name: "Reservar clase" })).toBeOnTheScreen();
    expect(within(rows).getByRole("button", { name: "Registrar pago" })).toBeOnTheScreen();
    expect(screen.getByTestId("client-overview-bookings")).toBeOnTheScreen();

    await fireEvent.press(within(rows).getByRole("button", { name: "Registrar pago" }));
    expect(await screen.findByText("Elige un plan")).toBeOnTheScreen();
  });

  it("offers «Nueva clienta» when the search finds no one", async () => {
    const { screen } = await openAsCoordinator();

    await fireEvent.changeText(screen.getByPlaceholderText("Nombre, teléfono o correo"), "zzz");
    await waitFor(() => {
      expect(screen.getByText("No encontramos a nadie")).toBeOnTheScreen();
    });
    expect(screen.getByTestId("client-search-empty-new-client")).toBeOnTheScreen();
  });

  it("registers a new Client with the Assistant's form, follows up her invitation and can sell", async () => {
    const invited = jest.fn();
    const { screen } = await openAsCoordinator(
      coordinatorRoutes({
        "POST /api/v1/assistant/client-invitations": (init) => {
          invited(JSON.parse(String(init?.body)));
          return jsonResponse(
            { status: "invited", clientId: "client-new", email: "ana@example.com" },
            201,
          );
        },
      }),
    );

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
      expect(screen.getByLabelText("Ana Nueva")).toBeOnTheScreen();
    });
    expect(invited).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Ana Nueva", email: "ana@example.com" }),
    );
    await waitFor(() => {
      expect(screen.getByText("Cuenta pendiente de activación")).toBeOnTheScreen();
    });
    expect(screen.getByRole("button", { name: "Reenviar enlace" })).toBeOnTheScreen();
    expect(screen.queryByText("La clienta necesita un plan activo para reservar.")).toBeNull();
    expect(
      screen.getByText("Puede comprar su plan ahora, aunque todavía no haya activado su cuenta."),
    ).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Registrar pago" })).toBeOnTheScreen();
  });

  // FIX-081: her Role in her gender, not the area name.
  it("names her Role «Coordinadora» and every Branch on Perfil", async () => {
    const { screen } = await openAsCoordinator();

    await fireEvent.press(screen.getByTestId("tab-profile"));
    await waitFor(() => {
      expect(screen.getByText("Coordinadora · Todas las sucursales")).toBeOnTheScreen();
    });
  });
});
