import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import {
  boliviaCivilDate,
  civilDateRange,
  clearMobileQueryCache,
  upcomingCivilDates,
} from "@pilates/mobile-core";
import { Dimensions } from "react-native";

import App from "../../App";
import { dayHeading } from "../ui/session-time";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import { adminEvaluation } from "../test-support/usability-fixtures";
import { administrator, coordinator } from "./class-roster-fixtures";
import {
  evaluationPage,
  evaluationRoutes,
  evaluationsPath,
  isabel,
  sofiaEvaluation,
} from "./evaluation-fixtures";

jest.setTimeout(20_000);

type Role = "administrator" | "coordinator";
type Route = (init?: RequestInit) => Response;

async function openEvaluations(
  role: Role,
  items: readonly unknown[],
  extra: Record<string, Route> = {},
) {
  const profile = role === "administrator" ? administrator : coordinator;
  const fetcher = routeFetcher(evaluationRoutes(profile, items, extra));
  const screen = await render(<App runtime={createStaffRuntime(fetcher, role)} />);
  await fireEvent.press(await screen.findByTestId("tab-schedule", {}, { timeout: 10_000 }));
  await fireEvent.press(await screen.findByRole("tab", { name: "Evaluaciones" }));
  return { fetcher, screen };
}

// React Native's Jest mock keeps no props on the pull-to-refresh control.
const pull = async (screen: Awaited<ReturnType<typeof openEvaluations>>["screen"]) => {
  const controls = screen.root!.queryAll((node) => node.type === "RCTRefreshControl");
  await fireEvent(controls.at(-1)!, "refresh");
};

const deletions = (fetcher: jest.Mock, id: string) =>
  fetcher.mock.calls.filter(
    ([path, init]) =>
      String(path) === `/api/v1/administrator/evaluations/${id}` &&
      (init as RequestInit | undefined)?.method === "DELETE",
  );

// The day's evaluations are at 10:30 and 16:00: the tests read them at `time`.
const realNow = Date.now;
const readAt = (time: string) => {
  const start = realNow();
  const chosen = new Date(`${boliviaCivilDate(new Date())}T${time}:00.000-04:00`).getTime();
  jest.spyOn(Date, "now").mockImplementation(() => chosen + realNow() - start);
};

