import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(30_000);

const minute = 60_000;
// Thursday 3 Dec 2026, 08:40 in La Paz (UTC−4): today's 08:00 class ends at 08:50.
const during = new Date("2026-12-03T12:40:00.000Z");
const endsAt = "2026-12-03T12:50:00.000Z";

// The server flags the class once it has ended (BG-4), as the API does.
const mat = () => ({
  attendancePending: Date.now() >= new Date(endsAt).getTime(),
  bookedCount: 4,
  branchName: "Achumani",
  capacity: 8,
  classTypeName: "Mat Pilates",
  endsAt,
  sessionId: "today-1",
  startsAt: "2026-12-03T12:00:00.000Z",
});

async function openAgenda() {
  const fetcher = routeFetcher({
    "/api/v1/trainer/sessions": () => jsonResponse([mat()]),
    "/api/v1/trainer/sessions/attendance-pending": () => jsonResponse([]),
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
  const screen = await render(<App runtime={createStaffRuntime(fetcher)} />);
  await waitFor(() => expect(screen.getByTestId("agenda-session-today-1")).toBeOnTheScreen());
  expect(screen.queryByTestId("pending-attendance-card")).toBeNull();
  return screen;
}

async function expectPendingCard(screen: Awaited<ReturnType<typeof openAgenda>>) {
  const card = within(await screen.findByTestId("pending-attendance-card"));
  expect(card.getByText("Falta tomar asistencia")).toBeOnTheScreen();
  expect(card.getByText("Terminó a las 08:50")).toBeOnTheScreen();
}

// Tester observation (2026-12-10): a class that ends while Mi agenda is open
// turns into «Falta tomar asistencia» without relaunching the app.
describe("Mi agenda when today's class ends while it is open", () => {
  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ["nextTick", "queueMicrotask", "setImmediate"] });
    jest.setSystemTime(during);
  });

  afterEach(async () => {
    jest.useRealTimers();
    await cleanup();
    clearMobileQueryCache();
  });

  it("shows the pending card after a pull", async () => {
    const screen = await openAgenda();
    jest.setSystemTime(new Date(during.getTime() + 15 * minute));

    const [control] = screen.getByTestId("agenda-scroll").children;
    if (typeof control === "string") throw new Error("The control is the first child");
    await fireEvent(control, "refresh");

    await expectPendingCard(screen);
  });

  it("shows the pending card when she comes back to the tab", async () => {
    const screen = await openAgenda();
    jest.setSystemTime(new Date(during.getTime() + 15 * minute));

    await fireEvent.press(screen.getByTestId("tab-profile"));
    await fireEvent.press(screen.getByTestId("tab-agenda"));

    await expectPendingCard(screen);
  });

  it("asks again when the class ends, with no pull", async () => {
    const screen = await openAgenda();

    await act(async () => {
      jest.advanceTimersByTime(11 * minute);
    });

    await expectPendingCard(screen);
  });
});
