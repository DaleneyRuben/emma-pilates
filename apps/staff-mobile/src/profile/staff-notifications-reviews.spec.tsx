import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(30_000);

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const paymentId = "22222222-2222-4222-8222-222222222222";
const feedbackId = "44444444-4444-4444-8444-444444444444";

const review = (
  outcome: "pending" | "approved",
  clientName: string,
  decidedByName: string | null = null,
) => ({
  subject: "payment",
  clientName,
  planName: "Trimestral 36 clases",
  amountCentavos: 186_200,
  startsOn: null,
  endsOn: null,
  outcome,
  decidedByName,
  decidedAt: decidedByName === null ? null : minutesAgo(15),
});

const items = [
  {
    id: "p1",
    category: "subscription_payment",
    type: "payment_submitted",
    title: "Comprobante por revisar",
    message: "Tienes un comprobante de pago pendiente de revisión.",
    destinationType: "payment",
    destinationId: paymentId,
    createdAt: minutesAgo(20),
    readAt: null,
    review: review("pending", "Ana Pérez"),
    feedback: null,
  },
  {
    id: "p2",
    category: "subscription_payment",
    type: "payment_submitted",
    title: "Comprobante por revisar",
    message: "Tienes un comprobante de pago pendiente de revisión.",
    destinationType: "payment",
    destinationId: "33333333-3333-4333-8333-333333333333",
    createdAt: minutesAgo(60),
    readAt: minutesAgo(15),
    review: review("approved", "Sofía Paredes", "Gabriela Rojas"),
    feedback: null,
  },
  {
    id: "c1",
    category: "booking_schedule",
    type: "session_cancelled",
    title: "Clase cancelada",
    message: "Se canceló Reformer Pilates del sáb 21 nov.",
    destinationType: null,
    destinationId: null,
    createdAt: minutesAgo(90),
    readAt: null,
    review: null,
    feedback: null,
  },
  {
    id: "f1",
    category: "announcement",
    type: "feedback_received",
    title: "Comentario nuevo",
    message: "Llegó un problema desde la app de clientas.",
    destinationType: "feedback",
    destinationId: feedbackId,
    createdAt: minutesAgo(30),
    readAt: null,
    review: null,
    feedback: {
      feedbackId,
      authorName: "Lucía Vargas",
      type: "problem",
      app: "client",
      excerpt: "No encuentro dónde ver mi lista de espera desde Inicio…",
    },
  },
];

async function openNotifications(listed: readonly object[] = items) {
  const calls: string[] = [];
  const fetcher = routeFetcher({
    "/api/v1/staff-members/current": () =>
      jsonResponse({
        id: "staff-1",
        name: "Ana Torres",
        email: "ana@example.com",
        phone: null,
        role: "administrator",
        branches: [],
      }),
    "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 2 }),
    "/api/v1/notifications": () =>
      jsonResponse({ items: listed, hasMore: false, nextCursor: null }),
    "/api/v1/administrator/payments/pending": () => jsonResponse([]),
    [`/api/v1/administrator/feedback/${feedbackId}`]: () =>
      jsonResponse({
        id: feedbackId,
        app: "client",
        role: "client",
        type: "problem",
        text: "No encuentro dónde ver mi lista de espera desde Inicio.",
        appVersion: "1.1.0",
        appBuild: "12",
        platform: "ios",
        osVersion: "26.2",
        status: "new",
        changeNote: null,
        senderEmail: "lucia@example.com",
        senderName: "Lucía Vargas",
        senderClientId: null,
        senderGender: null,
        createdAt: minutesAgo(30),
        triagedAt: null,
      }),
    "DELETE /api/v1/notifications/c1": () => {
      calls.push("DELETE c1");
      return new Response(null, { status: 204 });
    },
    "DELETE /api/v1/notifications/p2": () => {
      calls.push("DELETE p2");
      return new Response(null, { status: 204 });
    },
    "POST /api/v1/notifications/p2/restore": () => {
      calls.push("POST p2/restore");
      return new Response(null, { status: 204 });
    },
  });
  const screen = await render(<App runtime={createStaffRuntime(fetcher, "administrator")} />);
  await waitFor(() => expect(screen.getByTestId("tab-profile")).toBeOnTheScreen(), {
    timeout: 10_000,
  });
  await fireEvent.press(screen.getByTestId("tab-profile"));
  await fireEvent.press(await screen.findByRole("button", { name: /Notificaciones/ }));
  await waitFor(() => expect(screen.getByText("Por revisar")).toBeOnTheScreen());
  return { calls, screen };
}

