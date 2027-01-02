import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import type { ReactNode } from "react";
import { Dimensions } from "react-native";

import { clearMobileQueryCache, MobileQueryProvider } from "../query/provider";
import { NotificationsScreen, type NotificationsScreenProps } from "./notifications-screen";
import { PushNotificationsContext } from "./push-notifications";
import { WideScreens } from "../ui/tablet-layout";
import { colors } from "../ui/tokens";

const now = () => new Date("2026-09-22T15:00:00.000Z");

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    headers: { "Content-Type": "application/json" },
    status,
  });
}

function notification(id: string, message: string, createdAt: string, readAt: string | null) {
  return {
    id,
    category: "booking_schedule",
    type: "session_cancelled",
    title: "Aviso",
    message,
    destinationType: "session",
    destinationId: `session-${id}`,
    createdAt,
    readAt,
  };
}

const items = [
  notification(
    "n1",
    "Tu clase de Reformer Pilates fue cancelada.",
    "2026-09-22T14:20:00.000Z",
    null,
  ),
  notification(
    "n2",
    "¡Tienes un cupo! Te promovimos de la lista de espera.",
    "2026-09-22T13:00:00.000Z",
    null,
  ),
  notification(
    "n3",
    "Tu plan vence en 3 días.",
    "2026-09-21T22:05:00.000Z",
    "2026-09-21T23:00:00.000Z",
  ),
  notification(
    "n4",
    "Recordatorio: tu evaluación nutricional es mañana.",
    "2026-09-20T12:00:00.000Z",
    "2026-09-20T13:00:00.000Z",
  ),
];

function createFetcher(pages: unknown[]) {
  let listCalls = 0;
  return jest.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const path = typeof input === "string" ? input : input.toString();
    const method = init?.method?.toUpperCase() ?? "GET";
    if (method === "GET" && path.startsWith("/api/v1/notifications")) {
      const page = pages[Math.min(listCalls, pages.length - 1)];
      listCalls += 1;
      return Promise.resolve(jsonResponse(page));
    }
    if (method === "POST" && path === "/api/v1/notifications/read-all") {
      return Promise.resolve(jsonResponse({ marked: 2 }));
    }
    if (method === "POST" && /\/read$/.test(path)) {
      return Promise.resolve(jsonResponse({ marked: 1 }));
    }
    return Promise.resolve(jsonResponse({ code: "not_found" }, 404));
  }) as unknown as jest.Mock & typeof globalThis.fetch;
}

async function renderScreen(
  fetcher: typeof globalThis.fetch,
  onOpen = jest.fn(),
  actionFor?: NotificationsScreenProps["actionFor"],
) {
  const screen = await render(
    <MobileQueryProvider>
      <NotificationsScreen
        actionFor={actionFor}
        fetcher={fetcher}
        now={now}
        onBack={jest.fn()}
        onOpen={onOpen}
      />
    </MobileQueryProvider>,
  );
  return screen;
}

