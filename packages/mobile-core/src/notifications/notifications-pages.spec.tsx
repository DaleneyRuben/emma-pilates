import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";

import { clearMobileQueryCache, MobileQueryProvider } from "../query/provider";
import { NotificationsScreen } from "./notifications-screen";

const pageSize = 50;
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    headers: { "Content-Type": "application/json" },
    status,
  });
const notice = (index: number, unread: boolean) => ({
  id: `n${index}`,
  category: "announcement",
  type: "aviso",
  title: "Aviso",
  message: `Aviso número ${index}`,
  destinationType: null,
  destinationId: null,
  createdAt: new Date(Date.now() - index * 60_000).toISOString(),
  readAt: unread ? null : new Date().toISOString(),
});

/** An inbox of `total` notices, newest first, answered 50 at a time as the API does. */
function inbox(total: number, unread: (index: number) => boolean) {
  const all = Array.from({ length: total }, (_, index) => notice(index, unread(index)));
  const server = { olderFail: false };
  const lists: string[] = [];
  const fetcher = jest.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const path = String(input);
    const read = /notifications\/(n\d+)\/read$/.exec(path)?.[1];
    if (init?.method === "POST" && read !== undefined) {
      const item = all.find(({ id }) => id === read);
      if (item !== undefined) item.readAt = new Date().toISOString();
      return Promise.resolve(new Response(null, { status: 204 }));
    }
    if (path.includes("unread-count")) {
      return Promise.resolve(json({ unread: all.filter(({ readAt }) => readAt === null).length }));
    }
    lists.push(path);
    const start = Number(new URL(path, "https://api.test").searchParams.get("cursor") ?? 0);
    if (start > 0 && server.olderFail) return Promise.resolve(json({}, 500));
    const end = start + pageSize;
    return Promise.resolve(
      json({
        items: all.slice(start, end),
        hasMore: end < total,
        nextCursor: end < total ? String(end) : null,
      }),
    );
  }) as unknown as typeof globalThis.fetch;
  return { fetcher, lists, server };
}

const open = async (fetcher: typeof globalThis.fetch) => {
  const screen = await render(
    <MobileQueryProvider>
      <NotificationsScreen fetcher={fetcher} onBack={jest.fn()} onOpen={jest.fn()} />
    </MobileQueryProvider>,
  );
  await screen.findByText("Aviso número 0");
  return screen;
};
type Screen = Awaited<ReturnType<typeof open>>;
const settle = () => act(async () => new Promise((done) => setTimeout(done, 100)));
const scrollTo = async (screen: Screen, y: number) => {
  await fireEvent.scroll(screen.getByTestId("notifications-scroll"), {
    nativeEvent: {
      contentOffset: { x: 0, y },
      contentSize: { height: 5_000, width: 390 },
      layoutMeasurement: { height: 700, width: 390 },
    },
  });
  await settle();
};

// V11-20: the API answers 50 at a time, and what came after the first 50
// could not be reached, read or marked.
describe("an inbox of more than one page", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("brings the older notices as she nears the end of the list", async () => {
    const { fetcher, lists } = inbox(120, () => false);
    const screen = await open(fetcher);
    await settle();
    await scrollTo(screen, 100);
    expect(lists).toEqual(["/api/v1/notifications?limit=50"]);

    await scrollTo(screen, 4_000);
    expect(screen.getByText("Aviso número 99")).toBeOnTheScreen();
    expect(screen.queryByText("Aviso número 100")).toBeNull();

    await scrollTo(screen, 4_200);
    expect(screen.getByText("Aviso número 119")).toBeOnTheScreen();

    await scrollTo(screen, 4_300);
    expect(lists).toHaveLength(3);
  });

  it("lists every unread notice the bell counts, wherever it is", async () => {
    const { fetcher } = inbox(53, (index) => index >= 50);
    const screen = await open(fetcher);

    expect(await screen.findByText("Nuevas · 3")).toBeOnTheScreen();
    expect(screen.getByText("Marcar leídas")).toBeOnTheScreen();

    await fireEvent.press(screen.getByText("Aviso número 52"));
    await waitFor(() => expect(screen.getByText("Nuevas · 2")).toBeOnTheScreen());
    expect(screen.getByText("Aviso número 52")).toBeOnTheScreen();
  });

  it("keeps the list when an older page fails, and asks for it again", async () => {
    const { fetcher, server } = inbox(80, () => false);
    const screen = await open(fetcher);
    server.olderFail = true;
    await scrollTo(screen, 4_000);
    expect(screen.getByText("Aviso número 0")).toBeOnTheScreen();
    expect(screen.queryByText("No pudimos cargar tus notificaciones.")).toBeNull();

    server.olderFail = false;
    await scrollTo(screen, 4_100);
    expect(screen.getByText("Aviso número 79")).toBeOnTheScreen();
  });
});
