import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import {
  addCivilDays,
  boliviaCivilDate,
  civilDateRange,
  clearMobileQueryCache,
  textVariants,
} from "@pilates/mobile-core";
import { formatTitleDate } from "@pilates/api-contracts";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";
import { dayMonth } from "../subscription/freeze-window";

jest.setTimeout(20_000);

const hidden = { includeHiddenElements: true };

const today = boliviaCivilDate(new Date());
const frozenFrom = addCivilDays(today, 1);
const frozenTo = addCivilDays(today, 3);
const backOn = addCivilDays(today, 4);
const dayName = (civil: string) => formatTitleDate(civil).split(" de ")[0]!;

const subscription = {
  status: "active",
  subscription: {
    id: "subscription-1",
    planName: "Trimestral 24 clases",
    originalClassAllowance: 24,
    remainingClassAllowance: 20,
    startsOn: addCivilDays(today, -10),
    endsOn: addCivilDays(today, 83),
  },
  freeze: { id: "freeze-1", state: "approved", startsOn: frozenFrom, endsOn: frozenTo },
};

const sessionsPath = (day: string) => {
  const { from, until } = civilDateRange(day);
  return `/api/v1/sessions?branchId=branch-centro&from=${encodeURIComponent(from)}&until=${encodeURIComponent(until)}&limit=100`;
};
const sessionOn = (id: string, day: string) => ({
  id,
  branchId: "branch-centro",
  classTypeId: "class-mat",
  trainerStaffMemberId: "trainer-1",
  classTypeName: "Mat Pilates",
  trainerName: "Daniela Ortiz",
  trainerPhoto: null,
  startsAt: `${day}T23:00:00.000Z`,
  endsAt: `${day}T23:50:00.000Z`,
  capacity: 8,
  bookedCount: 3,
  availableSeats: 5,
  waitlistCount: 0,
  classesLeftThisWeek: null,
});

async function openBrowse(
  freeze: typeof subscription.freeze | null = subscription.freeze,
  otherPauses?: { startsOn: string; endsOn: string }[],
) {
  const routes: Record<string, () => Response> = {
    "/api/v1/clients/current": () =>
      jsonResponse({
        id: "client-1",
        name: "Carla Méndez",
        email: "carla@example.com",
        phone: "+59170000000",
        referralCode: "REF-CARLA",
      }),
    "/api/v1/clients/current/subscription": () =>
      jsonResponse({ ...subscription, freeze, otherPauses }),
    "/api/v1/branches": () =>
      jsonResponse([{ id: "branch-centro", name: "Centro", address: "Calle Ayacucho 245" }]),
    "/api/v1/class-types": () =>
      jsonResponse([
        { id: "class-mat", name: "Mat Pilates", description: "", durationMinutes: 50 },
      ]),
  };
  for (let offset = 0; offset < 7; offset += 1) {
    const day = addCivilDays(today, offset);
    routes[sessionsPath(day)] = () => jsonResponse([sessionOn(`s-${offset}`, day)]);
  }
  const screen = await render(<App runtime={createClientRuntime(routeFetcher(routes))} />);
  await waitFor(() => expect(screen.getByRole("tab", { name: /^Reservar$/ })).toBeOnTheScreen());
  await fireEvent.press(screen.getByRole("tab", { name: /^Reservar$/ }));
  await waitFor(() => expect(screen.getByTestId(`browse-day-${frozenFrom}`)).toBeOnTheScreen());
  return screen;
}