// Walkthrough n.º 12 (E-F07) and n.º 10 (E-F15).
describe("Staff Notificaciones for the Administrator", () => {
  afterEach(async () => {
    jest.restoreAllMocks();
    await cleanup();
    clearMobileQueryCache();
  });

  it("lists pending reviews on top and decided ones below, dimmed and without a chevron", async () => {
    const { screen } = await openNotifications();

    expect(screen.getByText("Ana Pérez · Trimestral 36 clases · Bs 1.862")).toBeOnTheScreen();
    expect(screen.getByText("Comprobante por confirmar")).toBeOnTheScreen();
    expect(screen.getByText("Ya revisados")).toBeOnTheScreen();
    expect(
      screen.getByText("Pago de Sofía Paredes confirmado por Gabriela · hace 15 minutos"),
    ).toBeOnTheScreen();
    expect(
      screen.queryByRole("button", { name: /Pago de Sofía Paredes confirmado/ }),
    ).not.toBeOnTheScreen();
    expect(screen.queryByText(/comprobantes recibidos/)).not.toBeOnTheScreen();
    // Board E-F07 (audit E24): a pending review leads with its kind's icon on a disc.
    const pending = within(screen.getByTestId("review-pending"));
    expect(pending.getAllByTestId("review-disc").length).toBeGreaterThan(0);
    expect(
      pending.getAllByTestId("glyph-money", { includeHiddenElements: true }).length,
    ).toBeGreaterThan(0);
  });

  // V07-04: a list left open past the hour cannot go on saying the payment lapses.
  it("stops saying a payment lapses when its hour comes on an open screen", async () => {
    const start = Date.now();
    const every = jest.spyOn(globalThis, "setInterval");
    const { screen } = await openNotifications([
      {
        ...items[0]!,
        type: "payment_expiring",
        review: {
          ...review("pending", "Carla Mendoza"),
          expiresAt: new Date(start + 60_000).toISOString(),
        },
      },
    ]);
    expect(screen.getByText(/^Comprobante por confirmar · vence (hoy|mañana) a las/)).toBeTruthy();

    jest.spyOn(Date, "now").mockReturnValue(start + 61_000);
    await act(async () => {
      for (const [tick, delay] of every.mock.calls) if (delay === 30_000) (tick as () => void)();
    });

    expect(screen.getByText("Comprobante por confirmar")).toBeOnTheScreen();
  });

  it("opens the payment review from a pending one", async () => {
    const { screen } = await openNotifications();

    await fireEvent.press(
      screen.getByRole("button", { name: /^Ana Pérez · Trimestral 36 clases · Bs 1.862/ }),
    );

    await waitFor(() => expect(screen.queryByText("Por revisar")).not.toBeOnTheScreen());
  });

  it("removes another notice with a swipe and offers «Deshacer»", async () => {
    const { calls, screen } = await openNotifications();

    await fireEvent.press(
      within(screen.getByTestId("notification-swipe-c1")).getByRole("button", {
        name: "Borrar",
        includeHiddenElements: true,
      }),
    );

    await waitFor(() =>
      expect(screen.queryByText("Se canceló Reformer Pilates del sáb 21 nov.")).toBeNull(),
    );
    expect(screen.getByText("Notificación borrada")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Deshacer" })).toBeOnTheScreen();
    await waitFor(() => expect(calls).toEqual(["DELETE c1"]));
  });

  // Testing session (#10, E-F15, iPad): «Deshacer» after removing a «Ya
  // revisados» notice closed the toast but never restored it.
  it("brings a removed decided review back with «Deshacer»", async () => {
    const { calls, screen } = await openNotifications();

    await fireEvent.press(
      within(screen.getByTestId("notification-swipe-p2")).getByRole("button", {
        name: "Borrar",
        includeHiddenElements: true,
      }),
    );
    await waitFor(() => expect(calls).toEqual(["DELETE p2"]));
    await fireEvent.press(screen.getByRole("button", { name: "Deshacer" }));

    await waitFor(() => expect(calls).toEqual(["DELETE p2", "POST p2/restore"]));
    expect(screen.getByTestId("notification-swipe-p2")).toBeOnTheScreen();
  });

  // Walkthrough n.º 11 (E-F20): a comment's notice says who wrote it and how
  // it begins, and opens that comment.
  it("opens the comment from its notice", async () => {
    const { screen } = await openNotifications();

    await fireEvent.press(
      screen.getByText(
        "Lucía Vargas · Problema: «No encuentro dónde ver mi lista de espera desde Inicio…»",
      ),
    );

    expect(await screen.findByText("Clienta · lucia@example.com")).toBeOnTheScreen();
  });
});
