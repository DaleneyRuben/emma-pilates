import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { formatListDate } from "@pilates/api-contracts";
import { clearMobileQueryCache, deviceStorage, formatStartTime } from "@pilates/mobile-core";
import { Dimensions, StyleSheet } from "react-native";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import { measureCard } from "../card-drawing-test-support";
import { preClassMarksKey } from "./pre-class-marks";

jest.setTimeout(20_000);

const minute = 60_000;

const bookings = [
  { bookingId: "booking-1", clientName: "Lucía Fernández", classNumber: 12 },
  { bookingId: "booking-2", clientName: "Elena Prueba", classNumber: 1 },
  { bookingId: "booking-3", clientName: "Mariana Prueba", classNumber: 3 },
];

// A class `offset` minutes from now that lasts an hour.
async function openRoster(offset: number, roster: unknown[] | null = bookings) {
  const startsAt = new Date(Date.now() + offset * minute).toISOString();
  const endsAt = new Date(Date.now() + (offset + 60) * minute).toISOString();
  const session = {
    bookedCount: (roster ?? bookings).length,
    branchName: "Achumani",
    capacity: 8,
    classTypeName: "Mat Pilates",
    endsAt,
    sessionId: "session-1",
    startsAt,
  };
  const fetcher = routeFetcher({
    "/api/v1/trainer/sessions": () => jsonResponse([session]),
    "/api/v1/trainer/sessions/session-1/roster": () =>
      roster === null ? jsonResponse({}, 500) : jsonResponse({ ...session, bookings: roster }),
    "POST /api/v1/sessions/session-1/attendance": () => new Response(null, { status: 201 }),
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
  await screen.findByTestId(roster === null ? "roster-failure" : "roster-block");
  return { endsAt, fetcher, screen, startsAt };
}

// E6 B + A, redesign E-I05–E-I07: before the class, who is coming and «Tomar
// asistencia»; once it starts, or on that tap, «Asistió» / «Faltó» per Client.
describe("Trainer roster before and during the class (E6 B + A)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    // Unsaved marks live on the device (decision 1.2b): each case starts clean.
    await deviceStorage.setItem(preClassMarksKey, "{}");
  });

  it("shows who is coming before the class, with the new Client's note", async () => {
    const { screen, startsAt } = await openRoster(20);

    const block = within(screen.getByTestId("roster-block"));
    // Redesign E-I05: no eyebrow before the class, and no count of new Clients.
    expect(block.queryByText("Empieza en 20 min")).toBeNull();
    expect(block.getByText(`${formatStartTime(startsAt)} · Mat Pilates`)).toBeOnTheScreen();
    expect(
      block.getByText(`${formatListDate(startsAt)} · Achumani · 3/8 reservas`),
    ).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "Quién viene" })).toBeOnTheScreen();
    // Audit E32 (E-I05, rule 13): the class's cacao drawing on the main card.
    const restore = await measureCard(
      block.getByText(`${formatListDate(startsAt)} · Achumani · 3/8 reservas`),
    );
    expect(
      screen.getByTestId("roster-block-hero-figure", { includeHiddenElements: true }),
    ).toBeOnTheScreen();
    await restore();
    expect(screen.getByText("12.ª clase")).toBeOnTheScreen();
    expect(screen.getByText("Primera clase")).toBeOnTheScreen();
    expect(screen.getByText("Nueva")).toBeOnTheScreen();
    // E-I05 (audit SF-17): «Nueva» is the solid 24 pt state label, radius 8.
    expect(screen.getByTestId("roster-new")).toHaveStyle({
      backgroundColor: "#93615D",
      borderRadius: 8,
      minHeight: 24,
      paddingHorizontal: 8,
    });
    expect(screen.queryByRole("button", { name: /: Asistió$/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "Guardar asistencia" })).toBeNull();
    expect(screen.getByRole("button", { name: "Reportar una falla de equipo" })).toBeOnTheScreen();
  });

  it("turns into attendance on «Tomar asistencia», saving once the class starts", async () => {
    const { screen, startsAt } = await openRoster(20);

    await fireEvent.press(screen.getByRole("button", { name: "Tomar asistencia" }));

    const block = within(screen.getByTestId("roster-block"));
    // Redesign E-I07: before the start the eyebrow says the day and branch.
    expect(block.getByText("Hoy · Achumani")).toBeOnTheScreen();
    expect(block.getByText("Marcadas 0 de 3")).toBeOnTheScreen();
    // Audit SF-16 (E-I06): the count leads with a check, in compacto.
    expect(block.getByTestId("glyph-check", { includeHiddenElements: true })).toBeOnTheScreen();
    expect(block.getByText("Marcadas 0 de 3")).toHaveStyle({ fontSize: 14 });
    await fireEvent.press(screen.getByRole("button", { name: "Elena Prueba: Asistió" }));
    expect(block.getByText("Marcadas 1 de 3")).toBeOnTheScreen();
    expect(screen.getByText("Primera clase")).toBeOnTheScreen();
    // Redesign E-I07: the disabled button says when it opens, with no loose line.
    expect(
      screen.getByRole("button", { name: `Guardar a las ${formatStartTime(startsAt)}` }),
    ).toHaveProp("accessibilityState", { busy: false, disabled: true });
    expect(screen.queryByText(/^Podrás guardar/)).toBeNull();
    expect(screen.getByRole("header", { name: "Asistencia" })).toBeOnTheScreen();
    // Redesign E-I06 (decision 1.3): attendance has one primary and one secondary, no fault link.
    expect(screen.queryByRole("button", { name: "Reportar una falla de equipo" })).toBeNull();
  });

  it("takes attendance while the class is on and saves Asistió and Faltó", async () => {
    const { endsAt, fetcher, screen } = await openRoster(-10, [
      { ...bookings[0], attendanceOutcome: "attended" },
      bookings[1],
      bookings[2],
    ]);

    const block = within(screen.getByTestId("roster-block"));
    // Owner question OQ-7 (a) and OQ-11 (a): «Hoy · Achumani» during the class,
    // and a disabled «Guardar asistencia» while some are unmarked.
    expect(block.getByText("Hoy · Achumani")).toBeOnTheScreen();
    expect(block.queryByText(`En curso · termina ${formatStartTime(endsAt)}`)).toBeNull();
    expect(block.getByText("Marcadas 1 de 3")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Tomar asistencia" })).toBeNull();
    expect(screen.getByRole("button", { name: "Lucía Fernández: Asistió" })).toBeSelected();
    expect(screen.queryByText(/^Falta marcar/)).toBeNull();
    expect(screen.getByRole("button", { name: "Guardar asistencia" })).toHaveProp(
      "accessibilityState",
      { busy: false, disabled: true },
    );

    await fireEvent.press(screen.getByRole("button", { name: "Elena Prueba: Faltó" }));
    await fireEvent.press(screen.getByRole("button", { name: "Mariana Prueba: Asistió" }));
    expect(block.getByText("Marcadas 3 de 3")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Guardar asistencia" }));

    await waitFor(() => {
      expect(fetcher).toHaveBeenCalledWith(
        "/api/v1/sessions/session-1/attendance",
        expect.objectContaining({
          body: JSON.stringify({
            outcomes: [
              { bookingId: "booking-1", outcome: "attended" },
              { bookingId: "booking-2", outcome: "no_show" },
              { bookingId: "booking-3", outcome: "attended" },
            ],
          }),
        }),
      );
      expect(screen.getByText("Asistencia guardada")).toBeOnTheScreen();
    });
  });

  // Redesign I01T (decision 7): on a tablet the list opens beside Mi agenda,
  // filling its half, with its actions at the end of the panel.
  it("opens the list in the agenda's panel on a tablet", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const { screen } = await openRoster(20);

    const panel = within(screen.getByTestId("agenda-roster-panel"));
    expect(
      StyleSheet.flatten(panel.getByTestId("roster-scroll").props.contentContainerStyle),
    ).not.toMatchObject({ maxWidth: 560 });
    expect(panel.getByTestId("roster-footer")).toBeOnTheScreen();
    // 1.7.0 E-I01T: the hero, rows and actions stand on the ground, flush with
    // the column; no line over them (owner, 2026-12-25), no shadow and no closed panel.
    const sheet = panel.getByTestId("roster-sheet");
    expect(sheet).toHaveStyle({ gap: 12, paddingVertical: 14 });
    expect(StyleSheet.flatten(sheet.props.style)).not.toHaveProperty("borderTopWidth");
    expect(StyleSheet.flatten(sheet.props.style)).not.toHaveProperty("boxShadow");
    expect(within(sheet).getByTestId("roster-block")).toBeOnTheScreen();
    expect(within(sheet).getByTestId("roster-footer")).toBeOnTheScreen();
    // Redesign E-I01T: the panel's list is titled by what it holds.
    expect(panel.getByRole("header", { name: "Quién viene" })).toBeOnTheScreen();
    jest.restoreAllMocks();
  });

  // STB-035 (device round): the header reached over the week for the screen's edge.
  it("titles a list that did not load inside the panel", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const { screen } = await openRoster(20, null);

    const failure = within(
      within(await screen.findByTestId("agenda-roster-panel")).getByTestId("roster-failure"),
    );
    expect(failure.getByRole("header", { name: "Quién viene" })).toBeOnTheScreen();
    expect(failure.queryByTestId("back-bar-block")).toBeNull();
    expect(failure.getByRole("button", { name: "Reintentar" })).toBeOnTheScreen();
    jest.restoreAllMocks();
  });

  it("says when a finished class ended", async () => {
    const { endsAt, screen } = await openRoster(-90);

    expect(
      within(screen.getByTestId("roster-block")).getByText(
        `Terminó a las ${formatStartTime(endsAt)}`,
      ),
    ).toBeOnTheScreen();
  });

  // Tester observation (2026-12-10): an earlier day's class names its day, as
  // the agenda's card does (E-I14aT); today's keeps the hour alone (E-I06).
  it("names the day when the finished class was on an earlier day", async () => {
    const { endsAt, screen, startsAt } = await openRoster(-24 * 60);

    expect(
      within(screen.getByTestId("roster-block")).getByText(
        `${formatListDate(startsAt)} · terminó a las ${formatStartTime(endsAt)}`,
      ),
    ).toBeOnTheScreen();
  });
});
