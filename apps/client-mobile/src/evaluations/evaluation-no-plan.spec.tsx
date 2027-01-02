import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { Dimensions } from "react-native";

import App from "../../App";
import { expectOpenBlock } from "../block-test-support";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";
import {
  availability,
  baseRoutes,
  day,
  openProfileRow,
  page,
  upcomingEvaluation,
} from "./evaluation-test-support";

jest.setTimeout(30_000);

const past = upcomingEvaluation("evaluation-past", new Date(Date.now() - 30 * day), {
  state: "completed",
  cancellable: false,
});

// Follow-up 294 §2 (C13b, owner 2026-11-28): with no Plan that covers an
// Evaluation (as the server says), she sees the real days and times under a
// notice card, and a time opens the C13b2 sheet instead of booking.
const noPlanRoutes = (overrides: Record<string, () => Response | Promise<Response>> = {}) =>
  baseRoutes({
    "/api/v1/evaluation-slots": () =>
      jsonResponse({ ...availability, includedEvaluation: "none", planCoversEvaluation: false }),
    ...overrides,
  });

const expectNoPlanState = async (screen: Awaited<ReturnType<typeof render>>) => {
  await waitFor(() => expect(screen.getByTestId("evaluation-no-plan-notice")).toBeOnTheScreen());
  expectOpenBlock(screen.getByTestId("evaluation-no-plan-notice"));
  const notice = within(screen.getByTestId("evaluation-no-plan-notice"));
  expect(notice.getByText("Necesitas un plan activo")).toBeOnTheScreen();
  expect(
    notice.getByText("Con el plan trimestral, la primera evaluación del trimestre es gratis."),
  ).toBeOnTheScreen();
  expect(notice.getByRole("button", { name: "Ver planes" })).toBeOnTheScreen();
  expect(screen.getByText("Reserva tu evaluación")).toBeOnTheScreen();
  expect(await screen.findByRole("button", { name: /^Horario 09:00/ })).toBeOnTheScreen();
  expect(screen.queryByText("Necesitas un plan activo para reservar.")).toBeNull();
};

describe("Evaluación nutricional without a Plan that covers one", () => {
  afterEach(() => {
    cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  it("shows C13b with the real times when the server says no Plan covers her, whatever her Plan card says", async () => {
    const screen = await openProfileRow(routeFetcher(noPlanRoutes()), "Evaluación nutricional");

    await expectNoPlanState(screen);
  });

  it("shows C13b even with past Evaluations", async () => {
    const fetcher = routeFetcher(
      noPlanRoutes({
        "/api/v1/clients/current/subscription": () =>
          jsonResponse({ status: "none", subscription: null }),
        "/api/v1/evaluations?scope=past": () => jsonResponse(page([past])),
      }),
    );
    const screen = await openProfileRow(fetcher, "Evaluación nutricional");

    await expectNoPlanState(screen);
  });

  it("shows C13b from Inicio's «Evaluación nutricional»", async () => {
    const fetcher = routeFetcher(
      noPlanRoutes({
        "/api/v1/clients/current/subscription": () =>
          jsonResponse({ status: "none", subscription: null }),
      }),
    );
    const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
    await fireEvent.press(
      await screen.findByRole("button", { name: /^Evaluación nutricional/ }, { timeout: 10_000 }),
    );

    await expectNoPlanState(screen);
  });

  it("shows C13b on a tablet", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ fontScale: 1, height: 1194, scale: 2, width: 834 });
    const screen = await render(
      <App runtime={createClientRuntime(routeFetcher(noPlanRoutes()))} />,
    );
    await waitFor(() => expect(screen.getByTestId("tab-profile")).toBeOnTheScreen(), {
      timeout: 10_000,
    });
    await fireEvent.press(screen.getByTestId("tab-profile"));
    await fireEvent.press(await screen.findByRole("button", { name: "Evaluación nutricional" }));

    await expectNoPlanState(screen);
  });

  it("opens the C13b2 sheet from a time, which never books", async () => {
    const booked = jest.fn();
    const fetcher = routeFetcher(
      noPlanRoutes({ "POST /api/v1/evaluations": () => (booked(), jsonResponse({}, 201)) }),
    );
    const screen = await openProfileRow(fetcher, "Evaluación nutricional");
    await fireEvent.press(await screen.findByRole("button", { name: /^Horario 09:00/ }));

    const sheet = within(await screen.findByTestId("evaluation-no-plan-sheet"));
    expect(sheet.getByText("Necesitas un plan activo")).toBeOnTheScreen();
    expect(
      sheet.getByText("Con el plan trimestral, la primera evaluación del trimestre es gratis."),
    ).toBeOnTheScreen();
    await fireEvent.press(sheet.getByRole("button", { name: "Cerrar" }));
    await waitFor(() => expect(screen.queryByTestId("evaluation-no-plan-sheet")).toBeNull());
    expect(booked).not.toHaveBeenCalled();
    expect(screen.queryByText("Confirma tu evaluación")).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: /^Horario 09:00/ }));
    await fireEvent.press(
      within(await screen.findByTestId("evaluation-no-plan-sheet")).getByRole("button", {
        name: "Ver planes",
      }),
    );
    expect(await screen.findByText("Elige tu plan")).toBeOnTheScreen();
  });

  it("offers the turnos when the server says a Plan covers her, even with no current Plan card", async () => {
    const fetcher = routeFetcher(
      baseRoutes({
        "/api/v1/clients/current/subscription": () =>
          jsonResponse({ status: "none", subscription: null }),
        "/api/v1/evaluation-slots": () =>
          jsonResponse({ ...availability, includedEvaluation: "none", planCoversEvaluation: true }),
      }),
    );
    const screen = await openProfileRow(fetcher, "Evaluación nutricional");

    expect(await screen.findByRole("button", { name: /^Horario 09:00/ })).toBeOnTheScreen();
    expect(screen.queryByText(/Necesitas un plan activo/)).toBeNull();
  });
});