describe("Evaluaciones in Horario (E-H14/H15)", () => {
  beforeEach(() => readAt("08:00"));

  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  // Follow-up 115: every list refreshes on pull.
  it("reads the day's evaluations again on pull", async () => {
    let items = [isabel];
    const { screen } = await openEvaluations("administrator", [], {
      [evaluationsPath]: () => evaluationPage(items),
    });
    await screen.findByText(/Isabel Arce/);

    items = [isabel, sofiaEvaluation];
    await pull(screen);
    expect(await screen.findByText(/Sofía Guzmán/)).toBeOnTheScreen();
  });

  it("lists the day's evaluations with their time, kind and «Pagada» / «Incluida»", async () => {
    const { fetcher, screen } = await openEvaluations("coordinator", [isabel, sofiaEvaluation]);

    expect(await screen.findByText("2 evaluaciones hoy")).toBeOnTheScreen();
    const paid = within(screen.getByTestId("evaluation-row-evaluation-isabel"));
    expect(paid.getByText("10:30 · Isabel Arce")).toBeOnTheScreen();
    expect(paid.getByText("Primera evaluación · Gabriela Rojas")).toBeOnTheScreen();
    expect(paid.getByText("Pagada")).toBeOnTheScreen();
    const included = within(screen.getByTestId("evaluation-row-evaluation-sofia"));
    expect(included.getByText("16:00 · Sofía Guzmán")).toBeOnTheScreen();
    // STA-025: her name is never cut.
    expect(included.getByText("Seguimiento · Gabriela Rojas")).not.toHaveProp("numberOfLines");
    expect(included.getByText("Incluida")).toBeOnTheScreen();
    const listCall = fetcher.mock.calls
      .map(([path]) => String(path))
      .find((path) => path.startsWith("/api/v1/administrator/evaluations?"));
    expect(listCall).toContain("branchId=branch-centro");
    expect(listCall).toContain("from=");
    expect(listCall).toContain("until=");
  });

  // Tester BUG10: the evaluations side keeps the week, and another day says its date.
  it("keeps the week strip and lists another day's evaluations under its date", async () => {
    const { fetcher, screen } = await openEvaluations("administrator", [isabel]);

    expect(await screen.findByText("1 evaluación hoy")).toBeOnTheScreen();
    const tomorrow = upcomingCivilDates(boliviaCivilDate(new Date()), 2)[1];
    await fireEvent.press(screen.getByTestId(`schedule-day-${tomorrow}`));

    expect(await screen.findByText(`${dayHeading(tomorrow)} · 1 evaluación`)).toBeOnTheScreen();
    const { from } = civilDateRange(tomorrow);
    const calls = fetcher.mock.calls.map(([path]) => String(path));
    expect(
      calls.some(
        (path) =>
          path.startsWith("/api/v1/administrator/evaluations?") &&
          path.includes(`from=${encodeURIComponent(from)}`),
      ),
    ).toBe(true);
  });

  it("says so when the day has no evaluations", async () => {
    const { screen } = await openEvaluations("coordinator", []);

    expect(await screen.findByText("Este día no hay evaluaciones")).toBeOnTheScreen();
  });

  it("releases a paid evaluation's slot from its detail (E-H15/H15a)", async () => {
    const release = jest.fn(() => new Response(null, { status: 204 }));
    const { fetcher, screen } = await openEvaluations("coordinator", [isabel, sofiaEvaluation], {
      "DELETE /api/v1/administrator/evaluations/evaluation-isabel": release,
    });

    await fireEvent.press(await screen.findByTestId("evaluation-row-evaluation-isabel"));

    const detail = await screen.findByTestId("evaluation-detail");
    expect(within(detail).getByText("Evaluación")).toBeOnTheScreen();
    expect(within(detail).getByRole("button", { name: /Horario/ })).toBeOnTheScreen();
    const hero = within(screen.getByTestId("evaluation-hero"));
    expect(hero.getByText("Hoy · 10:30 · 45 min")).toBeOnTheScreen();
    expect(hero.getByText("Pagada")).toBeOnTheScreen();
    expect(hero.getByText("Isabel Arce")).toBeOnTheScreen();
    expect(hero.getByText("Primera evaluación · Gabriela Rojas")).toBeOnTheScreen();
    expect(screen.getByLabelText("Plan: Paquete de 12 clases")).toBeOnTheScreen();
    expect(screen.getByLabelText("Vence: sáb 26 dic")).toBeOnTheScreen();
    expect(screen.getByLabelText("Teléfono: +591 7 123 4567")).toBeOnTheScreen();
    // Round 2b: no explanation paragraph behind the sheet.
    expect(screen.queryByText(/no se cancela/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Cancelar evaluación" })).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Liberar horario" }));

    const sheet = within(await screen.findByTestId("release-evaluation-sheet"));
    expect(sheet.getByText("¿Liberar este horario?")).toBeOnTheScreen();
    expect(sheet.getByText("Hoy, 10:30 · Isabel Arce")).toBeOnTheScreen();
    expect(sheet.getByText("Le avisamos y elige otro horario")).toBeOnTheScreen();
    expect(sheet.getByText("No se puede deshacer.")).toBeOnTheScreen();
    await fireEvent.press(sheet.getByRole("button", { name: "Sí, liberar horario" }));

    await waitFor(() => expect(release).toHaveBeenCalledTimes(1));
    expect(deletions(fetcher, "evaluation-isabel")).toHaveLength(1);
    await waitFor(() => expect(screen.queryByTestId("evaluation-detail")).toBeNull());
    expect(await screen.findByText("2 evaluaciones hoy")).toBeOnTheScreen();
  });

  // V07-09: releasing it cancelled the appointment and rejected her transfer.
  it("says what happens to a payment still in review, and never «Pagada»", async () => {
    const cancel = jest.fn(() => new Response(null, { status: 204 }));
    const inReview = { ...isabel, paymentApproved: false };
    const { screen } = await openEvaluations("coordinator", [inReview], {
      "DELETE /api/v1/administrator/evaluations/evaluation-isabel": cancel,
    });

    await fireEvent.press(await screen.findByTestId("evaluation-row-evaluation-isabel"));
    await screen.findByTestId("evaluation-hero");
    expect(screen.queryByText("Pagada")).toBeNull();
    expect(screen.queryByRole("button", { name: "Liberar horario" })).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Cancelar evaluación" }));

    const sheet = within(await screen.findByTestId("cancel-evaluation-sheet"));
    expect(sheet.getByText("¿Cancelar esta evaluación?")).toBeOnTheScreen();
    expect(sheet.getByText("Le avisamos y el horario queda libre")).toBeOnTheScreen();
    expect(sheet.getByText("Su pago aún no está aprobado: queda rechazado")).toBeOnTheScreen();
    expect(sheet.queryByText(/^Puede reservar otra/)).toBeNull();
    await fireEvent.press(sheet.getByRole("button", { name: "Sí, cancelar evaluación" }));
    await waitFor(() => expect(cancel).toHaveBeenCalledTimes(1));
  });

  it("cancels an included evaluation for the Administrator (E-H15b/H15c)", async () => {
    const cancel = jest.fn(() => new Response(null, { status: 204 }));
    const { screen } = await openEvaluations("administrator", [isabel, sofiaEvaluation], {
      "DELETE /api/v1/administrator/evaluations/evaluation-sofia": cancel,
    });

    await fireEvent.press(await screen.findByTestId("evaluation-row-evaluation-sofia"));

    const hero = within(await screen.findByTestId("evaluation-hero"));
    expect(hero.getByText("Hoy · 16:00 · 45 min")).toBeOnTheScreen();
    expect(hero.getByText("Incluida")).toBeOnTheScreen();
    expect(screen.getByLabelText("Plan: Trimestral 36 clases")).toBeOnTheScreen();
    expect(screen.getByLabelText("Vence: jue 31 dic")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Liberar horario" })).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Cancelar evaluación" }));

    const sheet = within(await screen.findByTestId("cancel-evaluation-sheet"));
    expect(sheet.getByText("¿Cancelar esta evaluación?")).toBeOnTheScreen();
    expect(sheet.getByText("Hoy, 16:00 · Sofía Guzmán")).toBeOnTheScreen();
    expect(sheet.getByText("Le avisamos y el horario queda libre")).toBeOnTheScreen();
    expect(
      sheet.getByText("Puede reservar otra dentro de las fechas de su plan"),
    ).toBeOnTheScreen();
    expect(sheet.getByText("No se puede deshacer.")).toBeOnTheScreen();
    await fireEvent.press(sheet.getByRole("button", { name: "Sí, cancelar evaluación" }));

    await waitFor(() => expect(cancel).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.queryByTestId("evaluation-hero")).toBeNull());
  });

  it("keeps the sheet open with a red notice when the request fails", async () => {
    const { screen } = await openEvaluations("coordinator", [sofiaEvaluation], {
      "DELETE /api/v1/administrator/evaluations/evaluation-sofia": () =>
        jsonResponse({ code: "evaluation_not_booked", status: 409 }, 409),
    });

    await fireEvent.press(await screen.findByTestId("evaluation-row-evaluation-sofia"));
    await fireEvent.press(await screen.findByRole("button", { name: "Cancelar evaluación" }));
    const sheet = within(await screen.findByTestId("cancel-evaluation-sheet"));
    await fireEvent.press(sheet.getByRole("button", { name: "Sí, cancelar evaluación" }));

    expect(await sheet.findByText("No pudimos cancelar la evaluación.")).toBeOnTheScreen();
    expect(screen.getByTestId("evaluation-hero")).toBeOnTheScreen();
  });

  it("leaves out Plan, Vence and Teléfono when the evaluation does not carry them", async () => {
    const bare = adminEvaluation({
      evaluationId: "evaluation-bare",
      clientName: "Lucía Fernández",
      startsAt: isabel.startsAt,
      endsAt: isabel.endsAt,
    });
    const { screen } = await openEvaluations("coordinator", [bare]);

    await fireEvent.press(await screen.findByTestId("evaluation-row-evaluation-bare"));

    expect(await screen.findByTestId("evaluation-hero")).toBeOnTheScreen();
    expect(screen.queryByText("Plan")).toBeNull();
    expect(screen.queryByText("Vence")).toBeNull();
    expect(screen.queryByText("Teléfono")).toBeNull();
  });

  // Audit V07-02: once it starts it took place; nobody frees its time.
  it.each([
    ["10:29", true],
    ["10:31", false],
  ])("offers «Liberar horario» only before the start (%s)", async (time, offered) => {
    readAt(time);
    const { screen } = await openEvaluations("coordinator", [isabel]);

    await fireEvent.press(await screen.findByTestId("evaluation-row-evaluation-isabel"));

    expect(await screen.findByTestId("evaluation-hero")).toBeOnTheScreen();
    expect(screen.queryByTestId("evaluation-end") !== null).toBe(offered);
  });

  it("opens the detail in the tablet's centred column (E-H14T/H15T)", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const { screen } = await openEvaluations("coordinator", [isabel]);

    await fireEvent.press(await screen.findByTestId("evaluation-row-evaluation-isabel"));

    expect(await screen.findByTestId("evaluation-hero")).toBeOnTheScreen();
    expect(screen.getByTestId("review-column")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Liberar horario" })).toBeOnTheScreen();
  });
});
