import { act, cleanup, fireEvent, render } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import { staffMember } from "../test-support/usability-fixtures";

jest.setTimeout(30_000);

const pageSize = 50;
const notice = (index: number, unread: boolean) => ({
  id: `n${index}`,
  category: "announcement",
  type: `aviso_${index}`,
  title: `Aviso ${index}`,
  message: `Aviso número ${index}`,
  destinationType: null,
  destinationId: null,
  createdAt: new Date(Date.now() - index * 60_000).toISOString(),
  readAt: unread ? null : new Date().toISOString(),
});

/** Opens Notificaciones over `total` notices, answered 50 at a time as the API does. */
async function openInbox(total: number, unread: (index: number) => boolean) {
  const all = Array.from({ length: total }, (_, index) => notice(index, unread(index)));
  const base = routeFetcher({
    "/api/v1/staff-members/current": () => jsonResponse(staffMember("trainer", "Daniela Rojas")),
    "/api/v1/trainer/sessions": () => jsonResponse([]),
    "/api/v1/notifications/unread-count": () =>
      jsonResponse({ unread: all.filter(({ readAt }) => readAt === null).length }),
  });
  const lists: string[] = [];
  const fetcher = ((input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), "https://api.test");
    if (url.pathname !== "/api/v1/notifications") return base(input, init);
    lists.push(url.search);
    const start = Number(url.searchParams.get("cursor") ?? 0);
    const end = start + pageSize;
    const hasMore = end < total;
    return Promise.resolve(
      jsonResponse({
        items: all.slice(start, end),
        hasMore,
        nextCursor: hasMore ? String(end) : null,
      }),
    );
  }) as typeof globalThis.fetch;
  const screen = await render(<App runtime={createStaffRuntime(fetcher, "trainer")} />);
  await fireEvent.press(await screen.findByTestId("tab-profile", {}, { timeout: 10_000 }));
  await fireEvent.press(await screen.findByRole("button", { name: /Notificaciones/ }));
  await screen.findByText("Aviso número 0");
  return { lists, screen };
}

// V11-20: what came after the first 50 could not be reached, read or marked.
describe("the team's Notificaciones with more than one page", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("brings the older notices near the end of the list", async () => {
    const { lists, screen } = await openInbox(80, () => false);
    expect(screen.queryByText("Aviso número 50")).toBeNull();
    const before = lists.length;

    await fireEvent.scroll(screen.getByTestId("notifications-scroll"), {
      nativeEvent: {
        contentOffset: { x: 0, y: 4_000 },
        contentSize: { height: 5_000, width: 390 },
        layoutMeasurement: { height: 700, width: 390 },
      },
    });
    expect(await screen.findByText("Aviso número 79")).toBeOnTheScreen();
    expect(lists.slice(before)).toEqual(["?limit=50&cursor=50"]);
  });

  it("lists an unread notice the bell counts, however old", async () => {
    const { screen } = await openInbox(53, (index) => index === 52);
    expect(await screen.findByText("Aviso número 52")).toBeOnTheScreen();
    expect(screen.getByText("Marcar todo leído")).toBeOnTheScreen();
    await act(async () => new Promise((done) => setTimeout(done, 100)));
  });
});