describe("NotificationsScreen", () => {
  afterEach(() => {
    cleanup();
    clearMobileQueryCache();
  });

  it("groups new and earlier notifications with relative times (C2 C)", async () => {
    const screen = await renderScreen(createFetcher([{ items, hasMore: false, nextCursor: null }]));

    await waitFor(() => {
      expect(screen.getByText("Nuevas · 2")).toBeOnTheScreen();
    });
    expect(screen.getByText("Anteriores")).toBeOnTheScreen();
    expect(screen.getByText("Hace 40 minutos")).toBeOnTheScreen();
    expect(screen.getByText("Hace 2 horas")).toBeOnTheScreen();
    expect(screen.getByText("Ayer, 18:05")).toBeOnTheScreen();
    expect(screen.getByText("Hace 2 días")).toBeOnTheScreen();
    // Audit row 12 (C19): a small outline pill with its check, not an underlined word.
    expect(screen.getByRole("button", { name: "Marcar leídas" })).toHaveStyle({
      backgroundColor: colors.card,
      borderColor: colors.borderStrong,
      borderWidth: 1,
      minHeight: 44,
    });
    expect(
      within(screen.getByTestId("notifications-mark-read")).getByTestId("glyph-check", {
        includeHiddenElements: true,
      }),
    ).toBeOnTheScreen();
  });

  // FIX-082: notices written before the backend formatted its dates still
  // hold an ISO date; the inbox reads it like the others.
  it("writes a stored ISO date as day and month", async () => {
    const stale = notification(
      "n5",
      "Tu plan está congelado hasta el 2026-11-15.",
      "2026-09-19T12:00:00.000Z",
      "2026-09-19T13:00:00.000Z",
    );
    const screen = await renderScreen(
      createFetcher([{ items: [...items, stale], hasMore: false, nextCursor: null }]),
    );

    await waitFor(() => {
      expect(
        screen.getByText("Tu plan está congelado hasta el 15 de noviembre."),
      ).toBeOnTheScreen();
    });
    expect(screen.queryByText(/2026-11-15/)).toBeNull();
  });

  // FIX-082: a hairline between the notices of a section.
  it("splits the notices of a section with a hairline", async () => {
    const screen = await renderScreen(createFetcher([{ items, hasMore: false, nextCursor: null }]));

    await waitFor(() => expect(screen.getByText("Anteriores")).toBeOnTheScreen());
    // Two unread and two earlier notices: one hairline inside each section.
    expect(screen.getAllByTestId("notification-divider")).toHaveLength(2);
  });

  it("refetches the inbox on a pull (UX-004)", async () => {
    const screen = await renderScreen(
      createFetcher([
        { items: items.slice(2), hasMore: false, nextCursor: null },
        { items, hasMore: false, nextCursor: null },
      ]),
    );
    await waitFor(() => expect(screen.getByText("Anteriores")).toBeOnTheScreen());
    expect(screen.queryByText(/^Nuevas/)).not.toBeOnTheScreen();

    const [control] = screen.getByTestId("notifications-scroll").children;
    if (typeof control === "string") throw new Error("The control is the first child");
    await fireEvent(control, "refresh");

    await waitFor(() => expect(screen.getByText("Nuevas · 2")).toBeOnTheScreen());
  });

  it("marks a notification read when opened and reports its destination", async () => {
    const fetcher = createFetcher([{ items, hasMore: false, nextCursor: null }]);
    const onOpen = jest.fn();
    const screen = await renderScreen(fetcher, onOpen);

    await waitFor(() => {
      expect(screen.getByText("Tu clase de Reformer Pilates fue cancelada.")).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByText("Tu clase de Reformer Pilates fue cancelada."));

    await waitFor(() => {
      expect(fetcher).toHaveBeenCalledWith(
        "/api/v1/notifications/n1/read",
        expect.objectContaining({ method: "POST" }),
      );
    });
    expect(onOpen).toHaveBeenCalledWith(
      expect.objectContaining({ id: "n1", destinationType: "session" }),
    );
  });

  // C2 C: the app gives a notice its direct action; using it reads the notice.
  it("offers the app's direct action under a notice and marks it read", async () => {
    const fetcher = createFetcher([{ items, hasMore: false, nextCursor: null }]);
    const onPress = jest.fn();
    const onOpen = jest.fn();
    const screen = await renderScreen(fetcher, onOpen, (item) =>
      item.id === "n1" ? { label: "Reservar otra clase", onPress } : null,
    );

    await fireEvent.press(await screen.findByRole("button", { name: "Reservar otra clase" }));

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onOpen).not.toHaveBeenCalled();
    await waitFor(() => {
      expect(fetcher).toHaveBeenCalledWith(
        "/api/v1/notifications/n1/read",
        expect.objectContaining({ method: "POST" }),
      );
    });
    expect(screen.getAllByRole("button", { name: "Reservar otra clase" })).toHaveLength(1);
  });

  it("marks every notification read and hides the action once nothing is unread", async () => {
    const readItems = items.map((item) => ({
      ...item,
      readAt: item.readAt ?? "2026-09-22T15:00:00.000Z",
    }));
    const fetcher = createFetcher([
      { items, hasMore: false, nextCursor: null },
      { items: readItems, hasMore: false, nextCursor: null },
    ]);
    const screen = await renderScreen(fetcher);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Marcar leídas" })).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: "Marcar leídas" }));

    await waitFor(() => {
      expect(fetcher).toHaveBeenCalledWith(
        "/api/v1/notifications/read-all",
        expect.objectContaining({ method: "POST" }),
      );
    });
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Marcar leídas" })).not.toBeOnTheScreen();
    });
    expect(screen.queryByText(/^Nuevas/)).not.toBeOnTheScreen();
  });

  // Audit 2-181 (answer R11).
  it("says so when they could not be marked", async () => {
    const answers = createFetcher([{ items, hasMore: false, nextCursor: null }]);
    const fetcher = jest.fn((input: RequestInfo | URL, init?: RequestInit) =>
      String(input).endsWith("/read-all")
        ? Promise.resolve(new Response("{}", { status: 500 }))
        : answers(input, init),
    );
    const screen = await renderScreen(fetcher);

    await fireEvent.press(await screen.findByRole("button", { name: "Marcar leídas" }));

    expect(await screen.findByText("No pudimos marcarlas como leídas.")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Marcar leídas" })).toBeOnTheScreen();
  });

  it("keeps saying so until none is left unread, and not again with the next notice", async () => {
    const readAt = "2026-09-22T15:00:00.000Z";
    const page = (list: typeof items) => ({ items: list, hasMore: false, nextCursor: null });
    let list = items;
    const fetcher = jest.fn((input: RequestInfo | URL, init?: RequestInit) =>
      init?.method === "POST"
        ? Promise.resolve(new Response("{}", { status: 500 }))
        : Promise.resolve(jsonResponse(page(list))),
    );
    const screen = await renderScreen(fetcher);
    const pull = () =>
      act(async () =>
        screen.getByTestId("notifications-scroll").props.refreshControl.props.onRefresh(),
      );
    await fireEvent.press(await screen.findByRole("button", { name: "Marcar leídas" }));
    await screen.findByText("No pudimos marcarlas como leídas.");

    // Reading one that the server refuses too leaves the failure in sight.
    await fireEvent.press(screen.getByText("Tu clase de Reformer Pilates fue cancelada."));
    expect(screen.getByText("No pudimos marcarlas como leídas.")).toBeOnTheScreen();

    list = items.map((item) => ({ ...item, readAt }));
    await pull();
    await waitFor(() => {
      expect(screen.queryByText("No pudimos marcarlas como leídas.")).toBeNull();
    });
    list = [notification("n9", "Aviso nuevo.", readAt, null), ...list];
    await pull();
    expect(await screen.findByText("Aviso nuevo.")).toBeOnTheScreen();
    expect(screen.queryByText("No pudimos marcarlas como leídas.")).toBeNull();
  });

  // Round 2 (C19b, C19g, 19Tb): the empty inbox has no button; the header goes back.
  it("offers no button in the empty state", async () => {
    const screen = await renderScreen(
      createFetcher([{ items: [], hasMore: false, nextCursor: null }]),
    );

    expect(await screen.findByText("No tienes notificaciones.")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Volver al inicio" })).toBeNull();
  });

  it("shows the empty state without the mark-all action", async () => {
    const screen = await renderScreen(
      createFetcher([{ items: [], hasMore: false, nextCursor: null }]),
    );

    await waitFor(() => {
      expect(screen.getByText("No tienes notificaciones.")).toBeOnTheScreen();
    });
    // Redesign (kit `states.cjs`): a state stands on the ground with a serif `titulo-bloque` title.
    expect(screen.getByText("No tienes notificaciones.")).toHaveStyle({
      fontFamily: "FiraSans_600SemiBold",
      fontSize: 20,
    });
    // Boards C19b/19Tb: the side drawing in the 148 pt white disc, not a bell.
    expect(screen.getByTestId("empty-state-illustration")).toHaveStyle({ height: 168, width: 240 });
    expect(
      screen.queryByTestId("empty-state-icon-bell", { includeHiddenElements: true }),
    ).toBeNull();
    // C19b (§3.6): the drawing and one sentence, no second line.
    expect(
      screen.queryByText("Aquí te avisaremos sobre tus clases, pagos y evaluaciones."),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "Marcar leídas" })).not.toBeOnTheScreen();
  });

  it("points to the system settings once notifications are denied", async () => {
    const openSettings = jest.fn();
    const screen = await render(
      <MobileQueryProvider>
        <PushNotificationsContext.Provider
          value={{ permissionStatus: "denied", offerPermission: jest.fn(), openSettings }}
        >
          <NotificationsScreen
            fetcher={createFetcher([{ items, hasMore: false, nextCursor: null }])}
            now={now}
            onBack={jest.fn()}
          />
        </PushNotificationsContext.Provider>
      </MobileQueryProvider>,
    );

    // Round 2 (C19b, C19h): one short sentence.
    await waitFor(() => {
      expect(screen.getByText("Las notificaciones están desactivadas.")).toBeOnTheScreen();
    });
    // C19b: the kit aviso (white strip, bell, compacto) with its 44 pt link inside.
    const notice = screen.getByTestId("notifications-denied-notice");
    expect(notice).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderRadius: 14,
      paddingVertical: 10,
    });
    expect(within(notice).getByTestId("glyph-bell", { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText(/Las notificaciones están desactivadas/)).toHaveStyle({ fontSize: 14 });
    expect(within(notice).getByRole("button", { name: "Abrir Ajustes" })).toHaveStyle({
      minHeight: 44,
    });
    await fireEvent.press(screen.getByRole("button", { name: "Abrir Ajustes" }));
    expect(openSettings).toHaveBeenCalled();
  });

  // CLI-075 (C19b): with an empty list it ran across the whole tablet.
  it("keeps the notice in the title's column with no notifications on a tablet", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ fontScale: 1, height: 834, scale: 2, width: 1194 });
    const screen = await render(
      <WideScreens>
        <MobileQueryProvider>
          <PushNotificationsContext.Provider
            value={{
              permissionStatus: "denied",
              offerPermission: jest.fn(),
              openSettings: jest.fn(),
            }}
          >
            <NotificationsScreen
              fetcher={createFetcher([{ items: [], hasMore: false, nextCursor: null }])}
              now={now}
              onBack={jest.fn()}
            />
          </PushNotificationsContext.Provider>
        </MobileQueryProvider>
      </WideScreens>,
    );

    await screen.findByText("No tienes notificaciones.");
    const column = screen.getByTestId("tablet-column");
    expect(column).toHaveStyle({ maxWidth: 640 });
    expect(within(column).getByTestId("notifications-denied-notice")).toBeOnTheScreen();
    jest.restoreAllMocks();
  });

  it("shows no settings notice while notifications are allowed or not yet asked", async () => {
    const screen = await renderScreen(createFetcher([{ items, hasMore: false, nextCursor: null }]));

    await waitFor(() => {
      expect(screen.getByText("Nuevas · 2")).toBeOnTheScreen();
    });
    expect(screen.queryByRole("button", { name: "Abrir Ajustes" })).not.toBeOnTheScreen();
  });
});

