import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { addCivilDays, boliviaCivilDate, clearMobileQueryCache } from "@pilates/mobile-core";
import { DeviceEventEmitter, Dimensions, ScrollView, StyleSheet, View } from "react-native";
import { measureInOrder } from "@pilates/mobile-core/measure-test-support";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";
import { dayMonth } from "./freeze-window";

// Walkthrough finding 51 (DES-015, follow-up 259 A): Pausar plan picks the
// dates on a month calendar, says «hasta 15 días» and the moved end, refuses
// what the backend refuses before sending, and names a server refusal.
// Every date is relative to today, so the spec holds on any day.
const today = boliviaCivilDate(new Date());
const termEndsOn = addCivilDays(today, 83);
const start = addCivilDays(today, 8);
const end = addCivilDays(start, 6);

const view = (extra: Record<string, unknown> = {}) => ({
  status: "active",
  subscription: {
    id: "subscription-1",
    planName: "Trimestral 36 clases",
    originalClassAllowance: 36,
    remainingClassAllowance: 30,
    startsOn: addCivilDays(today, -6),
    endsOn: termEndsOn,
  },
  nextSubscription: null,
  freeze: null,
  canRequestFreeze: true,
  ...extra,
});

const monthsFromToday = (day: string) =>
  (Number(day.slice(0, 4)) - Number(today.slice(0, 4))) * 12 +
  Number(day.slice(5, 7)) -
  Number(today.slice(5, 7));

async function openFreeze(routes: Parameters<typeof routeFetcher>[0]) {
  const fetcher = routeFetcher({
    "/api/v1/clients/current": () =>
      jsonResponse({ id: "client-1", name: "Carla Ríos", email: "carla@example.com" }),
    ...routes,
  });
  const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
  await waitFor(() => {
    expect(screen.getByRole("button", { name: /^Mi plan/ })).toBeOnTheScreen();
  });
  await fireEvent.press(screen.getByRole("button", { name: /^Mi plan/ }));
  await waitFor(() => {
    expect(screen.getByRole("button", { name: /^Pausar plan/ })).toBeOnTheScreen();
  });
  await fireEvent.press(screen.getByRole("button", { name: /^Pausar plan/ }));
  await waitFor(() => {
    expect(screen.getByRole("header", { name: "Pausar plan" })).toBeOnTheScreen();
  });
  return { fetcher, screen };
}

// The calendar reads each day to a screen reader as «vie 16 de octubre».
const calendarMonth = new Intl.DateTimeFormat("es-BO", { month: "long", timeZone: "UTC" });
const calendarDay = (day: string) =>
  `${Number(day.slice(8))} de ${calendarMonth.format(new Date(`${day}T12:00:00.000Z`))}`;

async function pressDay(
  screen: Awaited<ReturnType<typeof render>>,
  day: string,
  shown: { month: number },
) {
  while (shown.month < monthsFromToday(day)) {
    await fireEvent.press(screen.getByRole("button", { name: "Mes siguiente" }));
    shown.month += 1;
  }
  await fireEvent.press(
    screen.getByRole("button", { name: new RegExp(`^\\S+ ${calendarDay(day)}`) }),
  );
}

