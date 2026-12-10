import { cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../App";
import { allRows, staffPay, staffPayPath } from "./administrator/salaries/salaries-test-support";
import { createStaffRuntime, jsonResponse, routeFetcher } from "./test-support";
import { notice as roundTwoNotice, noticePage } from "./test-support/usability-fixtures";

jest.setTimeout(30_000);

const notice = (destinationType: string, message: string, destinationId: string | null = null) => ({
  items: [
    {
      id: "n1",
      category: "booking_schedule",
      type: "session_cancelled",
      title: "Aviso",
      message,
      destinationType,
      destinationId,
      createdAt: new Date(Date.now() - 60_000).toISOString(),
      readAt: null,
    },
  ],
  hasMore: false,
  nextCursor: null,
});

const profile = (role: string) => ({
  id: "staff-1",
  name: "Emma Vargas",
  email: "emma.vargas@example.com",
  phone: null,
  role,
  branches: [],
});

async function openNoticeAndTap(
  role: "trainer" | "nutritionist" | "administrator",
  destinationType: string,
  agendaMarker: string,
  destinationId: string | null = null,
) {
  const fetcher = routeFetcher({
    "/api/v1/staff-members/current": () => jsonResponse(profile(role)),
    "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 1 }),
    "/api/v1/notifications": () =>
      jsonResponse(
        notice(destinationType, "Tu clase de Mat Pilates de hoy 07:00 se canceló.", destinationId),
      ),
    "/api/v1/administrator/payments/pending": () => jsonResponse([]),
    [staffPayPath]: () => jsonResponse(staffPay(allRows)),
    "/api/v1/trainer/sessions": () => jsonResponse([]),
    "/api/v1/nutritionist/evaluations": () =>
      jsonResponse({ items: [], hasMore: false, nextCursor: null }),
  });
  const screen = await render(<App runtime={createStaffRuntime(fetcher, role)} />);
  await waitFor(() => expect(screen.getByTestId("tab-profile")).toBeOnTheScreen(), {
    timeout: 10_000,
  });
  await fireEvent.press(screen.getByTestId("tab-profile"));
  await waitFor(() =>
    expect(screen.getByRole("button", { name: /Notificaciones/ })).toBeOnTheScreen(),
  );
  await fireEvent.press(screen.getByRole("button", { name: /Notificaciones/ }));
  await waitFor(() =>
    expect(screen.getByText("Tu clase de Mat Pilates de hoy 07:00 se canceló.")).toBeOnTheScreen(),
  );
  await fireEvent.press(screen.getByText("Tu clase de Mat Pilates de hoy 07:00 se canceló."));
  await waitFor(() => expect(screen.getByText(agendaMarker)).toBeOnTheScreen());
  expect(screen.queryByText("Tu clase de Mat Pilates de hoy 07:00 se canceló.")).toBeNull();
}

describe("Staff notification destinations", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("opens Mi agenda from a trainer_schedule notice", async () => {
    await openNoticeAndTap("trainer", "trainer_schedule", "Hoy no tienes clases");
  });

  it("opens the Nutritionist agenda from a nutritionist_agenda notice", async () => {
    await openNoticeAndTap("nutritionist", "nutritionist_agenda", "No tienes evaluaciones");
  });

  it("opens the submitted payment from an Administrator's payment notice", async () => {
    await openNoticeAndTap(
      "administrator",
      "payment",
      "Confirmar pago",
      "22222222-2222-4222-8222-222222222222",
    );
  });

  // Owner, 2026-11-28: «Ya puedes pagarle a Sofía» opens her salary to pay.
  it("opens the salary to pay from an Administrator's staff_pay_statement notice", async () => {
    await openNoticeAndTap(
      "administrator",
      "staff_pay_statement",
      "9 evaluaciones × Bs 50",
      "statement-sofia",
    );
  });

  it("opens the Client from an Assistant's client notice", async () => {
    const clientId = "33333333-3333-4333-8333-333333333333";
    const fetcher = routeFetcher({
      "/api/v1/staff-members/current": () =>
        jsonResponse({
          id: "staff-3",
          name: "Camila Rojas",
          email: "camila.rojas@example.com",
          phone: null,
          role: "assistant",
          branches: [{ id: "branch-centro", name: "Centro" }],
        }),
      "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 1 }),
      "/api/v1/notifications": () =>
        jsonResponse(
          notice("client", "Nuevo pago en efectivo confirmado para Lucía Fernández.", clientId),
        ),
      [`/api/v1/assistant/clients/${clientId}`]: () =>
        jsonResponse({
          client: {
            id: clientId,
            name: "Lucía Fernández",
            email: "lucia@example.com",
            phone: null,
            accountStatus: "active",
          },
          subscription: { status: "none", subscription: null },
          nextBooking: null,
          recentHistory: [],
          creditAvailableCentavos: 0,
        }),
    });
    const screen = await render(<App runtime={createStaffRuntime(fetcher, "assistant")} />);
    await waitFor(() => expect(screen.getByTestId("tab-profile")).toBeOnTheScreen(), {
      timeout: 10_000,
    });
    await fireEvent.press(screen.getByTestId("tab-profile"));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /Notificaciones/ })).toBeOnTheScreen(),
    );
    await fireEvent.press(screen.getByRole("button", { name: /Notificaciones/ }));
    await waitFor(() =>
      expect(
        screen.getByText("Nuevo pago en efectivo confirmado para Lucía Fernández."),
      ).toBeOnTheScreen(),
    );
    await fireEvent.press(
      screen.getByText("Nuevo pago en efectivo confirmado para Lucía Fernández."),
    );

    await waitFor(() => expect(screen.getByLabelText("Lucía Fernández")).toBeOnTheScreen());
    expect(
      screen.queryByText("Nuevo pago en efectivo confirmado para Lucía Fernández."),
    ).toBeNull();
  });

  // E-D43: the inbox tells «Venta con error» from a payment to confirm by its type.
  it("opens the sale mistake, not Confirmar pago, from an Administrator's notice", async () => {
    const paymentId = "22222222-2222-4222-8222-222222222222";
    const mistake = roundTwoNotice("sale_mistake_reported", { destinationId: paymentId });
    const fetcher = routeFetcher({
      "/api/v1/staff-members/current": () => jsonResponse(profile("administrator")),
      "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 1 }),
      "/api/v1/notifications": () => jsonResponse(noticePage([mistake])),
      "/api/v1/administrator/payments/pending": () => jsonResponse([]),
    });
    const screen = await render(<App runtime={createStaffRuntime(fetcher, "administrator")} />);
    await fireEvent.press(await screen.findByTestId("tab-profile", {}, { timeout: 10_000 }));
    await fireEvent.press(await screen.findByRole("button", { name: /Notificaciones/ }));
    await fireEvent.press(await screen.findByText(mistake.message));

    expect(await screen.findByRole("header", { name: "Venta con error" })).toBeOnTheScreen();
    expect(fetcher).toHaveBeenCalledWith(
      `/api/v1/assistant/payments/${paymentId}/mistake-report`,
      expect.anything(),
    );
  });
});
