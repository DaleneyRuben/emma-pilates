import { act, cleanup, fireEvent, render } from "@testing-library/react-native";
import { clearMobileQueryCache, deviceStorage } from "@pilates/mobile-core";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import { staffMember, trainerRosterBooking } from "../test-support/usability-fixtures";
import { preClassMarksKey } from "./pre-class-marks";

jest.setTimeout(20_000);

const minute = 60_000;
type Outcome = "attended" | "no_show";
const settle = () => act(async () => new Promise((done) => setTimeout(done, 200)));

/** A class that started ten minutes ago, whose server keeps what is posted. */
async function openRoster(saved: Outcome | null, gate?: Promise<void>) {
  const server = { outcome: saved, saves: 0 };
  const session = {
    bookedCount: 1,
    branchName: "Achumani",
    capacity: 8,
    classTypeName: "Mat Pilates",
    startsAt: new Date(Date.now() - 10 * minute).toISOString(),
    endsAt: new Date(Date.now() + 50 * minute).toISOString(),
    sessionId: "session-1",
  };
  const lucia = trainerRosterBooking({ bookingId: "booking-1", clientName: "Lucía Fernández" });
  const fetcher = routeFetcher({
    "/api/v1/trainer/sessions": () => jsonResponse([session]),
    "/api/v1/trainer/sessions/session-1/roster": () =>
      jsonResponse({ ...session, bookings: [{ ...lucia, attendanceOutcome: server.outcome }] }),
    "POST /api/v1/sessions/session-1/attendance": async (init) => {
      const { outcomes } = JSON.parse(String(init?.body)) as { outcomes: { outcome: Outcome }[] };
      server.saves += 1;
      await gate;
      server.outcome = outcomes[0]!.outcome;
      return new Response(null, { status: 201 });
    },
    "/api/v1/staff-members/current": () => jsonResponse(staffMember("trainer", "Daniela Rojas")),
    "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
  });
  const screen = await render(<App runtime={createStaffRuntime(fetcher)} />);
  const open = async () => {
    await fireEvent.press(
      await screen.findByRole(/^(button|link)$/, { name: /^(Próxima[^:]*: )?Mat Pilates,/ }),
    );
    await screen.findByTestId("roster-block");
    await settle();
  };
  const pill = (label: string) => screen.getByRole("button", { name: `Lucía Fernández: ${label}` });
  await open();
  return { open, pill, screen, server };
}

// ADR-0035: a mark reads as saved only when the server has it.
describe("the marks of a class whose attendance is being saved or was saved", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    await deviceStorage.setItem(preClassMarksKey, "{}");
  });

  const leaveAndReopen = async ({ open, screen }: Awaited<ReturnType<typeof openRoster>>) => {
    await fireEvent.press(screen.getAllByTestId("back-bar").at(-1)!);
    await settle();
    expect(screen.queryByTestId("roster-block")).toBeNull();
    await open();
  };

  it("shows the saved mark again after leaving without saving another", async () => {
    const roster = await openRoster("attended");
    await fireEvent.press(roster.pill("Faltó"));
    expect(roster.pill("Faltó")).toBeSelected();

    await leaveAndReopen(roster);
    expect(roster.pill("Asistió")).toBeSelected();
    expect(roster.pill("Faltó")).not.toBeSelected();
  });

  it("keeps the mark of a class not saved yet after leaving", async () => {
    const roster = await openRoster(null);
    await fireEvent.press(roster.pill("Faltó"));

    await leaveAndReopen(roster);
    expect(roster.pill("Faltó")).toBeSelected();
  });

  it("takes no other mark, and no second save, until the answer comes", async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((done) => {
      release = done;
    });
    const { pill, screen, server } = await openRoster(null, gate);
    await fireEvent.press(pill("Asistió"));
    await fireEvent.press(screen.getByRole("button", { name: "Guardar asistencia" }));

    // Follow-up 93: the button is busy from the tap until the answer.
    const save = screen.getByRole("button", { name: "Guardar asistencia" });
    expect(save).toBeBusy();
    await fireEvent.press(save);
    await fireEvent.press(pill("Faltó"));
    expect(pill("Asistió")).toBeSelected();

    await act(async () => release());
    expect(await screen.findByText("Asistencia guardada")).toBeOnTheScreen();
    expect(server).toEqual({ outcome: "attended", saves: 1 });
  });

  // Device walk, 2026-12-31 (check 26): each tap reaches the screen before it is
  // drawn again, so nothing on it is disabled yet nor holds the last mark.
  const tapTogether = (...taps: { props: { onClick?: () => void } }[]) =>
    act(async () => {
      for (const tap of taps) tap.props.onClick?.();
    });

  it("keeps on screen the mark it sent when another is tapped right after saving", async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((done) => {
      release = done;
    });
    const { pill, screen, server } = await openRoster(null, gate);
    await fireEvent.press(pill("Asistió"));
    const save = screen.getByRole("button", { name: "Guardar asistencia" });

    await tapTogether(save, pill("Faltó"), save);
    expect(pill("Asistió")).toBeSelected();
    expect(pill("Faltó")).not.toBeSelected();

    await act(async () => release());
    expect(await screen.findByText("Asistencia guardada")).toBeOnTheScreen();
    expect(server).toEqual({ outcome: "attended", saves: 1 });
  });

  it("sends the mark tapped right before saving", async () => {
    const { pill, screen, server } = await openRoster(null);
    await fireEvent.press(pill("Asistió"));

    await tapTogether(pill("Faltó"), screen.getByRole("button", { name: "Guardar asistencia" }));

    expect(await screen.findByText("Asistencia guardada")).toBeOnTheScreen();
    expect(server).toEqual({ outcome: "no_show", saves: 1 });
  });

  it("takes marks again after a save that failed", async () => {
    let lose: () => void = () => undefined;
    const gate = new Promise<void>((_, fail) => {
      lose = () => fail(new TypeError("Network request failed"));
    });
    const { pill, screen } = await openRoster(null, gate);
    await fireEvent.press(pill("Asistió"));
    await fireEvent.press(screen.getByRole("button", { name: "Guardar asistencia" }));
    await act(async () => lose());
    expect(await screen.findByText("No pudimos guardar la asistencia.")).toBeOnTheScreen();

    await fireEvent.press(pill("Faltó"));
    expect(pill("Faltó")).toBeSelected();
  });
});