describe("Pausar plan", () => {
  afterEach(async () => {
    await cleanup();
    jest.restoreAllMocks();
    clearMobileQueryCache();
  });

  it("leads the rules line with the kit's info glyph, not the alert (C12i1)", async () => {
    const { screen } = await openFreeze({
      "/api/v1/clients/current/subscription": () => jsonResponse(view()),
    });

    const rules = await screen.findByTestId("freeze-rules");
    expect(within(rules).getByTestId("glyph-info", { includeHiddenElements: true })).toBeTruthy();
    expect(within(rules).queryByTestId("glyph-alert", { includeHiddenElements: true })).toBeNull();
  });

  // Round 2 C12i1: the rules in one sentence, the field without a placeholder,
  // and the cancelled classes said plainly.
  it("states the rules, asks for the reason and says what happens to bookings", async () => {
    const { screen } = await openFreeze({
      "/api/v1/clients/current/subscription": () => jsonResponse(view()),
    });

    expect(
      await screen.findByText("Puedes pausar hasta 15 días, una vez por plan."),
    ).toBeOnTheScreen();
    expect(screen.getByText("Toca el primer día.")).toBeOnTheScreen();
    expect(screen.getByLabelText("Motivo")).not.toHaveProp("placeholder", expect.any(String));
    expect(
      screen.getByText("Tus reservas de esos días se cancelan y vuelven a tu plan."),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/^Tranquila/)).toBeNull();
  });

  it("goes to the calendar when the dates are missing, then to the reason", async () => {
    const announce = measureInOrder();
    const { screen } = await openFreeze({
      "/api/v1/clients/current/subscription": () => jsonResponse(view()),
    });

    await fireEvent.press(screen.getByRole("button", { name: "Enviar solicitud" }));
    await waitFor(() =>
      expect(announce).toHaveBeenLastCalledWith("Toca el primer día.", { queue: true }),
    );

    const shown = { month: 0 };
    await pressDay(screen, start, shown);
    await pressDay(screen, end, shown);
    await fireEvent.press(screen.getByRole("button", { name: "Enviar solicitud" }));
    await waitFor(() =>
      expect(announce).toHaveBeenLastCalledWith("Falta este dato", { queue: true }),
    );
    announce.mockRestore();
    jest.mocked(View.prototype.measureLayout).mockRestore();
    jest.mocked(ScrollView.prototype.getNativeScrollRef).mockRestore();
  });

  it("picks a range, shows the days and the moved end, and sends it", async () => {
    let current = view();
    const requests: unknown[] = [];
    const { screen } = await openFreeze({
      "/api/v1/clients/current/subscription": () => jsonResponse(current),
      "POST /api/v1/freezes": (init) => {
        requests.push(JSON.parse(String(init?.body)));
        current = view({
          freeze: { id: "freeze-1", state: "requested", startsOn: start, endsOn: end },
          canRequestFreeze: false,
        });
        return jsonResponse({ id: "freeze-1", state: "requested" }, 201);
      },
    });

    expect(screen.getByText(/hasta 15 días/)).toBeOnTheScreen();
    // Owner, 2027-01-01: no box at the top; the calendar and the reason say it.
    const calendar = screen.getByTestId("freeze-calendar-card");
    expect(calendar).not.toHaveStyle({ borderColor: "#A04640" });
    await fireEvent.press(screen.getByRole("button", { name: "Enviar solicitud" }));
    expect(screen.queryByText(/Faltan? \d/)).toBeNull();
    expect(calendar).toHaveStyle({ borderColor: "#A04640", borderWidth: 2 });
    expect(screen.getByRole("alert", { name: "Toca el primer día." })).toBeOnTheScreen();
    expect(screen.getByText("Falta este dato")).toBeOnTheScreen();

    const shown = { month: 0 };
    await pressDay(screen, start, shown);
    // Round 2 C12i5: the last day she can pick, in one short hint.
    expect(
      screen.getByText(`Toca el último día: hasta el ${dayMonth(addCivilDays(start, 14))}.`),
    ).toBeOnTheScreen();
    expect(screen.getByTestId("freeze-rules")).toBeOnTheScreen();
    await pressDay(screen, end, shown);

    expect(screen.getByText("7 días")).toBeOnTheScreen();
    // Round 2 C12i: with the range chosen the summary says it, no rules line.
    expect(screen.queryByTestId("freeze-rules")).toBeNull();
    expect(screen.getByText(dayMonth(addCivilDays(termEndsOn, 7)))).toBeOnTheScreen();
    expect(screen.getByText(`antes, el ${dayMonth(termEndsOn)}`)).toBeOnTheScreen();
    expect(calendar).not.toHaveStyle({ borderColor: "#A04640" });
    expect(screen.getByText("Falta este dato")).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByLabelText("Motivo"), "Viaje familiar");
    await fireEvent.press(screen.getByRole("button", { name: "Enviar solicitud" }));

    await waitFor(() => {
      expect(screen.getByText("En revisión")).toBeOnTheScreen();
    });
    expect(requests).toHaveLength(1);
    expect(requests).toEqual([
      { subscriptionId: "subscription-1", startsOn: start, endsOn: end, reason: "Viaje familiar" },
    ]);
  });

  // Pauses round (iPhone): the keyboard covered «Motivo», so she typed blind.
  it("moves up for the keyboard", async () => {
    const { screen } = await openFreeze({
      "/api/v1/clients/current/subscription": () => jsonResponse(view()),
    });
    await fireEvent(screen.getByTestId("freeze-form"), "layout", {
      nativeEvent: { layout: { height: 800, width: 400, x: 0, y: 0 } },
      persist: () => undefined,
    });

    await act(async () => {
      DeviceEventEmitter.emit("keyboardWillShow", {
        endCoordinates: { height: 300, screenX: 0, screenY: 500, width: 400 },
      });
    });

    expect(screen.getByTestId("freeze-form")).toHaveStyle({ paddingBottom: 300 });
  });

  it("explains a day past the 15th instead of picking it", async () => {
    const { screen } = await openFreeze({
      "/api/v1/clients/current/subscription": () => jsonResponse(view()),
    });

    const shown = { month: 0 };
    await pressDay(screen, start, shown);
    await pressDay(screen, addCivilDays(start, 15), shown);

    expect(
      screen.getByText(
        `Puedes pausar hasta 15 días: el último día posible es el ${dayMonth(addCivilDays(start, 14))}.`,
      ),
    ).toBeOnTheScreen();
    // Round 2 C12i9: the reason already names the date, so the hint does not,
    // and the rules line goes (C12i3 too).
    expect(screen.getByText("Toca el último día.")).toBeOnTheScreen();
    expect(screen.queryByTestId("freeze-rules")).toBeNull();
    expect(screen.queryByText("16 días")).toBeNull();
  });

  // C12i10, 12Ti2: a next plan does not take days away; it moves with the pause.
  it.each([390, 1024])("says when the next plan starts, at %i pt", async (width) => {
    jest.spyOn(Dimensions, "get").mockReturnValue({ width, height: 1000, scale: 2, fontScale: 1 });
    const nextStart = addCivilDays(termEndsOn, 1);
    const { screen } = await openFreeze({
      "/api/v1/clients/current/subscription": () =>
        jsonResponse(view({ queuedPlanStartsOn: nextStart, freezeMovesNextPlan: true })),
    });
    expect(screen.getByText(/También las de tu próximo plan/)).toBeOnTheScreen();

    const shown = { month: 0 };
    await pressDay(screen, start, shown);
    await pressDay(screen, end, shown);

    const summary = within(screen.getByTestId("freeze-summary"));
    expect(
      summary.getByText(`Tu próximo plan empieza el ${dayMonth(addCivilDays(nextStart, 7))}`),
    ).toBeOnTheScreen();
    expect(summary.getByText(`Antes, el ${dayMonth(nextStart)}`)).toBeOnTheScreen();
    expect(
      screen.getByText(
        "Tus reservas de esos días se cancelan y vuelven a tu plan. También las de tu próximo plan, si caen antes de su nueva fecha.",
      ),
    ).toBeOnTheScreen();
  });

  it("offers the 15 days with a next plan an older server does not move", async () => {
    const { screen } = await openFreeze({
      "/api/v1/clients/current/subscription": () =>
        jsonResponse(view({ queuedPlanStartsOn: addCivilDays(termEndsOn, 1) })),
    });

    const shown = { month: 0 };
    await pressDay(screen, start, shown);
    await pressDay(screen, addCivilDays(start, 14), shown);

    expect(screen.getByText("15 días")).toBeOnTheScreen();
    expect(screen.queryByText(/próximo plan/)).toBeNull();
  });

  it("turns blocked in one neutral line when she already asked elsewhere", async () => {
    let current: Record<string, unknown> = view();
    const { screen } = await openFreeze({
      "/api/v1/clients/current/subscription": () => jsonResponse(current),
      "POST /api/v1/freezes": () => {
        current = view({
          canRequestFreeze: false,
          freeze: { id: "freeze-1", state: "requested", startsOn: start, endsOn: end },
        });
        return jsonResponse({ code: "freeze_not_allowed", status: 409 }, 409);
      },
    });

    const shown = { month: 0 };
    await pressDay(screen, start, shown);
    await pressDay(screen, end, shown);
    await fireEvent.changeText(screen.getByLabelText("Motivo"), "Viaje");
    await fireEvent.press(screen.getByRole("button", { name: "Enviar solicitud" }));

    // Follow-up 337k (owner, Option A; C12j): she can no longer
    // freeze, so the screen is one neutral line and nothing else: no rules
    // line, no Motivo, no bookings note and no «Enviar solicitud».
    const reason = "Ya pediste una pausa para este plan.";
    const notice = await screen.findByTestId("freeze-blocked");
    const words = within(notice).getByText(reason);
    expect(StyleSheet.flatten(words.props.style)?.color).not.toBe("#A04640");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(within(notice).getByTestId("glyph-info", { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByTestId("freeze-rules")).toBeNull();
    expect(screen.queryByLabelText("Motivo")).toBeNull();
    expect(screen.queryByText(/vuelven a tu plan/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Enviar solicitud" })).toBeNull();
  });

  it("says a refusal it cannot explain in one sentence (C12q)", async () => {
    const { screen } = await openFreeze({
      "/api/v1/clients/current/subscription": () => jsonResponse(view()),
      "POST /api/v1/freezes": () => jsonResponse({ code: "freeze_not_allowed", status: 409 }, 409),
    });

    const shown = { month: 0 };
    await pressDay(screen, start, shown);
    await pressDay(screen, end, shown);
    await fireEvent.changeText(screen.getByLabelText("Motivo"), "Viaje");
    await fireEvent.press(screen.getByRole("button", { name: "Enviar solicitud" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "No pudimos pausar tu plan con esas fechas.",
      );
    });
    expect(screen.queryByText(/Revisa las fechas/)).toBeNull();
  });
});
