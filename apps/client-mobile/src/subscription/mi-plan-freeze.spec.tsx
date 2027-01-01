import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { addCivilDays, boliviaCivilDate, clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";
import { dayMonth, freezeRange } from "./freeze-window";

// Walkthrough findings 51, 53 and 54 (DES-015, follow-up 259 A): Mi plan
// keeps the plan card as its one colour, shows the Freeze as a card in each
// state instead of a loose line, and lets the Client withdraw a request.
const today = boliviaCivilDate(new Date());
const termEndsOn = addCivilDays(today, 83);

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

async function openMiPlan(routes: Parameters<typeof routeFetcher>[0]) {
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
    expect(screen.getByTestId("subscription-hero")).toBeOnTheScreen();
  });
  return screen;
}

// FIX-082 (Mi plan option A): the Freeze is one row; its detail opens on tap.
async function openFreezeRow(screen: Awaited<ReturnType<typeof openMiPlan>>) {
  await fireEvent.press(within(screen.getByTestId("freeze-card")).getAllByRole("button")[0]!);
}

describe("Mi plan with a Freeze", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("shows a request in review with its dates and new end, and withdraws it", async () => {
    const start = addCivilDays(today, 8);
    const end = addCivilDays(start, 6);
    let current: Record<string, unknown> = view({
      freeze: { id: "freeze-1", state: "requested", startsOn: start, endsOn: end },
      canRequestFreeze: false,
    });
    const withdrawn: string[] = [];
    const screen = await openMiPlan({
      "/api/v1/clients/current/subscription": () => jsonResponse(current),
      "POST /api/v1/freezes/freeze-1/withdrawal": () => {
        withdrawn.push("freeze-1");
        current = view({
          freeze: { id: "freeze-1", state: "withdrawn", startsOn: start, endsOn: end },
        });
        return jsonResponse({ state: "withdrawn" });
      },
    });

    // Round 2 C12c: the tag alone, without its «· …» tail.
    expect(screen.getByText("En revisión")).toBeOnTheScreen();
    expect(screen.queryByText(/^En revisión ·/)).toBeNull();
    expect(screen.getByText(freezeRange(start, end))).toBeOnTheScreen();
    const card = screen.getByTestId("freeze-card");
    expect(
      within(card).getByTestId("chevron-down", { includeHiddenElements: true }),
    ).toBeOnTheScreen();
    // C12c3: withdrawing is there with the row closed.
    expect(screen.getByRole("button", { name: "Retirar solicitud" })).toBeOnTheScreen();
    expect(screen.queryByText("Tu plan vencería el")).toBeNull();
    await openFreezeRow(screen);
    // C12c: the open card's chevron points up.
    expect(
      within(card).getByTestId("chevron-up", { includeHiddenElements: true }),
    ).toBeOnTheScreen();
    expect(screen.getByText("Tu plan vencería el")).toBeOnTheScreen();
    expect(screen.getByText(dayMonth(addCivilDays(termEndsOn, 7)))).toBeOnTheScreen();
    expect(screen.queryByText("Tu solicitud de pausa está en revisión.")).toBeNull();
    expect(screen.queryByText("Te avisamos cuando la administración responda.")).toBeNull();
    expect(screen.queryByRole("button", { name: /^Pausar plan/ })).toBeNull();

    // Owner 2026-11-08 («LO APRUEBO»): a discreet link, a sheet like
    // «¿Cerrar sesión?», then the freeze row again and a toast.
    await fireEvent.press(screen.getByRole("button", { name: "Retirar solicitud" }));
    await waitFor(() => {
      expect(screen.getByText("¿Retirar tu solicitud?")).toBeOnTheScreen();
    });
    expect(
      screen.getByText(`Vence el ${dayMonth(termEndsOn)}. Podrás pedir otra después.`),
    ).toBeOnTheScreen();
    // The sheet closes from its X; only the top bar says «Volver a Inicio».
    expect(screen.getAllByRole("button", { name: /^Volver/ })).toHaveLength(1);
    const confirm = screen.getAllByRole("button", { name: "Sí, retirar solicitud" });
    // Audit CF-06 (C12c2, decision 10): the confirming action is the Destructivo outline.
    expect(confirm[confirm.length - 1]).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderColor: "#A04640",
    });
    await fireEvent.press(confirm[confirm.length - 1]);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /^Pausar plan/ })).toBeOnTheScreen();
    });
    expect(screen.getByText("Retiramos tu solicitud")).toBeOnTheScreen();
    expect(withdrawn).toEqual(["freeze-1"]);
    expect(screen.queryByText(/^En revisión/)).toBeNull();
  });

  // Follow-up 347, rule 46 (C12e, C12z): both pauses read the same to her.
  it.each([
    ["En pausa", "from the first day", 0, 83],
    ["En pausa", "over «Por vencer»", -2, 3],
    ["Activo", "not before it", 1, 83],
    ["Por vencer", "not before it, near her end", 1, 3],
  ])("labels the plan «%s», %s", async (label, _when, offset, left) => {
    const start = addCivilDays(today, offset);
    const screen = await openMiPlan({
      "/api/v1/clients/current/subscription": () =>
        jsonResponse(
          view({
            subscription: { ...view().subscription, endsOn: addCivilDays(today, left) },
            freeze: {
              id: "freeze-1",
              state: "approved",
              startsOn: start,
              endsOn: addCivilDays(start, 23),
            },
            canRequestFreeze: false,
          }),
        ),
    });

    const card = within(screen.getByTestId("subscription-hero"));
    expect(card.getByText(`Mi plan · ${label}`)).toBeOnTheScreen();
    // Paused, nothing is booked; near her end she still renews.
    const books = screen.queryByRole("button", { name: "Reservar una clase" });
    if (label === "En pausa") expect(books).toBeNull();
    else expect(books).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: /^Pausar plan/ })).toBeNull();
    expect(screen.queryByText(/salud/i)).toBeNull();
  });

  it("says «En pausa del … al …» before an approved Freeze starts", async () => {
    const start = addCivilDays(today, 1);
    const end = addCivilDays(start, 6);
    const screen = await openMiPlan({
      "/api/v1/clients/current/subscription": () =>
        jsonResponse(
          view({
            subscription: { ...view().subscription, endsOn: addCivilDays(termEndsOn, 7) },
            freeze: { id: "freeze-1", state: "approved", startsOn: start, endsOn: end },
            canRequestFreeze: false,
          }),
        ),
    });

    expect(screen.getByText("Aprobada")).toBeOnTheScreen();
    expect(screen.getByText(`En pausa ${freezeRange(start, end).toLowerCase()}`)).toBeOnTheScreen();
    await openFreezeRow(screen);
    expect(screen.getByText("Ahora vence el")).toBeOnTheScreen();
    expect(screen.getByText("Tus reservas de esos días volvieron a tu plan.")).toBeOnTheScreen();
    expect(screen.queryByText(/está en pausa hasta/)).toBeNull();
  });

  it("says «En pausa hasta …» while the Freeze runs", async () => {
    const start = addCivilDays(today, -2);
    const end = addCivilDays(today, 4);
    const screen = await openMiPlan({
      "/api/v1/clients/current/subscription": () =>
        jsonResponse(
          view({
            freeze: { id: "freeze-1", state: "approved", startsOn: start, endsOn: end },
            canRequestFreeze: false,
          }),
        ),
    });

    // Round 2 C12e: the title alone, no tag and no note.
    expect(screen.queryByText(/^En pausa ·/)).toBeNull();
    expect(screen.getByText(`En pausa hasta el ${dayMonth(end)}`)).toBeOnTheScreen();
    await openFreezeRow(screen);
    expect(screen.getByText("Vuelves a reservar")).toBeOnTheScreen();
    expect(screen.getByText(dayMonth(addCivilDays(end, 1)))).toBeOnTheScreen();
    expect(screen.queryByText(/^Tus clases y tus días/)).toBeNull();
  });

  it("shows a refused request and offers another", async () => {
    const start = addCivilDays(today, 8);
    const screen = await openMiPlan({
      "/api/v1/clients/current/subscription": () =>
        jsonResponse(
          view({
            freeze: {
              id: "freeze-1",
              state: "refused",
              startsOn: start,
              endsOn: addCivilDays(start, 4),
            },
          }),
        ),
    });

    expect(screen.getByText("No aprobada")).toBeOnTheScreen();
    expect(screen.queryByText(/no aprobó esta pausa/)).toBeNull();
    expect(screen.getByRole("button", { name: /^Volver a pedir una pausa/ })).toBeOnTheScreen();
  });

  // Follow-up 348 (C12c4, C12d3, 12Tx): the pause moves her next plan too.
  it.each([
    ["requested", 2, "Tu próximo plan empezaría el", "Tu plan vencería el"],
    ["approved", 2, "Tu próximo plan empieza el", "Ahora vence el"],
    ["approved", -1, "Tu próximo plan empieza el", "Ahora vence el"],
  ])("says where a %s pause takes her next plan (day %i)", async (state, from, words, end) => {
    const first = addCivilDays(today, from);
    const dates = { startsOn: first, endsOn: addCivilDays(first, 6) };
    const nextPlanStartsOn = addCivilDays(termEndsOn, 1);
    const nextPlanStartsOnAfter = addCivilDays(termEndsOn, 8);
    const screen = await openMiPlan({
      "/api/v1/clients/current/subscription": () =>
        jsonResponse(
          view({
            canRequestFreeze: false,
            freeze: { id: "freeze-1", state, ...dates, nextPlanStartsOn, nextPlanStartsOnAfter },
          }),
        ),
    });
    await openFreezeRow(screen);

    const card = within(screen.getByTestId("freeze-card"));
    const texts = card
      .getAllByText(/./)
      .map((node) => String(node.props.children).replaceAll("\u00a0", " "));
    const at = texts.indexOf(end);
    // Under the plan's new end and before the note.
    expect(texts.slice(at + 2, at + 4)).toEqual([
      `${words} ${dayMonth(nextPlanStartsOnAfter)}`,
      `Antes, el ${dayMonth(nextPlanStartsOn)}`,
    ]);
  });

  // UI audit, CLI-016: the day was said twice, in the next plan's row and in the pause's.
  it("says the moved day once, in the next plan's own row, when it has one", async () => {
    const before = addCivilDays(termEndsOn, 1);
    const after = addCivilDays(termEndsOn, 8);
    const screen = await openMiPlan({
      "/api/v1/clients/current/subscription": () =>
        jsonResponse(
          view({
            canRequestFreeze: false,
            freeze: {
              id: "freeze-1",
              state: "approved",
              startsOn: addCivilDays(today, 2),
              endsOn: addCivilDays(today, 8),
              nextPlanStartsOn: before,
              nextPlanStartsOnAfter: after,
            },
            nextSubscription: {
              planName: "Mensual 12 clases",
              classAllowance: 12,
              remainingClassAllowance: 12,
              startsOn: after,
              endsOn: addCivilDays(after, 29),
            },
          }),
        ),
    });
    await openFreezeRow(screen);

    expect(screen.getAllByText(/^Tu próximo plan empieza el/)).toHaveLength(1);
    expect(
      screen.getByText(`Mensual 12 clases · ya está pagado. Antes, el ${dayMonth(before)}.`),
    ).toBeOnTheScreen();
  });

  it.each(["approved", "refused"])(
    "says nothing of a next plan a %s pause did not move",
    async (state) => {
      const screen = await openMiPlan({
        "/api/v1/clients/current/subscription": () =>
          jsonResponse(
            view({
              canRequestFreeze: false,
              queuedPlanStartsOn: addCivilDays(termEndsOn, 1),
              freezeMovesNextPlan: true,
              freeze: {
                id: "freeze-1",
                state,
                startsOn: addCivilDays(today, 2),
                endsOn: addCivilDays(today, 8),
              },
            }),
          ),
      });
      await openFreezeRow(screen);

      expect(screen.getByText("7 días")).toBeOnTheScreen();
      expect(screen.queryByText(/^Tu próximo plan/)).toBeNull();
    },
  );

  it("offers the pause when the next plan starts the day after (C12h3)", async () => {
    const screen = await openMiPlan({
      "/api/v1/clients/current/subscription": () =>
        jsonResponse(view({ queuedPlanStartsOn: addCivilDays(termEndsOn, 1) })),
    });

    expect(screen.getByRole("button", { name: /^Pausar plan/ })).toBeOnTheScreen();
  });

  it("keeps the discount under Renovar, in the list", async () => {
    const screen = await openMiPlan({
      "/api/v1/clients/current/subscription": () =>
        jsonResponse(view({ founderRenewalDeadline: addCivilDays(termEndsOn, 8) })),
    });

    expect(
      screen.getByText(
        `Renueva antes del ${dayMonth(addCivilDays(termEndsOn, 8))} y mantienes tu 15 % de descuento.`,
      ),
    ).toBeOnTheScreen();
  });

  it("names a one-day approved Freeze by its day", async () => {
    const day = addCivilDays(today, 3);
    const screen = await openMiPlan({
      "/api/v1/clients/current/subscription": () =>
        jsonResponse(
          view({
            freeze: { id: "freeze-1", state: "approved", startsOn: day, endsOn: day },
            canRequestFreeze: false,
          }),
        ),
    });

    expect(screen.getByText(`En pausa el ${dayMonth(day)}`)).toBeOnTheScreen();
  });

  it("re-reads the plan when the request was decided before the withdrawal", async () => {
    const start = addCivilDays(today, 8);
    const end = addCivilDays(start, 6);
    let current: Record<string, unknown> = view({
      freeze: { id: "freeze-1", state: "requested", startsOn: start, endsOn: end },
      canRequestFreeze: false,
    });
    const screen = await openMiPlan({
      "/api/v1/clients/current/subscription": () => jsonResponse(current),
      "POST /api/v1/freezes/freeze-1/withdrawal": () => {
        current = view({
          freeze: { id: "freeze-1", state: "approved", startsOn: start, endsOn: end },
          canRequestFreeze: false,
        });
        return jsonResponse({ code: "freeze_already_decided", status: 409 }, 409);
      },
    });

    await openFreezeRow(screen);
    await fireEvent.press(screen.getByRole("button", { name: "Retirar solicitud" }));
    const confirm = await screen.findAllByRole("button", { name: "Sí, retirar solicitud" });
    await fireEvent.press(confirm[confirm.length - 1]);

    await waitFor(() => {
      expect(screen.getByText("Aprobada")).toBeOnTheScreen();
    });
    expect(screen.getByText("La administración ya decidió tu solicitud.")).toBeOnTheScreen();
  });

  // E14 (redesign-coverage, CP-C-45): withdrawn on another phone, the card
  // disappears on reload, so the screen keeps saying what happened.
  // Audit 1-21: the server sends the withdrawn Freeze, not `null`.
  it.each([
    ["no Freeze", null],
    ["the withdrawn Freeze", "withdrawn"],
  ])("keeps saying the request is no longer in review with %s", async (_name, state) => {
    const start = addCivilDays(today, 8);
    const end = addCivilDays(start, 6);
    let current: Record<string, unknown> = view({
      freeze: { id: "freeze-1", state: "requested", startsOn: start, endsOn: end },
      canRequestFreeze: false,
    });
    const screen = await openMiPlan({
      "/api/v1/clients/current/subscription": () => jsonResponse(current),
      "POST /api/v1/freezes/freeze-1/withdrawal": () => {
        current = view({
          freeze: state === null ? null : { id: "freeze-1", state, startsOn: start, endsOn: end },
          canRequestFreeze: true,
        });
        return jsonResponse({ code: "freeze_not_requested", status: 409 }, 409);
      },
    });

    await openFreezeRow(screen);
    await fireEvent.press(screen.getByRole("button", { name: "Retirar solicitud" }));
    const confirm = await screen.findAllByRole("button", { name: "Sí, retirar solicitud" });
    await fireEvent.press(confirm[confirm.length - 1]);

    await waitFor(() => {
      expect(screen.queryByTestId("freeze-card")).toBeNull();
    });
    expect(screen.getByText("Esta solicitud ya no está en revisión.")).toBeOnTheScreen();
  });
});