// C1 (owner 2026-11-19, pick D = B + C): on Reservar a frozen day says so on
// its chip, explains the Freeze and offers the first day she can book, with
// no greyed-out classes.
describe("Client Reservar on a frozen day", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  // The 12 pt floor leaves no room for «en pausa» on a phone chip, so the
  // chip carries a lock and says it aloud; one line under the days names them.
  it("marks each frozen day on its chip, on Crema, never a Rubor fill", async () => {
    const screen = await openBrowse();

    for (const day of [frozenFrom, addCivilDays(today, 2), frozenTo]) {
      const chip = screen.getByTestId(`browse-day-${day}`);
      expect(within(chip).getByTestId("glyph-lock", hidden)).toBeTruthy();
      expect(chip.props.accessibilityLabel).toMatch(/, en pausa$/);
      expect(chip).toHaveStyle({ backgroundColor: "#FFFDFA" });
    }
    const after = screen.getByTestId(`browse-day-${backOn}`);
    expect(within(after).queryByTestId("glyph-lock", hidden)).toBeNull();
    const legend = screen.getByTestId("browse-frozen-legend");
    expect(legend).toHaveTextContent(/^Plan en pausa del /);
    // C03j: a full-width aviso strip with an 18 pt lock and compacto words.
    expect(legend).toHaveStyle({ borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10 });
    expect(legend).not.toHaveStyle({ alignSelf: "flex-start" });
    expect(within(legend).getByTestId("glyph-lock", hidden)).toHaveProp("width", 18);
    expect(within(legend).getByText(/^Plan en pausa del /)).toHaveStyle({ fontSize: 14 });
  });

  it("explains the frozen day instead of its classes and offers the day she is back", async () => {
    const screen = await openBrowse();

    await fireEvent.press(screen.getByTestId(`browse-day-${frozenFrom}`));

    const card = await screen.findByTestId("browse-frozen-day");
    expect(within(card).getByText(`${dayName(frozenFrom)}: plan en pausa`)).toBeOnTheScreen();
    // Round 2 (C03g): «Del vie 27 al dom 29 nov. Tu plan vence el sáb 27 feb.»
    expect(within(card).getByText(/^Del .+\. Tu plan vence el .+\.$/)).toBeOnTheScreen();
    expect(within(card).queryByText(/Pediste pausar/)).toBeNull();
    expect(screen.queryByTestId("session-card-s-1")).toBeNull();
    // 344p (C03g): no icon, the card starts with its serif title, and only
    // «Ver mi pausa» stays inside; the day she is back is the solid
    // button under the card.
    expect(within(card).queryByTestId("browse-frozen-disc")).toBeNull();
    expect(within(card).queryByTestId("glyph-circlePause", hidden)).toBeNull();
    expect(within(card).getByRole("header")).toHaveStyle({
      fontFamily: textVariants["titulo-seccion"].fontFamily,
      fontSize: textVariants["titulo-seccion"].fontSize,
    });
    const backOnName = `Ver clases del ${dayName(backOn).toLowerCase()}`;
    expect(within(card).queryByRole("button", { name: backOnName })).toBeNull();
    expect(screen.getByRole("button", { name: backOnName })).toHaveStyle({
      backgroundColor: "#93615D",
    });

    await fireEvent.press(screen.getByRole("button", { name: backOnName }));

    await waitFor(() => expect(screen.getByTestId(`browse-day-${backOn}`)).toBeSelected());
    expect(screen.queryByTestId("browse-frozen-day")).toBeNull();
    expect(await screen.findByTestId("session-card-s-4")).toBeOnTheScreen();
  });

  // Owner, 2026-12-22 (C03g, C03p, C03w): once it started, only until when.
  it("says only until when once the pause started", async () => {
    const screen = await openBrowse({ ...subscription.freeze, startsOn: today });
    await fireEvent.press(screen.getByTestId(`browse-day-${frozenFrom}`));

    const until = dayMonth(frozenTo);
    const card = await screen.findByTestId("browse-frozen-day");
    expect(
      within(card).getByText(
        `Hasta el ${until}. Tu plan vence el ${dayMonth(subscription.subscription.endsOn)}.`,
      ),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId(`browse-day-${backOn}`));
    expect(await screen.findByText(`Plan en pausa hasta el ${until}`)).toBeOnTheScreen();
  });

  it("opens Mi plan from «Ver mi pausa»", async () => {
    const screen = await openBrowse();
    await fireEvent.press(screen.getByTestId(`browse-day-${frozenTo}`));

    // C03g, C03w: on the right with its arrow, as on Inicio.
    const link = await screen.findByRole("button", { name: "Ver mi pausa" });
    expect(link).toHaveStyle({ alignSelf: "flex-end", flexDirection: "row" });
    expect(within(link).getByTestId("chevron", hidden)).toBeTruthy();
    await fireEvent.press(link);

    expect(await screen.findByText(/^Mi plan · /)).toBeOnTheScreen();
  });

  // The server refuses the days of every approved pause (ADR-0017), not only the first's.
  describe("with more than one pause", () => {
    const day = (offset: number) => addCivilDays(today, offset);
    const locked = (screen: Awaited<ReturnType<typeof openBrowse>>) =>
      [0, 1, 2, 3, 4, 5, 6].filter(
        (offset) =>
          within(screen.getByTestId(`browse-day-${day(offset)}`)).queryByTestId(
            "glyph-lock",
            hidden,
          ) !== null,
      );

    it("locks the days of each and explains each with its own end", async () => {
      const screen = await openBrowse(
        { ...subscription.freeze, startsOn: day(1), endsOn: day(1) },
        [{ startsOn: day(3), endsOn: day(4) }],
      );
      await waitFor(() => expect(locked(screen)).toEqual([1, 3, 4]));
      // The nearest one, while the chosen day is free.
      expect(screen.getByTestId("browse-frozen-legend")).toHaveTextContent(
        new RegExp(`${dayMonth(day(1))}$`),
      );

      await fireEvent.press(screen.getByTestId(`browse-day-${day(3)}`));

      const card = await screen.findByTestId("browse-frozen-day");
      expect(within(card).getByText(`${dayName(day(3))}: plan en pausa`)).toBeOnTheScreen();
      expect(within(card).getByText(new RegExp(` al ${dayMonth(day(4))}\\. Tu plan`))).toBeTruthy();
      await fireEvent.press(
        screen.getByRole("button", { name: `Ver clases del ${dayName(day(5)).toLowerCase()}` }),
      );
      expect(await screen.findByTestId("session-card-s-5")).toBeOnTheScreen();
    });

    it("offers the day after the last of two pauses in a row", async () => {
      const screen = await openBrowse(
        { ...subscription.freeze, startsOn: day(3), endsOn: day(4) },
        [{ startsOn: day(1), endsOn: day(2) }],
      );
      await waitFor(() => expect(locked(screen)).toEqual([1, 2, 3, 4]));

      await fireEvent.press(screen.getByTestId(`browse-day-${day(1)}`));

      expect(
        await screen.findByRole("button", {
          name: `Ver clases del ${dayName(day(5)).toLowerCase()}`,
        }),
      ).toBeOnTheScreen();
    });

    it("locks them without a freeze of its own", async () => {
      const screen = await openBrowse(null, [{ startsOn: day(2), endsOn: day(3) }]);

      await waitFor(() => expect(locked(screen)).toEqual([2, 3]));
    });

    // Mi plan shows only her own `freeze`, so the link would open a page without this pause.
    it("offers «Ver mi pausa» only on a day of the pause Mi plan shows", async () => {
      const screen = await openBrowse(
        { ...subscription.freeze, startsOn: day(1), endsOn: day(2) },
        [{ startsOn: day(3), endsOn: day(4) }],
      );
      await waitFor(() => expect(locked(screen)).toEqual([1, 2, 3, 4]));

      await fireEvent.press(screen.getByTestId(`browse-day-${day(3)}`));
      const card = await screen.findByTestId("browse-frozen-day");
      expect(within(card).getByText(`${dayName(day(3))}: plan en pausa`)).toBeOnTheScreen();
      expect(screen.queryByRole("button", { name: "Ver mi pausa" })).toBeNull();

      await fireEvent.press(screen.getByTestId(`browse-day-${day(2)}`));
      expect(await screen.findByRole("button", { name: "Ver mi pausa" })).toBeOnTheScreen();
    });
  });

  it("books normally on a day outside the Freeze", async () => {
    const screen = await openBrowse();

    expect(screen.queryByTestId("browse-frozen-day")).toBeNull();
    expect(await screen.findByTestId("session-card-s-0")).toBeOnTheScreen();
  });
});
