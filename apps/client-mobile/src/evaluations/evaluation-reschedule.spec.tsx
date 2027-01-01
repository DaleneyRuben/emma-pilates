import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse, routeFetcher } from "../test-support";
import {
  availability,
  baseRoutes,
  boliviaInstant,
  dayName,
  firstDay,
  openProfileRow,
  page,
  secondDay,
  upcomingEvaluation,
} from "./evaluation-test-support";
import { evaluationDate } from "./evaluation-format";

jest.setTimeout(30_000);

// Follow-up 218 §3–4: the picker in reschedule mode and the sheet that
// confirms the move before the request is sent.
const paidFields = {
  included: false,
  priceCentavos: 7_000,
  paymentId: "payment-1",
  cancellable: false,
  reschedulable: true,
} as const;

const turno = (instant: Date | string) => {
  const date = evaluationDate(String(instant instanceof Date ? instant.toISOString() : instant));
  return date.charAt(0).toLowerCase() + date.slice(1);
};

const setUp = () => {
  const before = boliviaInstant(firstDay, "09:45");
  const after = boliviaInstant(secondDay, "15:00");
  const paid = upcomingEvaluation("evaluation-paid", before, { ...paidFields, slotId: "slot-2" });
  const moved = upcomingEvaluation("evaluation-paid", after, { ...paidFields, slotId: "slot-3" });
  let posted = false;
  const fetcher = routeFetcher({
    ...baseRoutes(),
    "/api/v1/evaluations?scope=upcoming": () => jsonResponse(page(posted ? [moved] : [paid])),
    "POST /api/v1/evaluations/evaluation-paid/reschedule": (init) => {
      posted = true;
      expect(JSON.parse(String(init?.body))).toEqual({ slotId: "slot-3" });
      expect(new Headers(init?.headers).get("idempotency-key")).toEqual(
        expect.stringMatching(/^[0-9a-f-]{36}$/),
      );
      return jsonResponse(moved);
    },
  });
  return { after, before, fetcher };
};

const rescheduleCalled = (fetcher: typeof globalThis.fetch) =>
  jest
    .mocked(fetcher)
    .mock.calls.some(([url]) => String(url).endsWith("/evaluation-paid/reschedule"));

const openPicker = async (fetcher: typeof globalThis.fetch) => {
  const screen = await openProfileRow(fetcher, "Evaluación nutricional");
  await fireEvent.press(await screen.findByRole("button", { name: "Cambiar evaluación" }));
  expect(await screen.findByText("Elige el nuevo horario")).toBeOnTheScreen();
  return screen;
};

describe("The times her plan does not reach (audit V07-01)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  const beyond = () => ({
    ...availability,
    planCoversEvaluation: true,
    days: availability.days.map((day) => ({
      ...day,
      slots: day.slots.map((entry) => ({ ...entry, coveredByPlan: day.date === firstDay })),
    })),
  });

  it("are not offered for a new one, and are to move the one she paid", async () => {
    const booking = await openProfileRow(
      routeFetcher(baseRoutes({ "/api/v1/evaluation-slots": () => jsonResponse(beyond()) })),
      "Evaluación nutricional",
    );
    expect(await booking.findByRole("button", { name: dayName(firstDay) })).toBeOnTheScreen();
    expect(booking.queryByRole("button", { name: dayName(secondDay) })).toBeNull();
    await cleanup();
    clearMobileQueryCache();

    const paid = upcomingEvaluation("evaluation-paid", boliviaInstant(firstDay, "09:45"), {
      ...paidFields,
      slotId: "slot-2",
    });
    const moving = await openPicker(
      routeFetcher(
        baseRoutes({
          "/api/v1/evaluation-slots": () => jsonResponse(beyond()),
          "/api/v1/evaluations?scope=upcoming": () => jsonResponse(page([paid])),
        }),
      ),
    );
    expect(await moving.findByRole("button", { name: dayName(secondDay) })).toBeOnTheScreen();
  });
});

describe("Rescheduling a paid Evaluation", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("speaks of a paid move, not a free booking, and hides the current turno", async () => {
    const { before, fetcher } = setUp();
    const screen = await openPicker(fetcher);

    expect(
      screen.getByText(`Cambias tu evaluación del ${turno(before)}, 09:45.`),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/evaluación gratuita/)).toBeNull();
    expect(screen.queryByText("¿Otra evaluación?")).toBeNull();
    expect(screen.getByText("Puedes cambiarla hasta 2 h 30 antes.")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Horario 09:45" })).toBeNull();
  });

  it("asks before moving and the X moves nothing", async () => {
    const { after, before, fetcher } = setUp();
    const screen = await openPicker(fetcher);
    await fireEvent.press(screen.getByRole("button", { name: dayName(secondDay) }));
    await fireEvent.press(screen.getByRole("button", { name: "Horario 15:00" }));

    expect(await screen.findByText("¿Cambiar tu evaluación?")).toBeOnTheScreen();
    expect(screen.getByText(`Antes: ${turno(before)}, 09:45`)).toBeOnTheScreen();
    expect(screen.getByText(`Ahora: ${turno(after)}, 15:00`)).toBeOnTheScreen();
    // C13w (round 2): one fact, no note about the freed turno.
    expect(screen.getByText("No pagas de nuevo.")).toBeOnTheScreen();
    expect(screen.queryByText(/queda libre/)).toBeNull();
    expect(rescheduleCalled(fetcher)).toBe(false);

    await fireEvent.press(
      within(screen.getByTestId("reschedule-evaluation-sheet")).getByRole("button", {
        name: "Cerrar",
      }),
    );
    await waitFor(() => {
      expect(screen.queryByText("¿Cambiar tu evaluación?")).toBeNull();
    });
    expect(rescheduleCalled(fetcher)).toBe(false);
    expect(screen.getByText("Elige el nuevo horario")).toBeOnTheScreen();
  });

  it("moves the paid Evaluation once confirmed, books nothing new and says so", async () => {
    const { fetcher } = setUp();
    const screen = await openPicker(fetcher);
    await fireEvent.press(screen.getByRole("button", { name: dayName(secondDay) }));
    await fireEvent.press(screen.getByRole("button", { name: "Horario 15:00" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Sí, cambiar evaluación" }));

    await waitFor(() => {
      expect(rescheduleCalled(fetcher)).toBe(true);
    });
    expect(fetcher).not.toHaveBeenCalledWith(
      expect.stringMatching(/\/evaluation-slots\/.*\/evaluations/),
      expect.anything(),
    );
    expect(await screen.findByText("Evaluación cambiada")).toBeOnTheScreen();
    // C13t3 (round 2): the toast drops its date line.
    expect(
      screen.queryByText(/^Miércoles|^Jueves|^Viernes|^Sábado|^Domingo|^Lunes|^Martes/),
    ).toBeNull();
    expect(screen.queryByText("Confirmar evaluación")).toBeNull();
  });
});
