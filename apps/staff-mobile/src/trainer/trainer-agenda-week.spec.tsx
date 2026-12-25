import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { Dimensions } from "react-native";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(20_000);

// 2026-10-21 is a Wednesday; 12:00 in La Paz (UTC−4).
const wednesday = new Date("2026-10-21T16:00:00.000Z");
const minute = 60_000;

const at = (date: string, time: string, sessionId: string, extra: object = {}) => {
  const startsAt = new Date(`${date}T${time}:00.000-04:00`);
  return {
    bookedCount: 2,
    branchName: "Achumani",
    capacity: 8,
    classTypeName: "Mat Pilates",
    endsAt: new Date(startsAt.getTime() + 60 * minute).toISOString(),
    sessionId,
    startsAt: startsAt.toISOString(),
    ...extra,
  };
};

const day = (date: string) => `/api/v1/trainer/sessions?on=${date}&includeCancelled=true`;
const cancelled = {
  cancellation: { cause: "minimum_not_met", cancelledAt: "2026-10-20T12:00:00.000Z" },
};

const renderAgenda = (week: Record<string, unknown[]>) => {
  const fetcher = routeFetcher({
    ...Object.fromEntries(
      Object.entries(week).map(([date, sessions]) => [day(date), () => jsonResponse(sessions)]),
    ),
    "/api/v1/trainer/sessions": () => jsonResponse([]),
    "/api/v1/trainer/sessions/session-next/roster": () =>
      jsonResponse({ ...at("2026-10-21", "12:20", "session-next"), bookings: [] }),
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
};

// E1 B «La semana de un vistazo»: each day of the strip says how many classes
// she has, and the next class names who is coming by initials.
describe("Trainer agenda week at a glance (E1 B)", () => {
  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ["nextTick", "queueMicrotask", "setImmediate"] });
    jest.setSystemTime(wednesday);
  });

  afterEach(async () => {
    jest.useRealTimers();
    await cleanup();
    clearMobileQueryCache();
  });

  it("counts each day's standing classes on the strip, a dash for a free day", async () => {
    const screen = await renderAgenda({
      "2026-10-21": [
        at("2026-10-21", "12:20", "session-next"),
        at("2026-10-21", "17:00", "session-later"),
        at("2026-10-21", "18:00", "session-cancelled", cancelled),
      ],
      "2026-10-22": [at("2026-10-22", "08:00", "session-thu")],
    });

    expect(await screen.findByText("Esta semana · clases por día")).toBeOnTheScreen();
    // 344u: the week is a closed card and its days have the thin outline.
    expect(screen.getByTestId("agenda-week-card")).toHaveStyle({
      borderRadius: 20,
      borderWidth: 1,
      paddingHorizontal: 12,
    });
    expect(screen.getByTestId("agenda-day-2026-10-22")).toHaveStyle({ borderColor: "#DABDB8" });
    await waitFor(() => {
      expect(screen.getByTestId("agenda-day-2026-10-21-count")).toHaveTextContent("2");
    });
    expect(screen.getByLabelText("Hoy 21, 2 clases")).toHaveProp("accessibilityState", {
      selected: true,
    });
    expect(screen.getByTestId("agenda-day-2026-10-22-count")).toHaveTextContent("1");
    expect(screen.getByLabelText("Jue 22, 1 clase")).toBeOnTheScreen();
    expect(screen.getByTestId("agenda-day-2026-10-23-count")).toHaveTextContent("—");
    expect(screen.getByLabelText("Vie 23, sin clases")).toBeOnTheScreen();
    // «Hoy» stays next to the strip's title, in bold (board E-I01, audit E29).
    expect(within(screen.getByRole("button", { name: "Hoy" })).getByText("Hoy")).toHaveStyle({
      fontFamily: "FiraSans_600SemiBold",
    });
    // Audit SF-14 (E-I04): the kit's small button, 44 pt with a 1 pt outline.
    expect(screen.getByRole("button", { name: "Hoy" })).toHaveStyle({
      borderWidth: 1,
      minHeight: 44,
      paddingHorizontal: 14,
    });
  });

  // Redesign E-I01 (owner decisions 8 and 6): the next class leads, above the
  // week, with its places and no initials; «Ver la lista» opens who is coming.
  it("puts the next class above the week, with its places and no initials", async () => {
    const screen = await renderAgenda({
      "2026-10-21": [
        at("2026-10-21", "12:20", "session-next", {
          bookedCount: 7,
          attendeeInitials: ["LF", "EP", "MP", "AQ", "VR", "SG", "NT"],
        }),
        at("2026-10-21", "17:00", "session-later", { attendeeInitials: ["LF", "EP"] }),
      ],
    });

    const hero = await screen.findByTestId("next-class-hero");
    expect(within(hero).queryAllByTestId("hero-attendee")).toHaveLength(0);
    expect(within(hero).getByText("Achumani · 60 min")).toBeOnTheScreen();
    expect(within(hero).getByText("7/8 reservas · queda 1 lugar")).toBeOnTheScreen();
    const column = screen.getByTestId("agenda-column");
    const order = column.props.children.flat().filter(Boolean);
    expect(order[0].props.session.sessionId).toBe("session-next");

    await fireEvent.press(within(hero).getByRole("link", { name: /Ver la lista$/ }));
    expect(await screen.findByText("Sin reservas")).toBeOnTheScreen();
  });

  // Redesign I01T (decision 7): on a tablet the day's classes are rows beside
  // the chosen class's list, the next one chosen first, with no way back.
  it("puts the chosen class's list beside the day on a tablet", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const screen = await renderAgenda({
      "2026-10-21": [at("2026-10-21", "12:20", "session-next")],
    });

    await screen.findByTestId("agenda-split");
    // 10A: beside a list the greeting stays at the screen's edge.
    expect(screen.queryByTestId("root-header-content")).toBeNull();
    expect(screen.queryByTestId("next-class-hero")).toBeNull();
    expect(screen.getByTestId("agenda-session-session-next")).toHaveProp("accessibilityState", {
      selected: true,
    });
    const panel = within(screen.getByTestId("agenda-roster-panel"));
    expect(await panel.findByText("Sin reservas")).toBeOnTheScreen();
    expect(panel.queryByRole("button", { name: /^Volver/ })).toBeNull();
    // I01T: no title bar and no second screen in the panel; the block leads.
    expect(panel.queryByTestId("back-bar-block")).toBeNull();
    expect(panel.getByTestId("roster-panel")).toBeOnTheScreen();
    jest.restoreAllMocks();
  });

  // A tablet day with no standing class has no list to show beside it.
  it("keeps one centred column on a tablet day without classes", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const screen = await renderAgenda({});

    expect(await screen.findByText("Hoy no tienes clases")).toBeOnTheScreen();
    // Board E-I04a (344u): only the line under it; the week's border is the one over it.
    expect(screen.getByTestId("agenda-empty")).toHaveStyle({
      borderBottomWidth: 1,
      borderColor: "#DABDB8",
      borderTopWidth: 0,
    });
    // Redesign E-I02 (E32): the empty day is a white card with the side drawing.
    expect(
      screen.getByTestId("state-screen-illustration", { includeHiddenElements: true }),
    ).toBeOnTheScreen();
    expect(screen.queryByTestId("agenda-split")).toBeNull();
    expect(screen.getByTestId("agenda-column")).toHaveStyle({ maxWidth: 560 });
    jest.restoreAllMocks();
  });
});
