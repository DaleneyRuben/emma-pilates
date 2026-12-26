import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { formatListDate } from "@pilates/api-contracts";
import { clearMobileQueryCache, formatStartTime } from "@pilates/mobile-core";
import { Dimensions } from "react-native";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(30_000);

const minute = 60_000;
const day = 24 * 60 * minute;

const session = (sessionId: string, classTypeName: string, offset: number, pending = false) => {
  const startsAt = new Date(Date.now() + offset);
  return {
    attendancePending: pending,
    bookedCount: 4,
    branchName: "Achumani",
    capacity: 8,
    classTypeName,
    endsAt: new Date(startsAt.getTime() + 50 * minute).toISOString(),
    sessionId,
    startsAt: startsAt.toISOString(),
  };
};

const oldest = session("old-1", "Mat Pilates", -2 * day, true);
const second = session("old-2", "Reformer Pilates", -day, true);
const endedToday = session("today-1", "Mat Pilates", -120 * minute, true);
const later = session("today-2", "Reformer Pilates", 120 * minute);

function renderAgenda(earlier = [oldest, second], failing = () => false) {
  let pending = earlier;
  const roster = (item: typeof oldest) => () =>
    jsonResponse({
      ...item,
      bookings: [
        { bookingId: `${item.sessionId}-b`, clientName: "Lucía Fernández", classNumber: 3 },
      ],
    });
  const fetcher = routeFetcher({
    "/api/v1/trainer/sessions": () => jsonResponse([endedToday, later]),
    "/api/v1/trainer/sessions/attendance-pending": () =>
      failing()
        ? jsonResponse({ code: "internal_error", status: 500 }, 500)
        : jsonResponse(pending),
    "/api/v1/trainer/sessions/old-1/roster": roster(oldest),
    "/api/v1/trainer/sessions/old-2/roster": roster(second),
    "/api/v1/trainer/sessions/today-1/roster": roster(endedToday),
    "POST /api/v1/sessions/old-1/attendance": () => {
      pending = pending.filter((item) => item.sessionId !== "old-1");
      return new Response(null, { status: 201 });
    },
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
  return render(<App runtime={createStaffRuntime(fetcher)} />);
}

const title = (item: typeof oldest) => `${formatStartTime(item.startsAt)} · ${item.classTypeName}`;

// Owner round 4 (follow-up 336, E-I14–E-I14d, E-I14T–E-I14dT): the agenda's
// card shows the oldest class without attendance, the others wait in a sheet.
describe("Mi agenda with classes without attendance", () => {
  afterEach(async () => {
    jest.restoreAllMocks();
    await cleanup();
    clearMobileQueryCache();
  });

  it("leads with the oldest class, tagged, and counts the others", async () => {
    const screen = await renderAgenda();

    const card = within(await screen.findByTestId("pending-attendance-card"));
    expect(card.getByText("Falta tomar asistencia")).toBeOnTheScreen();
    expect(card.getByText(title(oldest))).toBeOnTheScreen();
    expect(
      card.getByText(
        `${formatListDate(oldest.startsAt)} · terminó a las ${formatStartTime(oldest.endsAt)}`,
      ),
    ).toBeOnTheScreen();
    expect(card.getByText("4/8 reservas")).toBeOnTheScreen();
    expect(card.getByText("+2 clases más sin asistencia")).toBeOnTheScreen();
    expect(card.getByRole("link", { name: /Tomar asistencia$/ })).toBeOnTheScreen();
    // One main card: today's next class is a row while attendance is owed.
    expect(screen.queryByTestId("next-class-hero")).toBeNull();
    const list = within(screen.getByTestId("class-list"));
    expect(list.getByText(formatStartTime(later.startsAt))).toBeOnTheScreen();
    // Today's ended class wears the tag in its places' spot.
    const row = within(screen.getByTestId("agenda-session-today-1"));
    expect(row.getByText("Falta tomar asistencia")).toBeOnTheScreen();
    expect(row.queryByText("4/8 reservas")).toBeNull();
  });

  it("lists every class without attendance in the sheet, each opening its attendance", async () => {
    const screen = await renderAgenda();

    await fireEvent.press(
      await screen.findByRole("button", { name: "+2 clases más sin asistencia" }),
    );
    const sheet = within(await screen.findByTestId("pending-attendance-sheet"));
    expect(sheet.getByText("Clases sin asistencia")).toBeOnTheScreen();
    expect(sheet.getByLabelText("3 sin asistencia")).toBeOnTheScreen();
    expect(sheet.getByText(/^Márcalas antes del \S+ 8 \S+$/)).toBeOnTheScreen();
    expect(sheet.getByText(`${formatListDate(second.startsAt)} · Achumani`)).toBeOnTheScreen();
    expect(sheet.getByText(`${formatListDate(endedToday.startsAt)} · Achumani`)).toBeOnTheScreen();
    expect(sheet.getAllByText("50 min")).toHaveLength(3);

    await fireEvent.press(sheet.getByTestId("pending-attendance-row-old-2"));
    expect(await screen.findByRole("button", { name: "Guardar asistencia" })).toBeOnTheScreen();
    expect(screen.queryByTestId("pending-attendance-sheet")).toBeNull();
  });

  it("moves the card to the next class once the oldest is saved", async () => {
    const screen = await renderAgenda();

    await fireEvent.press(await screen.findByRole("link", { name: /Tomar asistencia$/ }));
    await fireEvent.press(await screen.findByRole("button", { name: "Lucía Fernández: Asistió" }));
    await fireEvent.press(screen.getByRole("button", { name: "Guardar asistencia" }));

    await waitFor(() => expect(screen.getByText("Asistencia guardada")).toBeOnTheScreen());
    const card = within(await screen.findByTestId("pending-attendance-card"));
    await waitFor(() => expect(card.getByText(title(second))).toBeOnTheScreen());
    expect(card.getByText("+1 clase más sin asistencia")).toBeOnTheScreen();
  });

  // Common cause A: earlier classes that did not load are not «none».
  it("says the earlier classes did not load and keeps today's", async () => {
    let failing = true;
    const screen = await renderAgenda(undefined, () => failing);

    expect(await screen.findByText("No pudimos cargar las asistencias.")).toBeOnTheScreen();
    expect(
      within(screen.getByTestId("pending-attendance-card")).getByText(title(endedToday)),
    ).toBeOnTheScreen();

    failing = false;
    await fireEvent.press(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText(title(oldest))).toBeOnTheScreen();
    expect(screen.queryByText("No pudimos cargar las asistencias.")).toBeNull();
  });

  it("says only when today's class ended when it is the one left, with no count", async () => {
    const screen = await renderAgenda([]);

    const card = within(await screen.findByTestId("pending-attendance-card"));
    expect(card.getByText(title(endedToday))).toBeOnTheScreen();
    expect(card.getByText(`Terminó a las ${formatStartTime(endedToday.endsAt)}`)).toBeOnTheScreen();
    expect(card.queryByText(/sin asistencia$/)).toBeNull();
  });

  it("keeps one centred column on a tablet while attendance is owed", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const screen = await renderAgenda();

    expect(await screen.findByTestId("pending-attendance-card")).toBeOnTheScreen();
    expect(screen.queryByTestId("agenda-split")).toBeNull();
    expect(screen.getByTestId("agenda-column")).toHaveStyle({ alignSelf: "center", maxWidth: 560 });
  });
});
