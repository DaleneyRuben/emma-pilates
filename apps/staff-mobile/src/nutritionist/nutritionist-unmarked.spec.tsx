import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { formatListDate } from "@pilates/api-contracts";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { Dimensions } from "react-native";

import { jsonResponse } from "../test-support";
import { agendaFetcher, marked, noContent } from "./agenda-fixtures";
import { entry, inDays, openApp } from "./nutritionist-test-support";

jest.setTimeout(30_000);

const valeria = entry("eval-valeria", inDays(-2), "09:00", "Valeria Quiroga", "follow_up");
const paola = entry("eval-paola", inDays(-1), "16:00", "Paola Méndez", "first");
const isabel = entry("eval-isabel", inDays(1), "10:30", "Isabel Arce", "first");

// Owner round 4 (E-N13, N13a, N13b + tablets): past evaluations with no mark
// sit in «Sin marcar» at the top of Mi agenda, with no time limit.
function setUp(extra = {}) {
  const marks: Record<string, "attended" | "no_show"> = {};
  const past = () =>
    [
      valeria,
      paola,
      marked(entry("eval-old", inDays(-3), "11:00", "Ana Paz", "first"), "attended"),
    ].map((item) => ("attendance" in item ? item : marked(item, marks[item.evaluationId] ?? null)));
  const fetcher = agendaFetcher({
    agenda: () => [isabel],
    unmarked: () => [...past(), isabel],
    extra: {
      "POST /api/v1/nutritionist/evaluations/eval-valeria/attended": () => {
        marks["eval-valeria"] = "attended";
        return noContent();
      },
      "POST /api/v1/nutritionist/evaluations/eval-valeria/no-show": () => {
        marks["eval-valeria"] = "no_show";
        return noContent();
      },
      ...extra,
    },
  });
  return fetcher;
}

