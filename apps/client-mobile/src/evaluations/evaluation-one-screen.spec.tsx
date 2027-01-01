import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { StyleSheet } from "react-native";

import { ancestorBackgrounds, jsonResponse, routeFetcher } from "../test-support";
import {
  baseRoutes,
  boliviaInstant,
  civilDateIn,
  dayName,
  day,
  firstDay,
  monthOfToday,
  openProfileRow,
  page,
  secondDay,
  slot,
  upcomingEvaluation,
} from "./evaluation-test-support";

jest.setTimeout(30_000);

// Walkthrough finding 70 (follow-up 264, option A): one «Evaluación
// nutricional» with the next Evaluation on top, the slots below and
// «Anteriores» at the foot.
const nextStart = boliviaInstant(civilDateIn(6), "09:00");
const paid = (overrides: Record<string, unknown> = {}) =>
  upcomingEvaluation("evaluation-paid", nextStart, {
    included: false,
    priceCentavos: 7_000,
    paymentId: "payment-1",
    receiptAttached: true,
    cancellable: false,
    reschedulable: true,
    paymentState: "confirmed",
    ...overrides,
  });
const pastEvaluation = upcomingEvaluation("evaluation-past", new Date(Date.now() - 30 * day), {
  state: "completed",
  cancellable: false,
});

const fetcherWith = (upcoming: unknown[], extra: Parameters<typeof routeFetcher>[0] = {}) =>
  routeFetcher({
    ...baseRoutes(),
    "/api/v1/evaluations?scope=upcoming": () => jsonResponse(page(upcoming)),
    "/api/v1/evaluations?scope=past": () => jsonResponse(page([pastEvaluation])),
    ...extra,
  });

