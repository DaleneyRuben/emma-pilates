import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache, createMemoryPushPlatform } from "@pilates/mobile-core";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(30_000);

const notificationId = "11111111-1111-4111-8111-111111111111";
const paymentId = "22222222-2222-4222-8222-222222222222";

function administratorFetcher() {
  return routeFetcher({
    "/api/v1/staff-members/current": () =>
      jsonResponse({
        id: "staff-1",
        name: "Paola Mendoza",
        email: "paola.mendoza@example.com",
        phone: null,
        role: "administrator",
        branches: [],
      }),
    "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 2 }),
    "/api/v1/administrator/payments/pending": () => jsonResponse([]),
    [`POST /api/v1/notifications/${notificationId}/read`]: () =>
      new Response(null, { status: 204 }),
    "PUT /api/v1/notifications/devices/current": () => new Response(null, { status: 204 }),
    "/api/v1/notifications": () => jsonResponse({ items: [], hasMore: false, nextCursor: null }),
  });
}

async function renderAdministrator(device = createMemoryPushPlatform()) {
  const fetcher = administratorFetcher();
  const screen = await render(
    <App
      runtime={createStaffRuntime(fetcher, "administrator", {
        installationIdentifier: () => Promise.resolve("installation-1"),
        pushPlatform: device.platform,
      })}
    />,
  );
  await waitFor(() => expect(screen.getByTestId("tab-profile")).toBeOnTheScreen(), {
    timeout: 10_000,
  });
  return { device, fetcher, screen };
}

describe("Staff push notifications (NOT-002)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("registers this installation and keeps the badge on the unread count", async () => {
    const { device, fetcher } = await renderAdministrator();

    await waitFor(() =>
      expect(fetcher).toHaveBeenCalledWith(
        "/api/v1/notifications/devices/current",
        expect.objectContaining({ method: "PUT" }),
      ),
    );
    await waitFor(() => expect(device.state.badgeCounts.at(-1)).toBe(2));
  });

  it("opens the submitted payment from a tapped push", async () => {
    const { device, screen } = await renderAdministrator();

    await act(async () =>
      device.tap({
        notificationId,
        type: "payment_submitted",
        destinationType: "payment",
        destinationId: paymentId,
      }),
    );

    await waitFor(() => expect(screen.getByText("Revisar pago")).toBeOnTheScreen());
  });

  // E-D43: «Venta con error» names the sale; it opens the report, not Confirmar pago.
  it("opens the sale mistake from a tapped push", async () => {
    const { device, screen } = await renderAdministrator();

    await act(async () =>
      device.tap({
        notificationId,
        type: "sale_mistake_reported",
        destinationType: "payment",
        destinationId: paymentId,
      }),
    );

    await waitFor(() => expect(screen.getByTestId("stub-sale-mistake")).toBeOnTheScreen());
    expect(screen.queryByText("Revisar pago")).toBeNull();
  });

  // ADR-0067: Staff see the explanation when their role's home first loads.
  it("offers notifications once the role's home loads", async () => {
    const { screen } = await renderAdministrator(createMemoryPushPlatform("undetermined"));

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Activar notificaciones" })).toBeOnTheScreen(),
    );
  });

  it("offers nothing to Staff who already decided", async () => {
    const { screen } = await renderAdministrator(createMemoryPushPlatform("denied"));

    await act(async () => undefined);
    expect(screen.queryByRole("button", { name: "Activar notificaciones" })).toBeNull();
  });

  // E-F06a: the denied notice is the kit aviso with the bell and its link inside.
  it("draws the denied notice as the kit aviso with the bell and Abrir Ajustes", async () => {
    const { screen } = await renderAdministrator(createMemoryPushPlatform("denied"));

    await fireEvent.press(await screen.findByRole("button", { name: /Notificaciones/ }));
    const notice = await screen.findByTestId("notifications-denied-notice");
    expect(notice).toHaveStyle({
      backgroundColor: "#FFFBFB",
      borderRadius: 14,
      paddingVertical: 10,
    });
    expect(within(notice).getByTestId("glyph-bell", { includeHiddenElements: true })).toBeTruthy();
    expect(within(notice).getByRole("button", { name: "Abrir Ajustes" })).toBeOnTheScreen();
    expect(within(notice).getByText(/Las notificaciones están desactivadas/)).toHaveStyle({
      fontSize: 14,
    });
  });

  // P01 (v2): the staff sheet speaks to the team, not to a Client.
  it("asks for notifications with the team's own title and text", async () => {
    const { screen } = await renderAdministrator(createMemoryPushPlatform("undetermined"));

    await waitFor(() => expect(screen.getByTestId("push-permission-sheet")).toBeOnTheScreen());
    expect(screen.getByText("Entérate al momento")).toBeOnTheScreen();
    expect(
      screen.getByText(
        "Te avisamos apenas cambie una clase, llegue una reserva o haya un pago por revisar.",
      ),
    ).toBeOnTheScreen();
    // Audit SA-09 (E-A11): the 40×4 rosa 300 grabber, the bell on a 56 pt rosa 100 disc.
    const sheet = within(screen.getByTestId("push-permission-sheet"));
    expect(sheet.getByTestId("sheet-grabber")).toHaveStyle({
      backgroundColor: "#DAB9AB",
      height: 4,
    });
    expect(sheet.getByTestId("push-permission-disc")).toHaveStyle({
      backgroundColor: "#F9E7DF",
      height: 56,
    });
  });

  // Owner, TestFlight 1.3.0: a push sent before sign-out badged the icon.
  it("keeps the app icon's badge empty while nobody is signed in", async () => {
    const device = createMemoryPushPlatform();
    const runtime = createStaffRuntime(routeFetcher({}), "administrator", {
      pushPlatform: device.platform,
    });
    runtime.sessionManager.restore = jest.fn().mockResolvedValue(null);
    await render(<App runtime={runtime} />);

    await waitFor(() => expect(device.state.badgeCounts).toEqual([0]));
    await act(async () => device.receive());
    expect(device.state.badgeCounts).toEqual([0, 0]);
  });
});
