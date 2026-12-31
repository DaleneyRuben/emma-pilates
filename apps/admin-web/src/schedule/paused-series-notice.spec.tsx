import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import { addDays, boliviaToday } from "../lib/bolivia-time";
import {
  apiUrl,
  jsonResponse,
  problemResponse,
  server,
  useMockServer,
} from "../test/msw";
import { renderAdmin } from "../test/render-admin";
import {
  dayOfNextWeek,
  mondayReformer,
  mondaySchedule,
  nextMonday,
  schedulesPath,
  sessionFormHandlers,
  sessionsPath,
  weekSessions,
  weeklyScheduleId,
} from "../test/schedule-fixtures";
import { signedInHandlers } from "../test/session-handlers";
import { useNarrowViewport } from "../test/viewport";

const seriesPath = `${schedulesPath}/${weeklyScheduleId}`;
const paused = {
  ...mondaySchedule,
  effectiveFrom: addDays(boliviaToday(), -60),
  pausedFrom: addDays(boliviaToday(), -30),
  pausedUntil: null as string | null,
};
const saturday = {
  ...paused,
  id: "00000000-0000-4000-8000-0000000000aa",
  weekday: 6,
  startsAtLocal: "18:00",
};
const noticeName = "Series en pausa";
const schedules = (rows: () => object[]) =>
  http.get(apiUrl(schedulesPath), () => jsonResponse(rows()));

// Audit V06-1 (board B): a series paused with no return date had no class
// left in the week, and so no button to bring it back or to end it.
describe("Horario with a series paused until further notice", () => {
  useMockServer();
  beforeEach(() => {
    server.use(...sessionFormHandlers(), ...signedInHandlers());
    server.use(
      http.get(apiUrl(sessionsPath), () => jsonResponse(weekSessions)),
    );
  });

  it("resumes it from any week", async () => {
    let rows = [paused];
    server.use(
      schedules(() => rows),
      http.post(apiUrl(`${seriesPath}/resume`), () => {
        rows = [{ ...paused, pausedFrom: null as never }];
        return jsonResponse({
          schedule: mondaySchedule,
          restoredSessions: 0,
          created: 4,
        });
      }),
    );
    const { user } = renderAdmin(`/horario?week=${addDays(nextMonday, 70)}`);

    const notice = await screen.findByRole("region", { name: noticeName });
    expect(notice).toHaveTextContent(
      "1 serie en pausa. Reformer Pilates, cada lunes 07:00.",
    );
    await user.click(within(notice).getByRole("button", { name: /^Reanudar/ }));

    expect(
      await screen.findByText("Serie reanudada · sus clases vuelven a la app"),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByRole("region", { name: noticeName })).toBeNull(),
    );
  });

  it("ends it from today, naming its Trainer", async () => {
    let body: unknown;
    server.use(
      schedules(() => [paused]),
      http.post(apiUrl(`${seriesPath}/end`), async ({ request }) => {
        body = await request.json();
        return jsonResponse({ cancelledSessions: 0, keptSessions: 0 });
      }),
    );
    const { user } = renderAdmin(`/horario?week=${nextMonday}`);
    const notice = await screen.findByRole("region", { name: noticeName });
    await user.click(within(notice).getByRole("button", { name: /^Terminar/ }));

    const dialog = await screen.findByRole("alertdialog", {
      name: "¿Terminar esta serie semanal?",
    });
    expect(await within(dialog).findByText("Valeria Peña")).toBeInTheDocument();
    await user.click(
      within(dialog).getByRole("button", { name: "Terminar serie" }),
    );

    await waitFor(() =>
      expect(body).toEqual({ effectiveFrom: boliviaToday() }),
    );
  });

  it("counts them and gives each its own two links", async () => {
    server.use(schedules(() => [paused, saturday]));
    renderAdmin(`/horario?week=${nextMonday}`);

    const notice = await screen.findByRole("region", { name: noticeName });
    // The board gives the count a line of its own.
    expect(
      within(notice).getByText("2 series en pausa.").closest("p"),
    ).toHaveTextContent(/^2 series en pausa\.$/);
    expect(
      within(notice).getByRole("button", {
        name: "Reanudar Reformer Pilates, cada sábado 18:00",
      }),
    ).toBeInTheDocument();
    expect(within(notice).getAllByRole("button")).toHaveLength(4);
  });

  it("comes after the notice of classes short of equipment", async () => {
    server.use(
      schedules(() => [paused]),
      http.get(apiUrl("/api/v1/administrator/equipment-flags"), () =>
        jsonResponse([
          {
            sessionId: mondayReformer.id,
            typeId: "e9000000-0000-5000-8000-000000000001",
            typeName: "Reformer",
            kind: "reformer",
            workingCount: 2,
            capacity: 8,
          },
        ]),
      ),
    );
    renderAdmin(`/horario?week=${nextMonday}`);

    const notice = await screen.findByRole("region", { name: noticeName });
    const equipment = await screen.findByText(
      "1 clase con más lugares que equipos.",
    );
    expect(
      equipment.compareDocumentPosition(notice) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("says why it could not be resumed", async () => {
    server.use(
      schedules(() => [paused]),
      http.post(apiUrl(`${seriesPath}/resume`), () =>
        problemResponse(409, "session_schedule_not_paused"),
      ),
    );
    const { user } = renderAdmin(`/horario?week=${nextMonday}`);
    const notice = await screen.findByRole("region", { name: noticeName });
    await user.click(within(notice).getByRole("button", { name: /^Reanudar/ }));

    expect(
      await within(notice).findByText(/Esta serie ya no está en pausa/),
    ).toBeInTheDocument();
  });

  it("leaves a pause with its return date to the class panel", async () => {
    server.use(
      schedules(() => [{ ...paused, pausedUntil: dayOfNextWeek(28) }]),
    );
    renderAdmin(`/horario?week=${nextMonday}`);

    await screen.findByRole("button", { name: /Reformer Pilates, 07:00/ });
    expect(screen.queryByRole("region", { name: noticeName })).toBeNull();
  });
});

describe("Horario on a phone with a paused series", () => {
  useMockServer();
  useNarrowViewport();

  it("shows it between the days and the classes", async () => {
    server.use(...sessionFormHandlers(), ...signedInHandlers());
    server.use(
      http.get(apiUrl(sessionsPath), () => jsonResponse(weekSessions)),
      schedules(() => [paused]),
    );
    renderAdmin(`/horario?week=${nextMonday}`);

    const notice = await screen.findByRole("region", { name: noticeName });
    const days = screen.getByRole("tablist", { name: "Días de la semana" });
    const classes = screen.getByRole("tabpanel");
    expect(days.compareDocumentPosition(notice)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(notice.compareDocumentPosition(classes)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });
});
