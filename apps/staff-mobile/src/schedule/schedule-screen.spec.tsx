import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { Dimensions } from "react-native";

import App from "../../App";
import {
  assistant,
  assistantRoutes,
  from,
  session,
  sessionDetail,
  until,
} from "../assistant/assistant-fixtures";
import { roster, rosterPath } from "./class-roster-fixtures";
import { measureCard } from "../card-drawing-test-support";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(20_000);

const coordinator = { ...assistant, id: "staff-9", name: "Carolina Rivas", role: "coordinator" };
const daySessions = `/api/v1/sessions?branchId=branch-centro&from=${encodeURIComponent(from)}&until=${encodeURIComponent(until)}&limit=100&includeCancelled=true`;

function routes(profile: unknown) {
  return {
    ...assistantRoutes(),
    "/api/v1/staff-members/current": () => jsonResponse(profile),
    "/api/v1/administrator/contact-alerts": () => jsonResponse({ items: [], totalItems: 0 }),
    [daySessions]: () => jsonResponse([session]),
    "/api/v1/sessions/session-1": () => jsonResponse(sessionDetail),
    [rosterPath]: () => jsonResponse(roster),
  };
}

async function openSchedule(role: "assistant" | "coordinator", profile: unknown) {
  const screen = await render(
    <App runtime={createStaffRuntime(routeFetcher(routes(profile)), role)} />,
  );
  await waitFor(() => expect(screen.getByTestId("tab-schedule")).toBeOnTheScreen());
  await fireEvent.press(screen.getByTestId("tab-schedule"));
  await waitFor(() => expect(screen.getByTestId("schedule-session-session-1")).toBeOnTheScreen());
  return screen;
}

