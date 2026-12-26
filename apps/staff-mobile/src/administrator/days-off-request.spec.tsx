import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { Dimensions } from "react-native";
import { clearMobileQueryCache, createMemoryPushPlatform } from "@pilates/mobile-core";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import { staffMember } from "../test-support/usability-fixtures";
import { daysOffPath, daysOffRoutes, evaluationsPath, request } from "./admin-reviews-fixtures";

jest.setTimeout(30_000);

type Route = (init?: RequestInit) => Response;
type Role = "administrator" | "coordinator";
const noticeId = "11111111-1111-4111-8111-111111111111";

const approvePath = `POST ${daysOffPath}/${request.dayOffId}/approve`;
const rejectPath = `POST ${daysOffPath}/${request.dayOffId}/reject`;

// E-D44: «Días libres por aprobar» opens the request over Inicio.
async function openRequest(role: Role = "administrator", extra: Record<string, Route> = {}) {
  const device = createMemoryPushPlatform();
  const fetcher = routeFetcher({
    "/api/v1/staff-members/current": () =>
      jsonResponse(
        staffMember(role, role === "administrator" ? "Paola Mendoza" : "Carolina Rivas"),
      ),
    "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 1 }),
    "/api/v1/notifications": () => jsonResponse({ items: [], hasMore: false, nextCursor: null }),
    "/api/v1/administrator/payments/pending": () => jsonResponse([]),
    "/api/v1/administrator/contact-alerts": () => jsonResponse({ items: [], totalItems: 0 }),
    "PUT /api/v1/notifications/devices/current": () => new Response(null, { status: 204 }),
    [`POST /api/v1/notifications/${noticeId}/read`]: () => new Response(null, { status: 204 }),
    ...daysOffRoutes(extra),
  });
  const screen = await render(
    <App
      runtime={createStaffRuntime(fetcher, role, {
        installationIdentifier: () => Promise.resolve("installation-1"),
        pushPlatform: device.platform,
      })}
    />,
  );
  await waitFor(() => expect(screen.getByTestId("tab-profile")).toBeOnTheScreen(), {
    timeout: 10_000,
  });
  await act(async () =>
    device.tap({
      notificationId: noticeId,
      type: "day_off_requested",
      destinationType: "day_off",
      destinationId: request.dayOffId,
    }),
  );
  await screen.findByRole("header", { name: "Días libres" });
  await screen.findByText("Gabriela Rojas");
  return { fetcher, screen };
}