describe("One Evaluación nutricional screen", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("leaves Perfil with one evaluation row", async () => {
    const screen = await openProfileRow(fetcherWith([]), "Evaluación nutricional");

    expect(await screen.findByText("Reserva tu evaluación")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: /^Volver/ }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Evaluación nutricional" })).toBeOnTheScreen();
    });
    expect(screen.queryByRole("button", { name: "Mis evaluaciones" })).toBeNull();
  });

  // It absorbed Mis evaluaciones, a browsing screen (follow-up 254 § 3): the
  // bar stays, and hides only inside Confirma tu evaluación.
  it("keeps the tab bar here and hides it on Confirma tu evaluación", async () => {
    const screen = await openProfileRow(fetcherWith([]), "Evaluación nutricional");

    expect(await screen.findByText("Reserva tu evaluación")).toBeOnTheScreen();
    expect(screen.getByRole("tab", { name: /^Reservar$/ })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Horario 09:00" }));
    expect(await screen.findByText("Confirma tu evaluación")).toBeOnTheScreen();
    await waitFor(() => {
      expect(screen.queryByRole("tab", { name: /^Reservar$/ })).toBeNull();
    });
  });

  it("shows the slots and the past Evaluations when nothing is booked", async () => {
    const screen = await openProfileRow(fetcherWith([]), "Evaluación nutricional");

    expect(await screen.findByText("Reserva tu evaluación")).toBeOnTheScreen();
    expect(screen.queryByTestId("next-evaluation")).toBeNull();
    expect(screen.getByRole("button", { name: "Horario 09:00" })).toBeOnTheScreen();
    expect(await screen.findByText("Anteriores")).toBeOnTheScreen();
  });

  it("puts an included Evaluation on top with Cancelar evaluación", async () => {
    let cancelled = false;
    const included = upcomingEvaluation("evaluation-free", nextStart);
    const screen = await openProfileRow(
      routeFetcher({
        ...baseRoutes(),
        "/api/v1/evaluations?scope=upcoming": () => jsonResponse(page(cancelled ? [] : [included])),
        "DELETE /api/v1/evaluations/evaluation-free": () => {
          cancelled = true;
          return new Response(null, { status: 204 });
        },
      }),
      "Evaluación nutricional",
    );

    const card = await screen.findByTestId("next-evaluation");
    // FIX-089: a normal state is a Crema line on the hero, not a chip.
    const state = within(card).getByText("Gratis · primera del trimestre");
    expect(state).toHaveStyle({ color: "#6A4643" });
    expect(ancestorBackgrounds(state)[0]).toBe("#DABDB8");
    expect(within(card).getByText("09:00")).toBeOnTheScreen();
    expect(screen.getByText("Puedes cancelarla hasta 2 h 30 antes.")).toBeOnTheScreen();
    expect(screen.getByText("¿Otra evaluación?")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Cancelar evaluación" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Sí, cancelar evaluación" }));

    await waitFor(() => expect(screen.queryByTestId("next-evaluation")).toBeNull());
    expect(screen.getByText("Reserva tu evaluación")).toBeOnTheScreen();
  });

  // Test 304 B: «Inténtalo de nuevo» would stand over the turnos, or over another Evaluation.
  it("does not say a cancellation failed once the evaluation is gone", async () => {
    let cancelled = false;
    const failed = "No pudimos cancelar la evaluación. Inténtalo de nuevo.";
    const before = paid({ cancellable: true });
    const screen = await openProfileRow(
      fetcherWith([], {
        "/api/v1/evaluations?scope=upcoming": () => jsonResponse(page(cancelled ? [] : [before])),
        "DELETE /api/v1/evaluations/evaluation-paid": () => {
          cancelled = true;
          throw new TypeError("Network request failed");
        },
      }),
      "Evaluación nutricional",
    );

    await fireEvent.press(await screen.findByRole("button", { name: "Cancelar evaluación" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Sí, cancelar evaluación" }));

    expect(await screen.findByText("Reserva tu evaluación")).toBeOnTheScreen();
    expect(screen.queryByText(failed)).toBeNull();
  });

  // Audit 5-04: «Evaluación confirmada» or «reprogramada» over a cancelled one read as standing.
  it("puts the earlier toast away when she cancels", async () => {
    let cancelled = false;
    const moved = paid({
      cancellable: true,
      startsAt: boliviaInstant(secondDay, "15:00").toISOString(),
    });
    const before = paid({ cancellable: true });
    let posted = false;
    const screen = await openProfileRow(
      fetcherWith([], {
        "/api/v1/evaluations?scope=upcoming": () =>
          jsonResponse(page(cancelled ? [] : [posted ? moved : before])),
        "POST /api/v1/evaluations/evaluation-paid/reschedule": () => {
          posted = true;
          return jsonResponse(moved);
        },
        "DELETE /api/v1/evaluations/evaluation-paid": () => {
          cancelled = true;
          return new Response(null, { status: 204 });
        },
      }),
      "Evaluación nutricional",
    );
    await fireEvent.press(await screen.findByRole("button", { name: "Cambiar evaluación" }));

    expect(await screen.findByText("Elige el nuevo horario")).toBeOnTheScreen();
    expect(screen.getByText(/^Cambias tu evaluación del /)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: dayName(secondDay) }));
    await fireEvent.press(screen.getByRole("button", { name: "Horario 15:00" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Sí, cambiar evaluación" }));

    expect(await screen.findByText("Evaluación cambiada")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Cancelar evaluación" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Sí, cancelar evaluación" }));

    await waitFor(() => expect(screen.queryByText("Evaluación cambiada")).toBeNull());
  });

  it("reads Pago en revisión and still offers Cambiar evaluación", async () => {
    const screen = await openProfileRow(
      fetcherWith([paid({ paymentState: "pending" })]),
      "Evaluación nutricional",
    );

    const card = await screen.findByTestId("next-evaluation");
    expect(within(card).getByText("Bs 70 · Pago en revisión")).toBeOnTheScreen();
    expect(screen.queryByText(/El estudio revisa tu comprobante/)).toBeNull();
    expect(screen.getByRole("button", { name: "Cambiar evaluación" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Cancelar evaluación" })).toBeNull();
  });

  it("moves a paid Evaluation on the same screen and stays there", async () => {
    let posted = false;
    const moved = paid({ startsAt: boliviaInstant(secondDay, "15:00").toISOString() });
    const screen = await openProfileRow(
      fetcherWith([], {
        "/api/v1/evaluations?scope=upcoming": () => jsonResponse(page([posted ? moved : paid()])),
        "POST /api/v1/evaluations/evaluation-paid/reschedule": (init) => {
          posted = true;
          expect(JSON.parse(String(init?.body))).toEqual({ slotId: "slot-3" });
          return jsonResponse(moved);
        },
      }),
      "Evaluación nutricional",
    );

    const card = await screen.findByTestId("next-evaluation");
    expect(within(card).getByText("Bs 70 · Pagada")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Cambiar evaluación" }));

    expect(await screen.findByText("Elige el nuevo horario")).toBeOnTheScreen();
    expect(screen.getByText(/^Cambias tu evaluación del /)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: dayName(secondDay) }));
    await fireEvent.press(screen.getByRole("button", { name: "Horario 15:00" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Sí, cambiar evaluación" }));

    expect(await screen.findByText("Evaluación cambiada")).toBeOnTheScreen();
    await waitFor(() => expect(within(card).getByText("15:00")).toBeOnTheScreen());
    expect(screen.queryByText("Elige el nuevo horario")).toBeNull();
  });

  // C13k4: inside «¿Otra evaluación?» the used month is plain content (gap 8),
  // never a second card; round 2 drops the «Tu última evaluación» inset.
  it("draws the used month as plain content inside «¿Otra evaluación?»", async () => {
    const screen = await openProfileRow(
      fetcherWith([paid()], {
        "/api/v1/evaluation-slots": () =>
          jsonResponse({
            days: [
              { date: firstDay, slots: [slot("slot-1", firstDay, "10:00", { bookable: false })] },
            ],
            months: [
              {
                month: monthOfToday(0),
                status: "used",
                evaluation: { id: "evaluation-paid", startsAt: nextStart.toISOString() },
              },
              { month: monthOfToday(1), status: "available", evaluation: null },
            ],
          }),
      }),
      "Evaluación nutricional",
    );

    const other = within(await screen.findByTestId("evaluation-other"));
    const used = other.getByText("No hay horarios por ahora.").parent;
    const flat = StyleSheet.flatten(used?.props.style);
    expect(flat).toMatchObject({ gap: 4 });
    expect(flat).not.toHaveProperty("backgroundColor");
    expect(other.queryByText(/Podrás agendar/)).toBeNull();
    expect(other.queryByText("Tu última evaluación")).toBeNull();
  });

  // C13v (round 2): no body «Volver»; the header's back leaves the move first.
  it("leaves the reschedule through the header back and stays on the screen", async () => {
    const screen = await openProfileRow(fetcherWith([paid()]), "Evaluación nutricional");

    await fireEvent.press(await screen.findByRole("button", { name: "Cambiar evaluación" }));
    expect(await screen.findByText("Elige el nuevo horario")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Volver a tu cita" })).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: /^Volver/ }));

    expect(await screen.findByText("¿Otra evaluación?")).toBeOnTheScreen();
    expect(screen.getByTestId("next-evaluation")).toBeOnTheScreen();
  });

  it("asks her to choose another slot once the studio released hers", async () => {
    const screen = await openProfileRow(
      fetcherWith([paid({ slotReleased: true, reschedulable: false })]),
      "Evaluación nutricional",
    );

    const card = await screen.findByTestId("next-evaluation");
    // A released slot is the exception: the one Rubor pill (FIX-089).
    expect(
      within(within(card).getByTestId("exception-pill")).getByText("El estudio liberó tu horario"),
    ).toBeOnTheScreen();
    expect(screen.getByText("Tu pago de Bs 70 sigue vigente.")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Elegir horario" }));
    expect(await screen.findByText("Elige el nuevo horario")).toBeOnTheScreen();
    // C13g2: the released turno's move carries no window line.
    expect(screen.queryByText(/^Puedes cambiarla/)).toBeNull();
  });
});