describe("Horario (v2 HOR boards)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("shows the Assistant a read-only day with seats and the way to book", async () => {
    const screen = await openSchedule("assistant", assistant);

    expect(screen.getByText("Asistente · Centro")).toBeOnTheScreen();
    // FIX-089 (ClaseE): today's next class leads as the Palo de rosa hero,
    // with «N/M reservas» (redesign round 2, owner Q13).
    expect(screen.getByText("1 clase hoy")).toBeOnTheScreen();
    const hero = within(screen.getByTestId("next-class-hero"));
    expect(hero.getByText(/^Próxima/)).toBeOnTheScreen();
    expect(hero.getByText(/ · Reformer Pilates$/)).toHaveStyle({ color: "#6A4643" });
    expect(hero.getByText("6/12 reservas")).toBeOnTheScreen();
    expect(hero.getByTestId("schedule-session-session-1")).toBeOnTheScreen();
    // Audit E31 (E-H01, rule 13): «Próxima» draws the class on its right.
    const restore = await measureCard(hero.getByText(/ · Reformer Pilates$/));
    expect(
      hero.getByTestId("schedule-session-session-1-figure", { includeHiddenElements: true }),
    ).toBeOnTheScreen();
    await restore();
    expect(screen.queryByText("6 lugares libres")).toBeNull();
    // E-H01: no «Clases · Evaluaciones» for the Assistant.
    expect(screen.queryByRole("tab", { name: "Evaluaciones" })).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Reservar para una clienta" }));
    await waitFor(() => expect(screen.getByLabelText("Buscar clienta")).toBeOnTheScreen());
  });

  // FIX-081 (finding 118, owner 2026-11-18): the eyebrow names the person's
  // Role in his gender, not the area («Coordinación»).
  it("names a male Coordinator «Coordinador» in the eyebrow", async () => {
    const mario = { ...coordinator, name: "Mario Rivas", gender: "male" };
    const screen = await openSchedule("coordinator", mario);

    await waitFor(() => expect(screen.getByText("Coordinador · Centro")).toBeOnTheScreen());
  });

  it("gives the Coordinator «Cancelar una clase» with no read-only note", async () => {
    const screen = await openSchedule("coordinator", coordinator);

    // Decision 3.6 (E-H03): the «Solo lectura» card is gone.
    expect(screen.queryByText(/Solo lectura/)).toBeNull();
    expect(screen.getByText("6/12 reservas")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Reservar para una clienta" })).toBeNull();
    expect(screen.queryByTestId("icon-row-disc")).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Cancelar una clase" }));
    await waitFor(() =>
      expect(screen.getAllByText("Cancelar una clase").length).toBeGreaterThan(0),
    );
    expect(screen.getByRole("button", { name: /^Volver/ })).toBeOnTheScreen();
  });

  it("offers another day when today has no classes", async () => {
    const screen = await render(
      <App
        runtime={createStaffRuntime(
          routeFetcher({ ...routes(assistant), [daySessions]: () => jsonResponse([]) }),
          "assistant",
        )}
      />,
    );
    await waitFor(() => expect(screen.getByTestId("tab-schedule")).toBeOnTheScreen());
    await fireEvent.press(screen.getByTestId("tab-schedule"));

    await waitFor(() => expect(screen.getByText("Este día no hay clases")).toBeOnTheScreen());
    // E-H05: the empty day is its sentence and drawing, no loose note.
    expect(screen.queryByText("Elige otro día de la semana.")).toBeNull();
    // Board E-H05: the side drawing in its 148 pt disc.
    expect(screen.getByTestId("state-screen-illustration")).toHaveStyle({
      height: 168,
      width: 240,
    });
  });

  // Audit SF-02 (E-H05a): under the selector and rows the drawing's disc is 104 pt.
  it("draws the Coordinator's empty day's drawing at its smaller size", async () => {
    const screen = await render(
      <App
        runtime={createStaffRuntime(
          routeFetcher({ ...routes(coordinator), [daySessions]: () => jsonResponse([]) }),
          "coordinator",
        )}
      />,
    );
    await waitFor(() => expect(screen.getByTestId("tab-schedule")).toBeOnTheScreen());
    await fireEvent.press(screen.getByTestId("tab-schedule"));

    await waitFor(() => expect(screen.getByText("Este día no hay clases")).toBeOnTheScreen());
    expect(screen.queryByText(/Solo lectura/)).toBeNull();
    expect(screen.getByTestId("state-screen-illustration")).toHaveStyle({
      width: (240 * 104) / 148,
    });
  });

  // The owner's pick C: each line names the Trainer without a face.
  it("names the Trainer on each class line without her photo or initials", async () => {
    const screen = await render(
      <App
        runtime={createStaffRuntime(
          routeFetcher({
            ...routes(coordinator),
            [daySessions]: () =>
              // Today's next class is the hero; the other rows follow it.
              jsonResponse([
                { ...session, trainerName: "Andrea Suárez", trainerPhoto: null },
                { ...session, id: "session-2", trainerPhoto: { imageAssetId: "asset-emma" } },
                {
                  ...session,
                  id: "session-3",
                  trainerName: "Andrea Suárez",
                  trainerPhoto: null,
                },
              ]),
            "/api/v1/staff-photos/asset-emma?variant=thumbnail": () =>
              new Response(new Uint8Array([255, 216, 255, 224]), {
                headers: { "Content-Type": "image/jpeg" },
                status: 200,
              }),
          }),
          "coordinator",
        )}
      />,
    );
    await waitFor(() => expect(screen.getByTestId("tab-schedule")).toBeOnTheScreen());
    await fireEvent.press(screen.getByTestId("tab-schedule"));

    const emma = await screen.findByTestId("schedule-session-session-2");
    expect(within(emma).getByText("Emma Vargas")).toBeOnTheScreen();
    expect(within(emma).queryByLabelText("Foto de Emma Vargas")).toBeNull();
    const andrea = screen.getByTestId("schedule-session-session-3");
    expect(within(andrea).getByText("Andrea Suárez")).toBeOnTheScreen();
    expect(within(andrea).queryByText("AS")).toBeNull();
  });

  // FIX-052 (walkthrough n.º 48): a cancelled class keeps its place, muted,
  // with its cause, as on the web and the Trainer's agenda (FIX-042).
  it.each([
    ["assistant", assistant],
    ["coordinator", coordinator],
  ] as const)("shows the %s a cancelled class in place, not bookable", async (role, profile) => {
    const prenatal = {
      ...session,
      id: "session-2",
      classTypeName: "Pilates Prenatal",
      bookedCount: 0,
      availableSeats: 12,
      cancellation: { cause: "studio", cancelledAt: from, bookedCount: 2 },
    };
    const screen = await render(
      <App
        runtime={createStaffRuntime(
          routeFetcher({
            ...routes(profile),
            [daySessions]: () => jsonResponse([{ ...session, cancellation: null }, prenatal]),
          }),
          role,
        )}
      />,
    );
    await waitFor(() => expect(screen.getByTestId("tab-schedule")).toBeOnTheScreen());
    await fireEvent.press(screen.getByTestId("tab-schedule"));

    // FIX-083 (Horario pick A): cancelled classes wait folded at the end.
    const fold = await screen.findByRole("button", { name: /1 cancelada por el estudio/ });
    expect(screen.getByText("1 clase hoy")).toBeOnTheScreen();
    expect(screen.queryByTestId("schedule-cancelled-session-2")).toBeNull();
    await fireEvent.press(fold);
    const row = await screen.findByTestId("schedule-cancelled-session-2");
    expect(within(row).getByText("Pilates Prenatal")).toBeOnTheScreen();
    expect(within(row).getByText("Cancelada por el estudio")).toBeOnTheScreen();
    expect(screen.queryByText("12/12 reservas")).toBeNull();
    expect(screen.queryByTestId("schedule-session-session-2")).toBeNull();
  });

  it("folds several cancellations of one cause into one line and reads a full class as full", async () => {
    const cancelled = (id: string) => ({
      ...session,
      id,
      cancellation: { cause: "minimum_not_met", cancelledAt: from, bookedCount: 1 },
    });
    const full = { ...session, bookedCount: 12, availableSeats: 0, cancellation: null };
    const screen = await render(
      <App
        runtime={createStaffRuntime(
          routeFetcher({
            ...routes(coordinator),
            [daySessions]: () => jsonResponse([cancelled("c1"), full, cancelled("c2")]),
          }),
          "coordinator",
        )}
      />,
    );
    await waitFor(() => expect(screen.getByTestId("tab-schedule")).toBeOnTheScreen());
    await fireEvent.press(screen.getByTestId("tab-schedule"));

    // A full class says so; as today's next class it leads as the hero.
    expect(await screen.findByText("Llena")).toBeOnTheScreen();
    expect(within(screen.getByTestId("next-class-hero")).getByText("Llena")).toBeOnTheScreen();
    expect(screen.queryByText("12/12 reservas")).toBeNull();
    expect(screen.getByText("2 canceladas por pocas reservas")).toBeOnTheScreen();
    expect(screen.getByText("Ver")).toBeOnTheScreen();
  });

  it("says when every class of the day was cancelled", async () => {
    const screen = await render(
      <App
        runtime={createStaffRuntime(
          routeFetcher({
            ...routes(coordinator),
            [daySessions]: () =>
              jsonResponse([
                {
                  ...session,
                  cancellation: { cause: "minimum_not_met", cancelledAt: from, bookedCount: 1 },
                },
              ]),
          }),
          "coordinator",
        )}
      />,
    );
    await waitFor(() => expect(screen.getByTestId("tab-schedule")).toBeOnTheScreen());
    await fireEvent.press(screen.getByTestId("tab-schedule"));

    expect(await screen.findByText("Todas las clases de hoy se cancelaron")).toBeOnTheScreen();
    expect(screen.getByText("1 cancelada por pocas reservas")).toBeOnTheScreen();
  });

  it("reads the waitlist to a screen reader", async () => {
    const screen = await render(
      <App
        runtime={createStaffRuntime(
          routeFetcher({
            ...routes(coordinator),
            [daySessions]: () => jsonResponse([{ ...session, waitlistCount: 2 }]),
          }),
          "coordinator",
        )}
      />,
    );
    await waitFor(() => expect(screen.getByTestId("tab-schedule")).toBeOnTheScreen());
    await fireEvent.press(screen.getByTestId("tab-schedule"));

    expect(await screen.findByTestId("schedule-session-session-1")).toHaveProp(
      "accessibilityLabel",
      expect.stringMatching(/, 2 en espera, Próxima/),
    );
  });

  // Board E-H03 (`semanaCon`, audit E23): with Branches to pick, the Branch
  // and the days share one closed card (344u); with one, the days stand on the ground.
  it("sets the Branch and the days in one closed card when there are several", async () => {
    const several = {
      ...coordinator,
      branches: [
        { id: "branch-centro", name: "Centro" },
        { id: "branch-urubo", name: "Urubó" },
      ],
    };
    const screen = await openSchedule("coordinator", several);

    expect(screen.getByTestId("schedule-week")).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderRadius: 20,
      paddingHorizontal: 12,
    });
    expect(screen.getByTestId("schedule-actions")).toHaveStyle({ borderBottomWidth: 0 });
    await cleanup();
    clearMobileQueryCache();
    const single = await openSchedule("coordinator", coordinator);
    expect(single.getByTestId("schedule-week")).not.toHaveStyle({ backgroundColor: "#FFFDFA" });
  });

  // E-H12T (decision 7): on a tablet the chosen class stands beside the day as
  // its list of who comes, not the trainer, branch and time rows.
  it("shows the first class's roster beside the day on a tablet", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const screen = await openSchedule("assistant", assistant);

    const detail = within(screen.getByTestId("list-detail-detail"));
    await waitFor(() => expect(detail.getByText("Mariana Peña")).toBeOnTheScreen());
    const hero = within(detail.getByTestId("class-roster-hero"));
    expect(hero.getByText(/^Hoy · \d{2}:\d{2}$/)).toBeOnTheScreen();
    expect(hero.getByText("Reformer Pilates")).toBeOnTheScreen();
    expect(detail.queryByText("Sucursal Centro")).toBeNull();
    // The class fills the panel however wide it is, not a 560 column inside it.
    expect(detail.queryByTestId("review-column")).toBeNull();
    expect(detail.getByRole("button", { name: "Mariana Peña: Llegó" })).toBeOnTheScreen();
    expect(screen.queryByTestId("next-class-hero")).toBeNull();
    expect(screen.getByTestId("schedule-session-session-1")).toHaveStyle({
      backgroundColor: "#93615D",
    });
    jest.restoreAllMocks();
  });

  // E-H02/H03/H14: «Clases · Evaluaciones» for the Administrator and the Coordinator.
  it("switches the Coordinator to the day's evaluations", async () => {
    const screen = await openSchedule("coordinator", coordinator);

    expect(screen.getByRole("tab", { name: "Clases" })).toBeSelected();
    await fireEvent.press(screen.getByRole("tab", { name: "Evaluaciones" }));

    expect(await screen.findByTestId("evaluations-day-list")).toBeOnTheScreen();
    expect(screen.getByRole("tab", { name: "Evaluaciones" })).toBeSelected();
    expect(screen.queryByTestId("schedule-session-session-1")).toBeNull();
    expect(screen.queryByRole("button", { name: "Cancelar una clase" })).toBeNull();
  });

  it("opens a class row on a phone", async () => {
    const screen = await openSchedule("coordinator", coordinator);

    await fireEvent.press(screen.getByTestId("schedule-session-session-1"));

    expect(await screen.findByTestId("class-roster")).toBeOnTheScreen();
  });
});
