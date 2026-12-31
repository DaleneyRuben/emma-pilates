import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react-native";
import { formatListDate } from "@pilates/api-contracts";
import { clearMobileQueryCache, formatStartTime } from "@pilates/mobile-core";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(30_000);

const minute = 60_000;
const day = 24 * 60 * minute;

const person = (id: string, name: string, role: string) => ({
  id,
  accountId: `${id}-account`,
  name,
  email: `${id}@example.com`,
  phone: null,
  role,
  gender: "female",
  branches: [],
  branchIds: [],
  status: "active",
  activationExpiresAt: null,
});
const administrator = person("staff-1", "Paola Mendoza", "administrator");
const trainer = person("staff-2", "Daniela Ortiz", "trainer");

const classFrom = (sessionId: string, daysAgo: number) => {
  const startsAt = new Date(Date.now() - daysAgo * day);
  return {
    attendancePending: true,
    bookedCount: 1,
    branchName: "Achumani",
    capacity: 8,
    classTypeName: "Mat Pilates",
    endsAt: new Date(startsAt.getTime() + 50 * minute).toISOString(),
    sessionId,
    startsAt: startsAt.toISOString(),
  };
};
const monthsAgo = classFrom("months-ago", 200);
const weeksAgo = classFrom("weeks-ago", 40);

// V03-05 (11-V03-05): a Trainer is not deactivated while a class of hers has no
// attendance, and the way out the web names is «Ver la app como…». However old
// the class is, an Administrator has to reach it there and save it.
describe("an old class's attendance through «Ver la app como…»", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("lists a class from months ago and saves it", async () => {
    let current = administrator;
    let pending = [monthsAgo, weeksAgo];
    const saved: unknown[] = [];
    const impersonation = {
      id: "impersonation-1",
      staffMemberId: trainer.id,
      staffMemberName: trainer.name,
      role: "trainer" as const,
      gender: "female" as const,
      expiresAt: new Date(Date.now() + 30 * minute).toISOString(),
    };
    const roster = (item: typeof monthsAgo) => () =>
      jsonResponse({
        ...item,
        bookings: [{ bookingId: "booking-1", clientName: "Lucía Fernández", classNumber: 12 }],
      });
    const runtime = createStaffRuntime(
      routeFetcher({
        "/api/v1/staff-members/current": () => jsonResponse(current),
        "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
        "/api/v1/administrator/payments/pending": () => jsonResponse([]),
        "/api/v1/administrator/staff-members": () =>
          jsonResponse({ items: [administrator, trainer], page: 1, pageSize: 100, totalItems: 2 }),
        "/api/v1/branches": () => jsonResponse([]),
        "/api/v1/trainer/sessions": () => jsonResponse([]),
        "/api/v1/trainer/sessions/attendance-pending": () => jsonResponse(pending),
        "/api/v1/trainer/sessions/months-ago/roster": roster(monthsAgo),
        "POST /api/v1/impersonations": () => jsonResponse(impersonation, 201),
        "POST /api/v1/sessions/months-ago/attendance": (init?: RequestInit) => {
          saved.push(JSON.parse(String(init?.body)));
          pending = [weeksAgo];
          return new Response(null, { status: 201 });
        },
      }),
      "administrator",
    );
    runtime.sessionManager.refresh = jest
      .fn()
      .mockResolvedValue({ accountId: trainer.accountId, role: "trainer", impersonation });
    await render(<App runtime={runtime} />);

    await waitFor(() => expect(screen.getByTestId("tab-profile")).toBeOnTheScreen(), {
      timeout: 10_000,
    });
    await fireEvent.press(screen.getByTestId("tab-profile"));
    await fireEvent.press(await screen.findByRole("button", { name: "Ver la app como…" }));
    await fireEvent.press(await screen.findByRole("button", { name: trainer.name }));
    current = trainer;
    await fireEvent.press(screen.getByTestId("view-as-confirm"));

    // Her agenda leads with the oldest one, and counts the other.
    const card = within(await screen.findByTestId("pending-attendance-card"));
    expect(
      card.getByText(
        `${formatListDate(monthsAgo.startsAt)} · terminó a las ${formatStartTime(monthsAgo.endsAt)}`,
      ),
    ).toBeOnTheScreen();
    expect(card.getByText("+1 clase más sin asistencia")).toBeOnTheScreen();

    await fireEvent.press(card.getByRole("link", { name: /Tomar asistencia$/ }));
    await fireEvent.press(await screen.findByRole("button", { name: "Lucía Fernández: Asistió" }));
    await fireEvent.press(screen.getByRole("button", { name: "Guardar asistencia" }));

    expect(await screen.findByText("Asistencia guardada")).toBeOnTheScreen();
    expect(JSON.stringify(saved)).toContain("booking-1");
    await waitFor(() =>
      expect(
        within(screen.getByTestId("pending-attendance-card")).getByText(
          new RegExp(formatListDate(weeksAgo.startsAt)),
        ),
      ).toBeOnTheScreen(),
    );
  });
});