describe("Días libres (E-D44/D44a)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  it("shows who asks, for which days, and the evaluations it touches", async () => {
    const { fetcher, screen } = await openRequest();

    expect(screen.getByRole("button", { name: /Inicio/ })).toBeOnTheScreen();
    const hero = within(screen.getByTestId("days-off-hero"));
    expect(hero.getByText("Gabriela Rojas")).toBeOnTheScreen();
    expect(hero.getByText("GR")).toBeOnTheScreen();
    expect(hero.getByText("Pide días libres del lun 14 al mié 16 dic (3 días)")).toBeOnTheScreen();
    // OQ-23 (a): a paid evaluation is released, never cancelled.
    expect(
      screen.getByLabelText("Si apruebas: avisamos a cada clienta para que elija otro horario"),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText("Motivo: Congreso de nutrición")).toBeOnTheScreen();
    expect(screen.queryByText(/se cancelan/)).toBeNull();

    expect(await screen.findByText("Evaluaciones afectadas")).toBeOnTheScreen();
    const isabel = within(screen.getByTestId("days-off-evaluation-ev-isabel"));
    expect(isabel.getByText("Isabel Arce")).toBeOnTheScreen();
    expect(isabel.getByText("lun 14 dic · 10:30")).toBeOnTheScreen();
    expect(isabel.getByText("Pagada")).toBeOnTheScreen();
    expect(
      within(screen.getByTestId("days-off-evaluation-ev-sofia")).getByText("Incluida"),
    ).toBeOnTheScreen();
    const evaluationsCall = fetcher.mock.calls
      .map(([input]) => String(input))
      .find((url) => url.startsWith(evaluationsPath));
    expect(evaluationsCall).toContain("nutritionistStaffMemberId=staff-gabriela");
    expect(evaluationsCall).toContain(`from=${encodeURIComponent("2026-12-14T04:00:00.000Z")}`);
    expect(evaluationsCall).toContain(`until=${encodeURIComponent("2026-12-17T04:00:00.000Z")}`);

    expect(screen.getByRole("button", { name: "Aprobar" })).toBeOnTheScreen();
    // E-D44 (owner decision 10): refusing is the outline in Destructivo.
    expect(screen.getByRole("button", { name: "Rechazar" })).toHaveStyle({
      borderColor: "#A04640",
    });
  });

  // Audit 2-161: approving cancels them, so she sees them first.
  it("does not approve until the affected evaluations are on screen", async () => {
    let failing = true;
    const { screen } = await openRequest("administrator", {
      [evaluationsPath]: () =>
        failing
          ? jsonResponse({ code: "internal_error", status: 500 }, 500)
          : jsonResponse({ items: [], page: 1, pageSize: 100, totalItems: 0 }),
    });

    expect(await screen.findByText("No pudimos cargar las evaluaciones.")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Aprobar" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Rechazar" })).toBeEnabled();

    failing = false;
    await fireEvent.press(screen.getByRole("button", { name: "Reintentar" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Aprobar" })).toBeEnabled());
    expect(screen.queryByText("No pudimos cargar las evaluaciones.")).toBeNull();
  });

  it("approves the request", async () => {
    const approve = jest.fn(() => new Response(null, { status: 204 }));
    const { screen } = await openRequest("administrator", { [approvePath]: approve });

    await fireEvent.press(screen.getByRole("button", { name: "Aprobar" }));

    await waitFor(() => expect(approve).toHaveBeenCalledTimes(1));
    expect(await screen.findByText("Aprobaste los días libres de Gabriela.")).toBeOnTheScreen();
  });

  it("says in red when the request was already decided", async () => {
    const { screen } = await openRequest("administrator", {
      [approvePath]: () => jsonResponse({ code: "day_off_decided" }, 409),
    });

    await fireEvent.press(screen.getByRole("button", { name: "Aprobar" }));

    expect(await screen.findByText("Este pedido ya fue decidido.")).toBeOnTheScreen();
  });

  it("rejects with a reason for her (E-D44a)", async () => {
    const reject = jest.fn<Response, [RequestInit?]>(() => new Response(null, { status: 204 }));
    const { screen } = await openRequest("administrator", { [rejectPath]: reject });

    await fireEvent.press(screen.getByRole("button", { name: "Rechazar" }));

    expect(await screen.findByRole("header", { name: "Rechazar el pedido" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: /Días libres/ })).toBeOnTheScreen();
    const row = within(screen.getByTestId("days-off-reject-row"));
    expect(row.getByText("Gabriela Rojas")).toBeOnTheScreen();
    expect(row.getByText("Del lun 14 al mié 16 dic")).toBeOnTheScreen();
    expect(row.getByText("3 días")).toBeOnTheScreen();
    // E-D44a (344u): her reason is a field, with no lines.
    expect(screen.getByTestId("days-off-reject-reason")).not.toHaveStyle({ borderTopWidth: 1 });
    const confirm = screen.getByRole("button", { name: "Rechazar el pedido" });
    expect(confirm).toBeDisabled();
    // Audit 2-162: filled at 40 % until she writes the reason.
    expect(confirm).toHaveStyle({ backgroundColor: "#93615D", opacity: 0.4 });

    await fireEvent.changeText(screen.getByLabelText("Motivo para Gabriela"), "Hay mucha demanda.");
    await fireEvent.press(screen.getByRole("button", { name: "Rechazar el pedido" }));

    await waitFor(() => expect(reject).toHaveBeenCalledTimes(1));
    expect(JSON.parse(String(reject.mock.calls[0]?.[0]?.body))).toEqual({
      reason: "Hay mucha demanda.",
    });
    expect(await screen.findByText("Rechazaste el pedido de Gabriela.")).toBeOnTheScreen();
  });

  // Tester BUG9: the list leaves out a rejected request, so the screen keeps what she decided.
  it("shows the rejected request with its state and reason", async () => {
    let rejected = false;
    const { screen } = await openRequest("administrator", {
      [daysOffPath]: () => jsonResponse({ items: rejected ? [] : [request] }),
      [rejectPath]: () => {
        rejected = true;
        return new Response(null, { status: 204 });
      },
    });

    await fireEvent.press(screen.getByRole("button", { name: "Rechazar" }));
    await fireEvent.changeText(
      await screen.findByLabelText("Motivo para Gabriela"),
      "Hay mucha demanda.",
    );
    await fireEvent.press(screen.getByRole("button", { name: "Rechazar el pedido" }));

    expect(await screen.findByText("Rechazaste el pedido de Gabriela.")).toBeOnTheScreen();
    const hero = within(await screen.findByTestId("days-off-hero"));
    expect(hero.getByText("Pidió días libres del lun 14 al mié 16 dic (3 días)")).toBeOnTheScreen();
    const data = within(screen.getByTestId("days-off-data"));
    expect(data.getByText("Rechazado")).toBeOnTheScreen();
    expect(data.getByText("Hay mucha demanda.")).toBeOnTheScreen();
    expect(screen.queryByText("Este pedido ya no existe.")).toBeNull();
    expect(screen.queryByRole("button", { name: "Aprobar" })).toBeNull();
  });

  it("goes back from the refusal to the request", async () => {
    const { screen } = await openRequest();

    await fireEvent.press(screen.getByRole("button", { name: "Rechazar" }));
    await fireEvent.press(await screen.findByRole("button", { name: /Días libres/ }));

    expect(await screen.findByRole("button", { name: "Aprobar" })).toBeOnTheScreen();
  });

  it("opens the same request for the Coordinator from her Inicio", async () => {
    const { screen } = await openRequest("coordinator");

    expect(screen.getByRole("button", { name: /Inicio/ })).toBeOnTheScreen();
    expect(await screen.findAllByText("Pagada")).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Aprobar" })).toBeOnTheScreen();
  });

  it("keeps the request in a 560 column on a tablet (E-D44T)", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const { screen } = await openRequest();

    expect(screen.getAllByTestId("review-column").at(-1)).toHaveStyle({ maxWidth: 560 });
  });
});
