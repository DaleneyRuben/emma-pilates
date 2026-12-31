import { act, cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { agendaFetcher, marked, noContent, startedAgo } from "./agenda-fixtures";
import { entry, inDays, openApp } from "./nutritionist-test-support";

jest.setTimeout(30_000);

// Redesign E-N01a, N12, N01aT, N12T (OQ-10 b): from its start time the hero
// asks «¿Asistió Mariana?» with «Asistió» / «Faltó»; the selected one comes from `attendance`.
const inProgress = (attendance: "attended" | "no_show" | null) => {
  const started = startedAgo();
  return marked(
    entry("eval-mariana", started.date, started.time, "Mariana Peña", "follow_up"),
    attendance,
  );
};

describe("Nutritionist agenda: attendance on the hero", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("asks «¿Asistió Mariana?» on the evaluation in progress", async () => {
    const screen = await openApp(
      agendaFetcher({ agenda: () => [inProgress(null)], unmarked: () => [inProgress(null)] }),
    );

    const hero = within(await screen.findByTestId("next-appointment"));
    expect(hero.getByText("En curso")).toBeOnTheScreen();
    expect(hero.getByText("¿Asistió Mariana?")).toHaveStyle({ color: "#6A4643" });
    expect(hero.getByRole("button", { name: "Mariana Peña: Asistió" })).not.toBeSelected();
    expect(hero.getByRole("button", { name: "Mariana Peña: Faltó" })).toHaveStyle({
      minHeight: 44,
      minWidth: 76,
    });
    // The hero is not listed again in «Sin marcar».
    expect(screen.queryByTestId("unmarked-section")).toBeNull();
    expect(screen.queryByText("Cancelar evaluación")).toBeNull();
  });

  it("shows «Faltó» selected once she marked it (N12)", async () => {
    const screen = await openApp(
      agendaFetcher({
        agenda: () => [inProgress("no_show")],
        unmarked: () => [inProgress("no_show")],
      }),
    );

    const hero = within(await screen.findByTestId("next-appointment"));
    expect(hero.getByRole("button", { name: "Mariana Peña: Faltó" })).toBeSelected();
    expect(hero.getByRole("button", { name: "Mariana Peña: Asistió" })).not.toBeSelected();
  });

  it("records «Asistió» from the hero", async () => {
    let attendance: "attended" | null = null;
    const fetcher = agendaFetcher({
      agenda: () => [inProgress(attendance)],
      unmarked: () => [inProgress(attendance)],
      extra: {
        "POST /api/v1/nutritionist/evaluations/eval-mariana/attended": () => {
          attendance = "attended";
          return noContent();
        },
      },
    });
    const screen = await openApp(fetcher);

    const hero = within(await screen.findByTestId("next-appointment"));
    await fireEvent.press(hero.getByRole("button", { name: "Mariana Peña: Asistió" }));

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Mariana Peña: Asistió" })).toBeSelected(),
    );
    expect(fetcher).toHaveBeenCalledWith(
      "/api/v1/nutritionist/evaluations/eval-mariana/attended",
      expect.objectContaining({ method: "POST" }),
    );
  });

  // The trainer's roster on the device walk of 2026-12-31 (check 26): the second
  // tap comes before «Asistió» is drawn as being saved.
  it("sends one mark when the other is tapped right after it", async () => {
    let attendance: "attended" | "no_show" | null = null;
    const sent: string[] = [];
    const record = (outcome: "attended" | "no_show") => () => {
      sent.push(outcome);
      attendance = outcome;
      return noContent();
    };
    const screen = await openApp(
      agendaFetcher({
        agenda: () => [inProgress(attendance)],
        unmarked: () => [inProgress(attendance)],
        extra: {
          "POST /api/v1/nutritionist/evaluations/eval-mariana/attended": record("attended"),
          "POST /api/v1/nutritionist/evaluations/eval-mariana/no-show": record("no_show"),
        },
      }),
    );
    const hero = within(await screen.findByTestId("next-appointment"));
    const came = hero.getByRole("button", { name: "Mariana Peña: Asistió" });
    const missed = hero.getByRole("button", { name: "Mariana Peña: Faltó" });

    await act(async () => {
      came.props.onClick();
      missed.props.onClick();
    });

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Mariana Peña: Asistió" })).toBeSelected(),
    );
    expect(sent).toEqual(["attended"]);
  });

  it("asks nothing before the evaluation starts", async () => {
    const later = entry("eval-isabel", inDays(1), "10:30", "Isabel Arce", "first");
    const screen = await openApp(agendaFetcher({ agenda: () => [later], unmarked: () => [later] }));

    const hero = within(await screen.findByTestId("next-appointment"));
    expect(hero.getByText("Próxima cita")).toBeOnTheScreen();
    expect(hero.queryByText("¿Asistió Isabel?")).toBeNull();
    expect(screen.queryByText("Cancelar evaluación")).toBeNull();
  });
});
