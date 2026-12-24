import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { Dimensions } from "react-native";

import App from "../../App";
import { requestedFreeze } from "../administrator/freeze-fixtures";
import { session } from "../assistant/assistant-fixtures";
import {
  balonesFault,
  faultsApi,
  reformerFault,
  withFaults,
} from "../equipment-faults/equipment-faults-test-support";
import { waiting } from "../invoices/invoices-flow-fixtures";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import { contactAlert, dayOff, staffMember } from "../test-support/usability-fixtures";

jest.setTimeout(20_000);

type Route = (init?: RequestInit) => Response;

const achumani = { id: "branch-achumani", name: "Achumani", address: "Calle 10 de Achumani" };

const carla = contactAlert({ clientId: "client-carla", name: "Carla Mendoza" });
const gabriela = contactAlert({
  clientId: "client-gabriela",
  name: "Gabriela Rojas",
  reasons: [],
  planReasons: ["plan_ends_within_5_days"],
  planEndsOn: "2026-12-01",
});
const paola = contactAlert({
  clientId: "client-paola",
  name: "Paola Quiroga",
  reasons: [],
  planReasons: ["plan_expired_not_renewed"],
  planEndsOn: "2026-11-18",
});
const rocio = contactAlert({
  clientId: "client-rocio",
  name: "Rocío Vargas",
  phone: null,
  reasons: [],
  planReasons: ["plan_expired_not_renewed"],
  planEndsOn: "2026-11-10",
});

const classToday = (id: string) => ({ ...session, id, branchId: achumani.id });

const busy: Record<string, Route> = {
  "/api/v1/administrator/contact-alerts": () =>
    jsonResponse({ items: [rocio, paola, carla, gabriela], totalItems: 4 }),
  "/api/v1/administrator/freezes": () => jsonResponse([requestedFreeze]),
  "/api/v1/administrator/days-off": () =>
    jsonResponse({
      items: [
        dayOff({ dayOffId: "day-off-old", state: "approved" }),
        dayOff({ dayOffId: "day-off-new" }),
      ],
    }),
  "/api/v1/sessions": () =>
    jsonResponse([
      classToday("session-a"),
      classToday("session-b"),
      classToday("session-c"),
      {
        ...classToday("session-cancelled"),
        cancellation: { reason: "Instructora enferma", cancelledAt: new Date().toISOString() },
      },
    ]),
  "/api/v1/staff/invoices": () =>
    jsonResponse({
      items: ["payment-1", "payment-2", "payment-3"].map((id) => ({ ...waiting, paymentId: id })),
    }),
};

const allClear: Record<string, Route> = {
  "/api/v1/administrator/contact-alerts": () => jsonResponse({ items: [], totalItems: 0 }),
  "/api/v1/administrator/freezes": () => jsonResponse([]),
  "/api/v1/administrator/days-off": () => jsonResponse({ items: [] }),
  "/api/v1/sessions": () => jsonResponse([classToday("session-a")]),
  "/api/v1/staff/invoices": () => jsonResponse({ items: [] }),
};

async function openHome(routes: Record<string, Route>, faults: unknown[] = []) {
  const fetcher = withFaults(
    routeFetcher({
      "/api/v1/staff-members/current": () =>
        jsonResponse(staffMember("coordinator", "Carolina Rivas", [achumani])),
      "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
      ...routes,
    }),
    faultsApi({ [achumani.id]: { open: faults, resolved: [] } }),
  );
  const screen = await render(<App runtime={createStaffRuntime(fetcher, "coordinator")} />);
  await screen.findByRole("header", { name: "Inicio" });
  return screen;
}

const tile = (screen: Awaited<ReturnType<typeof openHome>>, testID: string) =>
  within(screen.getByTestId(testID));

