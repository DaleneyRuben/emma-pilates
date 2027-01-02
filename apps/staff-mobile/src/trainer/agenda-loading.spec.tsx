import { cleanup, render, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { Dimensions } from "react-native";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(20_000);

const never = () => new Promise<Response>(() => {});

const renderLoadingAgenda = () => {
  const routes = routeFetcher({
    "/api/v1/staff-members/current": () =>
      jsonResponse({
        id: "staff-1",
        name: "Daniela Rojas",
        email: "daniela@example.com",
        phone: null,
        role: "trainer",
        branches: [],
      }),
    "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
  });
  // Every day of the schedule stays pending.
  const fetcher = ((input: RequestInfo | URL, init?: RequestInit) =>
    String(input).startsWith("/api/v1/trainer/sessions")
      ? never()
      : routes(input, init)) as typeof globalThis.fetch;
  return render(<App runtime={createStaffRuntime(fetcher)} />);
};

// E-A12 / E-A12T: the next class's card first, then the week, a title and
// three rows; on a tablet all of it in the 560 centred column.
describe("Mi agenda while it loads", () => {
  afterEach(async () => {
    jest.restoreAllMocks();
    await cleanup();
    clearMobileQueryCache();
  });

  it("puts the main card above the week, then a title and three rows", async () => {
    const screen = await renderLoadingAgenda();

    const loading = await screen.findByTestId("agenda-loading");
    expect(loading.children[0]).toBe(within(loading).getByTestId("skeleton-main-card"));
    expect(within(loading).getByTestId("skeleton-main-card")).toHaveStyle({ height: 150 });
    // STA-046: without the screen's height the rows were not drawn on a phone.
    expect(loading).toHaveStyle({ flex: 1 });
    const progress = within(loading).getByRole("progressbar", { name: "Cargando agenda" });
    expect(within(progress).getByTestId("skeleton-title")).toBeOnTheScreen();
    expect(within(progress).getAllByTestId("skeleton-row")).toHaveLength(3);
  });

  it("keeps the loading agenda in the centred column on a tablet", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const screen = await renderLoadingAgenda();

    expect(await screen.findByTestId("agenda-loading")).toHaveStyle({
      alignSelf: "center",
      maxWidth: 560,
    });
    // 10A: the greeting keeps the column's edges.
    expect(screen.getByTestId("root-header-content")).toHaveStyle({ maxWidth: 560 });
  });
});