describe("Nutritionist agenda: «Sin marcar»", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  it("lists past unmarked evaluations with their count above the week", async () => {
    const fetcher = setUp();
    const screen = await openApp(fetcher);

    const section = within(await screen.findByTestId("unmarked-section"));
    expect(section.getByText("Sin marcar")).toHaveStyle({ fontFamily: "FiraSans_600SemiBold" });
    expect(section.getByLabelText("2 sin marcar")).toBeOnTheScreen();
    // 344u: the week's border is the line under the last row.
    expect(section.getByTestId("unmarked-list")).toHaveStyle({ borderBottomWidth: 0 });
    expect(section.getByText("Valeria Quiroga")).toBeOnTheScreen();
    expect(section.getByText(`${formatListDate(inDays(-2))} · Seguimiento`)).toBeOnTheScreen();
    expect(section.getByText("09:00")).toHaveStyle({ fontSize: 20 });
    expect(
      section.getByText(`${formatListDate(inDays(-1))} · Primera evaluación`),
    ).toBeOnTheScreen();
    // A marked one and the future one stay out of it.
    expect(section.queryByText("Ana Paz")).toBeNull();
    expect(section.queryByText("Isabel Arce")).toBeNull();
    expect(screen.getByText("Esta semana · evaluaciones")).toBeOnTheScreen();
    // BG-5: both reads ask for the ended evaluations too.
    const urls = fetcher.mock.calls.map(([url]) => String(url));
    expect(urls.some((url) => url.includes("includeEnded=true") && url.includes("from="))).toBe(
      true,
    );
    expect(urls.some((url) => url.includes("includeEnded=true") && !url.includes("from="))).toBe(
      true,
    );
  });

  it("opens a past evaluation, marks «Asistió» and comes back with «Asistencia guardada»", async () => {
    const fetcher = setUp();
    const screen = await openApp(fetcher);
    const rama = () =>
      screen.queryByTestId("ground-decoration-rama", { includeHiddenElements: true });

    await fireEvent.press(await screen.findByTestId("unmarked-eval-valeria"));
    const card = within(await screen.findByTestId("unmarked-evaluation"));
    expect(screen.getByText("Evaluación")).toBeOnTheScreen();
    // R04: the branch is Agenda's, not the evaluation's.
    expect(rama()).toBeNull();
    expect(screen.getByRole("button", { name: /Agenda/ })).toBeOnTheScreen();
    // E-N13a: cacao words on the rose card, with no tag behind them.
    expect(card.getByText("Sin marcar")).toHaveStyle({ color: "#6A4643" });
    expect(card.getByText(`${formatListDate(inDays(-2))} · 09:00`)).toBeOnTheScreen();
    expect(card.getByText("Seguimiento · 45 min")).toBeOnTheScreen();
    expect(card.getByText("¿Asistió Valeria?")).toBeOnTheScreen();
    expect(card.queryByText("Escribirle por WhatsApp")).toBeNull();

    await fireEvent.press(card.getByRole("button", { name: "Valeria Quiroga: Asistió" }));

    expect(await screen.findByText("Asistencia guardada")).toBeOnTheScreen();
    expect(fetcher).toHaveBeenCalledWith(
      "/api/v1/nutritionist/evaluations/eval-valeria/attended",
      expect.objectContaining({ method: "POST" }),
    );
    await waitFor(() => expect(screen.getByLabelText("1 sin marcar")).toBeOnTheScreen());
    expect(screen.queryByTestId("unmarked-eval-valeria")).toBeNull();
    expect(screen.queryByTestId("unmarked-evaluation")).toBeNull();
  });

  it("marks «Faltó» through the no-show route", async () => {
    const fetcher = setUp();
    const screen = await openApp(fetcher);

    await fireEvent.press(await screen.findByTestId("unmarked-eval-valeria"));
    await fireEvent.press(await screen.findByRole("button", { name: "Valeria Quiroga: Faltó" }));

    expect(await screen.findByText("Asistencia guardada")).toBeOnTheScreen();
    expect(fetcher).toHaveBeenCalledWith(
      "/api/v1/nutritionist/evaluations/eval-valeria/no-show",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("stays on the evaluation and says so when the mark fails", async () => {
    const screen = await openApp(
      setUp({
        "POST /api/v1/nutritionist/evaluations/eval-valeria/attended": () =>
          jsonResponse({ code: "unavailable" }, 500),
      }),
    );

    await fireEvent.press(await screen.findByTestId("unmarked-eval-valeria"));
    await fireEvent.press(await screen.findByRole("button", { name: "Valeria Quiroga: Asistió" }));

    expect(await screen.findByText("No pudimos guardar la asistencia.")).toBeOnTheScreen();
    expect(screen.getByTestId("unmarked-evaluation")).toBeOnTheScreen();
    expect(screen.queryByText("Asistencia guardada")).toBeNull();
  });

  it("goes back to the agenda from «Agenda» without marking", async () => {
    const screen = await openApp(setUp());

    await fireEvent.press(await screen.findByTestId("unmarked-eval-valeria"));
    await fireEvent.press(await screen.findByRole("button", { name: /Agenda/ }));

    expect(await screen.findByLabelText("2 sin marcar")).toBeOnTheScreen();
    expect(screen.queryByTestId("unmarked-evaluation")).toBeNull();
  });

  // E-N13aT: on a tablet the chosen evaluation stands beside the list.
  it("shows the chosen evaluation beside the list on a tablet", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 834, height: 1194, scale: 2, fontScale: 1 });
    const screen = await openApp(setUp());

    await fireEvent.press(await screen.findByTestId("unmarked-eval-valeria"));

    expect(await screen.findByTestId("unmarked-evaluation")).toBeOnTheScreen();
    expect(screen.getByTestId("unmarked-eval-valeria")).toBeSelected();
    expect(screen.getByTestId("unmarked-section")).toBeOnTheScreen();
    expect(screen.getByText("Esta semana · evaluaciones")).toBeOnTheScreen();
    expect(screen.queryByText("Próxima cita")).toBeNull();
    expect(screen.queryByText("Evaluación")).toBeNull();
  });
});
