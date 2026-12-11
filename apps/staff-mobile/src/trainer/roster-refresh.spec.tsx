import { cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(20_000);

const minute = 60_000;

// Tester (Android, final recheck): a pull on «Quién viene» shows a booking
// made meanwhile, without leaving the screen.
describe("Trainer roster pull to refresh", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("reads the roster again on a pull and shows the new booking", async () => {
    const startsAt = new Date(Date.now() + 120 * minute).toISOString();
    const endsAt = new Date(Date.now() + 180 * minute).toISOString();
    const lucia = { bookingId: "booking-1", clientName: "Lucía Fernández", classNumber: 12 };
    const elena = { bookingId: "booking-2", clientName: "Elena Prueba", classNumber: 1 };
    let bookings = [lucia];
    const session = () => ({
      bookedCount: bookings.length,
      branchName: "Achumani",
      capacity: 8,
      classTypeName: "Mat Pilates",
      endsAt,
      sessionId: "session-1",
      startsAt,
    });
    const fetcher = routeFetcher({
      "/api/v1/trainer/sessions": () => jsonResponse([session()]),
      "/api/v1/trainer/sessions/session-1/roster": () => jsonResponse({ ...session(), bookings }),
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
    await fireEvent.press(
      await screen.findByRole(/^(button|link)$/, { name: /^(Próxima[^:]*: )?Mat Pilates,/ }),
    );
    expect(await screen.findByText("Lucía Fernández")).toBeOnTheScreen();
    expect(screen.queryByText("Elena Prueba")).toBeNull();

    bookings = [lucia, elena];
    // React Native's Jest mock keeps no props on the refresh control host, so
    // it is the scroll view's first child; the event still reaches onRefresh.
    const [refreshControl] = screen.getByTestId("roster-scroll").children;
    await fireEvent(refreshControl as Parameters<typeof fireEvent>[0], "refresh");

    await waitFor(() => expect(screen.getByText("Elena Prueba")).toBeOnTheScreen());
  });
});
