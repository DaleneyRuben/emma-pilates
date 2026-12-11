import { cleanup, fireEvent, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse, routeFetcher } from "../test-support";
import {
  baseRoutes,
  boliviaInstant,
  monthOfToday,
  openProfileRow,
  page,
  spanishMonth,
  upcomingEvaluation,
} from "./evaluation-test-support";

jest.setTimeout(30_000);

// Decided for MOB-022: name the month wherever it can differ from today's.
describe("Evaluation month copy (13, 14, 15)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("names the used month on 13 when it is a later one", async () => {
    const nextMonth = monthOfToday(1);
    const used = boliviaInstant(nextMonth, "09:00");
    const fetcher = routeFetcher(
      baseRoutes({
        "/api/v1/evaluation-slots": () =>
          jsonResponse({
            days: [],
            months: [
              { month: monthOfToday(0), status: "available", evaluation: null },
              {
                month: nextMonth,
                status: "used",
                evaluation: { id: "evaluation-1", startsAt: used.toISOString() },
              },
            ],
          }),
      }),
    );
    const screen = await openProfileRow(fetcher, "Evaluación nutricional");

    expect(
      await screen.findByText(`Ya usaste tu evaluación de ${spanishMonth(nextMonth)}.`),
    ).toBeOnTheScreen();
  });

  it("says where to cancel on 14", async () => {
    const screen = await openProfileRow(routeFetcher(baseRoutes()), "Evaluación nutricional");
    await fireEvent.press(await screen.findByRole("button", { name: "Turno 09:00" }));

    // C14: the cancellation limit is one of the terms rows.
    expect(await screen.findByText("Cancela hasta 2 h 30 antes")).toBeOnTheScreen();
  });

  // C14e2 / C14c2 (round 2): the refusals name the studio's window, and
  // «Elige otro.» is gone.
  it("names the studio's window when the turno closed before she confirmed", async () => {
    const screen = await openProfileRow(
      routeFetcher(
        baseRoutes({
          "POST /api/v1/evaluation-slots/slot-1/evaluations": () =>
            jsonResponse({ code: "evaluation_booking_closed", status: 409 }, 409),
        }),
      ),
      "Evaluación nutricional",
    );
    await fireEvent.press(await screen.findByRole("button", { name: "Turno 09:00" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Confirmar evaluación" }));

    expect(
      await screen.findByText("Ese horario ya cerró: se puede reservar hasta 2 h 30 antes."),
    ).toBeOnTheScreen();
  });

  it("says a taken turno is no longer available, without «Elige otro.»", async () => {
    const screen = await openProfileRow(
      routeFetcher(
        baseRoutes({
          "POST /api/v1/evaluation-slots/slot-2/evaluations": () =>
            jsonResponse({ code: "evaluation_slot_unavailable", status: 409 }, 409),
        }),
      ),
      "Evaluación nutricional",
    );
    await fireEvent.press(await screen.findByRole("button", { name: "Turno 09:45" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Confirmar evaluación" }));

    expect(await screen.findByText("Ese horario ya no está disponible.")).toBeOnTheScreen();
  });

  // BG-1: the window is the studio's; while its rules are unknown the row
  // is left out rather than guessed.
  it("leaves the cancel row out when the studio rules do not load", async () => {
    const screen = await openProfileRow(
      routeFetcher(
        baseRoutes({
          "/api/v1/studio-rules": () => jsonResponse({ code: "unavailable", status: 503 }, 503),
        }),
      ),
      "Evaluación nutricional",
    );
    await fireEvent.press(await screen.findByRole("button", { name: "Turno 09:00" }));

    expect(await screen.findByText("Es gratis: no usa clases de tu plan")).toBeOnTheScreen();
    expect(screen.queryByText(/^Cancela hasta/)).toBeNull();
  });

  it("names the freed month when the cancelled Evaluation is next month's", async () => {
    const nextMonth = monthOfToday(1);
    const startsAt = boliviaInstant(nextMonth, "10:00");
    const fetcher = routeFetcher(
      baseRoutes({
        "/api/v1/evaluations?scope=upcoming": () =>
          jsonResponse(page([upcomingEvaluation("evaluation-next", startsAt)])),
      }),
    );
    const screen = await openProfileRow(fetcher, "Evaluación nutricional");

    await fireEvent.press(await screen.findByRole("button", { name: "Cancelar evaluación" }));
    const sheet = within(screen.getByTestId("cancel-evaluation-sheet"));

    expect(
      sheet.getByText(`Podrás reservar otra evaluación para ${spanishMonth(nextMonth)}.`),
    ).toBeOnTheScreen();
  });
});