// Follow-up 289 (19T): the Client's tablet page keeps the inbox in a centred
// 640 pt column; the Staff app, without `WideScreens`, keeps its phone frame.
describe("NotificationsScreen on a tablet", () => {
  afterEach(() => {
    cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  const renderAt = async (wrapper?: (props: { children: ReactNode }) => ReactNode) => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ fontScale: 1, height: 1194, scale: 2, width: 834 });
    const fetcher = createFetcher([{ items, hasMore: false, nextCursor: null }]);
    const screen = await render(
      <MobileQueryProvider>
        <NotificationsScreen fetcher={fetcher} now={now} onBack={jest.fn()} />
      </MobileQueryProvider>,
      { wrapper },
    );
    await waitFor(() =>
      expect(screen.getByText("Tu clase de Reformer Pilates fue cancelada.")).toBeOnTheScreen(),
    );
    return screen;
  };

  it("centres the inbox in a 640 pt column on a Client tablet page", async () => {
    const screen = await renderAt(WideScreens);

    expect(screen.getByTestId("tablet-column")).toHaveStyle({ alignSelf: "center", maxWidth: 640 });
  });

  it("keeps the Staff app's inbox at full width on a tablet", async () => {
    const screen = await renderAt();

    expect(screen.queryByTestId("tablet-column")).toBeNull();
  });
});