describe("the Coordinator's Inicio (E-K06)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  // Audit 2-01: a read that failed is unknown, never 0 nor «Nadie para contactar».
  it("says what did not load instead of counting it as nothing", async () => {
    let failing = true;
    const orFail = (route: Route) => (init?: RequestInit) =>
      failing ? jsonResponse({ code: "internal_error", status: 500 }, 500) : route(init);
    const screen = await openHome({
      ...allClear,
      "/api/v1/administrator/first-class": orFail(() =>
        jsonResponse({ month: "2026-12", missed: [], came: [] }),
      ),
      "/api/v1/administrator/freezes": orFail(busy["/api/v1/administrator/freezes"]!),
      "/api/v1/sessions": orFail(busy["/api/v1/sessions"]!),
    });

    expect(await screen.findByText("No pudimos cargar la lista.")).toBeOnTheScreen();
    expect(screen.queryByText("Nadie para contactar")).toBeNull();
    expect(await screen.findByText("No pudimos cargar lo de hoy.")).toBeOnTheScreen();
    expect(tile(screen, "coordinator-home-freezes").getByText("—")).toBeOnTheScreen();
    expect(tile(screen, "coordinator-home-classes").getByText("—")).toBeOnTheScreen();
    expect(tile(screen, "coordinator-home-days-off").getByText("0")).toBeOnTheScreen();

    failing = false;
    for (const retry of screen.getAllByRole("button", { name: "Reintentar" })) {
      await fireEvent.press(retry);
    }
    expect(await screen.findByText("Nadie para contactar")).toBeOnTheScreen();
    expect(await tile(screen, "coordinator-home-freezes").findByText("1")).toBeOnTheScreen();
  });

  // Audit 2-01, seen on a phone: her classes hang from her profile, so pulling asks for it too.
  it("counts her classes again once a pull reads the profile that failed", async () => {
    let failing = true;
    const screen = await openHome({
      ...busy,
      "/api/v1/staff-members/current": () =>
        failing
          ? jsonResponse({ code: "internal_error", status: 500 }, 500)
          : jsonResponse(staffMember("coordinator", "Carolina Rivas", [achumani])),
    });
    await screen.findByText("No pudimos cargar lo de hoy.");
    expect(tile(screen, "coordinator-home-classes").getByText("—")).toBeOnTheScreen();

    failing = false;
    // React Native's Jest mock leaves the refresh control as the scroll view's first child.
    const content = screen.getByTestId("coordinator-home-column").parent;
    const [refreshControl] = content?.parent?.children ?? [];
    await fireEvent(refreshControl as Parameters<typeof fireEvent>[0], "refresh");

    expect(await tile(screen, "coordinator-home-classes").findByText("3")).toBeOnTheScreen();
    expect(screen.queryByText("No pudimos cargar lo de hoy.")).toBeNull();
  });

  it("leads with the first three to contact, the most urgent first", async () => {
    const screen = await openHome(busy, [reformerFault, balonesFault]);

    expect(await screen.findByRole("header", { name: "Para contactar · 4" })).toBeOnTheScreen();
    expect(screen.getByText("Coordinadora")).toBeOnTheScreen();
    const rows = screen.getAllByTestId(/^contact-row-/).map((row) => row.props.testID);
    expect(rows).toEqual([
      "contact-row-client-gabriela",
      "contact-row-client-carla",
      "contact-row-client-paola",
    ]);
    expect(screen.getByText("Vence el mar 1 dic")).toBeOnTheScreen();
    expect(screen.getByText("Nueva · 7 días sin reservar")).toBeOnTheScreen();
    expect(screen.queryByText("Rocío Vargas")).toBeNull();
    // No money anywhere on her Inicio.
    expect(screen.queryByText(/Bs/)).toBeNull();
  });

  it("counts what waits for her in tiles, and Facturas por subir across the row", async () => {
    const screen = await openHome(busy, [reformerFault, balonesFault]);

    await waitFor(() =>
      expect(tile(screen, "coordinator-home-faults").getByText("2")).toBeTruthy(),
    );
    expect(tile(screen, "coordinator-home-freezes").getByText("1")).toBeTruthy();
    expect(tile(screen, "coordinator-home-freezes").getByText("Por aprobar")).toBeTruthy();
    expect(tile(screen, "coordinator-home-freezes").getByText("Pausas")).toBeTruthy();
    expect(
      tile(screen, "coordinator-home-freezes").getByTestId("glyph-circlePause", {
        includeHiddenElements: true,
      }),
    ).toBeTruthy();
    // Only the pending request counts.
    expect(tile(screen, "coordinator-home-days-off").getByText("1")).toBeTruthy();
    expect(tile(screen, "coordinator-home-days-off").getByText("Por aprobar")).toBeTruthy();
    expect(tile(screen, "coordinator-home-faults").getByText("Abiertas")).toBeTruthy();
    // Today's standing classes at her Branch, the Branch as the tag.
    await waitFor(() =>
      expect(tile(screen, "coordinator-home-classes").getByText("3")).toBeTruthy(),
    );
    expect(tile(screen, "coordinator-home-classes").getByText("Achumani")).toBeTruthy();
    expect(tile(screen, "coordinator-home-classes").getByText("Clases de hoy")).toBeTruthy();
    await waitFor(() =>
      expect(tile(screen, "coordinator-home-invoices").getByText("3")).toBeTruthy(),
    );
    expect(tile(screen, "coordinator-home-invoices").getByText("Facturas por subir")).toBeTruthy();
    expect(screen.queryByTestId("coordinator-home-invoices-pill")).toBeNull();
  });

  it("says nobody waits and drops the tags when all is clear (E-K06a)", async () => {
    const screen = await openHome(allClear);

    expect(await screen.findByText("Nadie para contactar")).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "Para contactar" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Ver todas" })).toBeNull();
    expect(tile(screen, "coordinator-home-freezes").getByText("0")).toBeTruthy();
    expect(screen.queryByTestId("coordinator-home-freezes-pill")).toBeNull();
    expect(screen.queryByTestId("coordinator-home-days-off-pill")).toBeNull();
    expect(screen.queryByTestId("coordinator-home-faults-pill")).toBeNull();
    expect(screen.queryByText("Por aprobar")).toBeNull();
    await waitFor(() =>
      expect(tile(screen, "coordinator-home-classes").getByText("Achumani")).toBeTruthy(),
    );
  });

  it("opens Para contactar from «Ver todas» and a Client's sheet from her row", async () => {
    const screen = await openHome(busy);

    // 344u (E-K06): the link carries its arrow, the tip on the line's end.
    const link = within(await screen.findByTestId("coordinator-home-contacts"));
    expect(link.getByTestId("chevron", { includeHiddenElements: true })).toHaveStyle({
      marginRight: expect.any(Number),
    });
    await fireEvent.press(await screen.findByTestId("contact-row-client-carla"));
    expect(await screen.findByRole("button", { name: "Llamar a Carla Mendoza" })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Cerrar" }));
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "Llamar a Carla Mendoza" })).toBeNull(),
    );

    await fireEvent.press(screen.getByRole("button", { name: "Ver todas" }));
    expect(await screen.findByRole("header", { name: "Para contactar" })).toBeOnTheScreen();
    expect(await screen.findByText("Rocío Vargas")).toBeOnTheScreen();
  });

  it("opens each tile's list over Inicio", async () => {
    const screen = await openHome(busy, [reformerFault]);

    await fireEvent.press(await screen.findByTestId("coordinator-home-freezes"));
    expect(await screen.findByRole("header", { name: "Pausas" })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: /Inicio/ }));

    await fireEvent.press(await screen.findByTestId("coordinator-home-days-off"));
    expect(await screen.findByRole("header", { name: "Días libres" })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: /Inicio/ }));

    await fireEvent.press(await screen.findByTestId("coordinator-home-faults"));
    expect(await screen.findByRole("header", { name: "Fallas de equipos" })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: /Inicio/ }));

    await fireEvent.press(await screen.findByTestId("coordinator-home-invoices"));
    expect(await screen.findByRole("header", { name: "Facturas" })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: /Inicio/ }));

    await fireEvent.press(await screen.findByTestId("coordinator-home-classes"));
    expect(await screen.findByRole("header", { name: "Horario" })).toBeOnTheScreen();
  });

  it("keeps the mosaic in a 560 column on a tablet (E-K06T)", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const screen = await openHome(busy);

    expect(await screen.findByTestId("coordinator-home-column")).toHaveStyle({ maxWidth: 560 });
    // 10A: the title and the bell keep its edges.
    expect(screen.getByTestId("root-header-content")).toHaveStyle({ maxWidth: 560 });
  });
});
