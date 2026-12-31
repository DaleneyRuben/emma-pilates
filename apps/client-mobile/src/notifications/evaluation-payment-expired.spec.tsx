import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache, createMemoryPushPlatform } from "@pilates/mobile-core";

import App from "../../App";
import { baseRoutes, page } from "../evaluations/evaluation-test-support";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(30_000);

const notice = {
  id: "11111111-1111-4111-8111-111111111111",
  category: "booking_schedule",
  type: "evaluation_payment_expired",
  title: "Evaluación cancelada",
  message: "No revisamos tu pago a tiempo. Si ya pagaste, escríbenos.",
  destinationType: "evaluation",
  destinationId: "22222222-2222-4222-8222-222222222222",
  createdAt: new Date().toISOString(),
  readAt: null,
};

async function openApp() {
  const device = createMemoryPushPlatform();
  const fetcher = routeFetcher({
    ...baseRoutes(),
    "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 1 }),
    "/api/v1/notifications?limit=50": () => jsonResponse(page([notice])),
    [`POST /api/v1/notifications/${notice.id}/read`]: () => new Response(null, { status: 204 }),
    "PUT /api/v1/notifications/devices/current": () => new Response(null, { status: 204 }),
  });
  await render(
    <App
      runtime={createClientRuntime(fetcher, {
        installationIdentifier: () => Promise.resolve("installation-1"),
        pushPlatform: device.platform,
      })}
    />,
  );
  await waitFor(() => expect(screen.getByTestId("tab-booking")).toBeOnTheScreen(), {
    timeout: 10_000,
  });
  return device;
}

const openInbox = async () => {
  await openApp();
  await fireEvent.press(await screen.findByRole("button", { name: /Notificaciones/ }));
  await screen.findByText(notice.message);
};

// V07-04 (01-V07-04): her payment lapsed and took the appointment with it. Every
// way into the notice lands where she picks another time, not on the lost one.
describe("the notice of an evaluation whose payment lapsed", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  const landsOnTheSlots = async () => {
    expect(await screen.findByText("Reserva tu evaluación")).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "Evaluación nutricional" })).toBeOnTheScreen();
    expect(screen.queryByText("Tu cita")).toBeNull();
  };

  it("offers «Elegir otro horario» under it", async () => {
    await openInbox();
    expect(screen.getByTestId("glyph-leaf", { includeHiddenElements: true })).toBeTruthy();

    await fireEvent.press(screen.getByText("Elegir otro horario"));

    await landsOnTheSlots();
  });

  it("opens the times from the notice itself", async () => {
    await openInbox();

    await fireEvent.press(screen.getByText(notice.message));

    await landsOnTheSlots();
  });

  it("opens the times from the push", async () => {
    const device = await openApp();

    await act(async () =>
      device.tap({
        notificationId: notice.id,
        type: notice.type,
        destinationType: notice.destinationType,
        destinationId: notice.destinationId,
      }),
    );

    await landsOnTheSlots();
  });
});
