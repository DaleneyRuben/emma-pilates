import { cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import { notice, noticePage, staffMember } from "../test-support/usability-fixtures";

jest.setTimeout(30_000);

const reminder = notice("attendance_reminder");
const startsAt = new Date(Date.now() - 2 * 60 * 60_000);
const roster = {
  attendancePending: true,
  bookedCount: 1,
  branchName: "Achumani",
  capacity: 8,
  classTypeName: "Mat Pilates",
  endsAt: new Date(startsAt.getTime() + 50 * 60_000).toISOString(),
  sessionId: "session-1",
  startsAt: startsAt.toISOString(),
  bookings: [{ bookingId: "b-1", clientName: "Lucía Fernández", classNumber: 3 }],
};

// Tester A4 (b): a notice opened from the bell on Mi agenda takes the inbox's
// place, so «‹ Agenda» on Asistencia goes back to the Agenda it names.
describe("A notice opened from the inbox in its own tab", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("goes back to the screen under the inbox, as its back label says", async () => {
    const fetcher = routeFetcher({
      "/api/v1/staff-members/current": () => jsonResponse(staffMember("trainer", "Daniela Rojas")),
      "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 1 }),
      "/api/v1/notifications": () => jsonResponse(noticePage([reminder])),
      "/api/v1/trainer/sessions": () => jsonResponse([]),
      "/api/v1/trainer/sessions/attendance-pending": () => jsonResponse([]),
      "/api/v1/trainer/sessions/session-1/roster": () => jsonResponse(roster),
    });
    const screen = await render(<App runtime={createStaffRuntime(fetcher, "trainer")} />);
    await fireEvent.press(await screen.findByTestId("notification-bell", {}, { timeout: 10_000 }));
    await fireEvent.press(await screen.findByText(reminder.message));

    const back = await screen.findByRole("button", { name: "Volver a Agenda" });
    await fireEvent.press(back);

    await waitFor(() => expect(screen.queryByText(reminder.message)).toBeNull());
    expect(screen.getByTestId("notification-bell")).toBeOnTheScreen();
  });
});
