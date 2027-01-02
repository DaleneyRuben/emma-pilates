import { act, cleanup, fireEvent } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { BackHandler } from "react-native";

import { jsonResponse, routeFetcher } from "../test-support";
import {
  baseRoutes,
  boliviaInstant,
  firstDay,
  openProfileRow,
  page,
  upcomingEvaluation,
} from "./evaluation-test-support";

jest.setTimeout(30_000);

type BackListener = Parameters<typeof BackHandler.addEventListener>[1];
// The listeners ignore the event; any value of its type will do.
const backPress = {} as Parameters<BackListener>[0];

// The Android back button: the newest listener runs first, as in BackHandler.
function trackBackListeners() {
  const listeners: BackListener[] = [];
  jest.spyOn(BackHandler, "addEventListener").mockImplementation((_event, listener) => {
    listeners.push(listener);
    return {
      remove: () => {
        listeners.splice(listeners.indexOf(listener), 1);
      },
    };
  });
  return { press: () => [...listeners].reverse().some((listener) => listener(backPress) === true) };
}

// CL-EVAL (C13v): the Android back button leaves the move first, as the
// header's back does, instead of leaving «Evaluación nutricional».
describe("the Android back button while moving an Evaluation", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  it("cancels the move and stays on the screen", async () => {
    const back = trackBackListeners();
    const paid = upcomingEvaluation("evaluation-paid", boliviaInstant(firstDay, "09:45"), {
      included: false,
      priceCentavos: 7_000,
      paymentId: "payment-1",
      cancellable: false,
      reschedulable: true,
      slotId: "slot-2",
    });
    const fetcher = routeFetcher({
      ...baseRoutes(),
      "/api/v1/evaluations?scope=upcoming": () => jsonResponse(page([paid])),
    });
    const screen = await openProfileRow(fetcher, "Evaluación nutricional");
    await fireEvent.press(await screen.findByRole("button", { name: "Cambiar evaluación" }));
    expect(await screen.findByText("Elige el nuevo horario")).toBeOnTheScreen();

    let handled = false;
    await act(async () => {
      handled = back.press();
    });

    expect(handled).toBe(true);
    expect(screen.queryByText("Elige el nuevo horario")).toBeNull();
    expect(screen.getByRole("button", { name: "Cambiar evaluación" })).toBeOnTheScreen();
  });

  it("still leaves the screen when nothing is moving", async () => {
    const back = trackBackListeners();
    const screen = await openProfileRow(
      routeFetcher({ ...baseRoutes() }),
      "Evaluación nutricional",
    );
    await screen.findByText("Reserva tu evaluación");

    await act(async () => {
      back.press();
    });

    expect(screen.queryByText("Reserva tu evaluación")).toBeNull();
  });
});
