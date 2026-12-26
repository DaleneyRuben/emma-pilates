import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { formatListDate } from "@pilates/api-contracts";
import { addCivilDays, boliviaCivilDate, clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { classRosterRoutes, coordinator } from "../schedule/class-roster-fixtures";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import {
  assistant,
  assistantRoutes,
  lucia,
  openLucia,
  overview,
  sessionDetail,
  subscription,
} from "./assistant-fixtures";

jest.setTimeout(30_000);

const today = boliviaCivilDate(new Date());
// The studio's window is 7 days, today included.
const soon = addCivilDays(today, 3);
const far = addCivilDays(today, 10);

const toStart = (startsOn: string) => {
  const plan = {
    ...subscription,
    remainingClassAllowance: 8,
    startsOn,
    endsOn: addCivilDays(startsOn, 29),
  };
  return {
    ...overview,
    subscription: {
      status: "active",
      startsLater: true,
      subscription: plan,
      nextSubscription: plan,
    },
    nextBooking: null,
  };
};
const luciaPath = "/api/v1/assistant/clients/client-lucia";

// Owner, 2026-12-23 (idea 1, boards E1): a paid Plan that starts later is
// «Por empezar» at the desk, with its days, and never sold again.
describe("a Client whose paid Plan starts later", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("shows her file with both days and books once her first classes are open", async () => {
    const screen = await openLucia({
      ...assistantRoutes(),
      [luciaPath]: () => jsonResponse(toStart(soon)),
    });

    const card = within(await screen.findByTestId("client-plan-card"));
    expect(card.getByText("Por empezar")).toBeOnTheScreen();
    expect(card.getByText("8")).toBeOnTheScreen();
    expect(card.getByText("clases disponibles")).toBeOnTheScreen();
    expect(card.getByText(`Empieza el ${formatListDate(soon)}`)).toBeOnTheScreen();
    expect(card.getByText(`Vence el ${formatListDate(addCivilDays(soon, 29))}`)).toBeOnTheScreen();
    expect(card.queryByText("Activa")).toBeNull();
    expect(card.queryByText(/^Próximo plan ya pagado/)).toBeNull();
    expect(screen.getByRole("button", { name: "Reservar clase" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Registrar pago" })).toBeNull();
    expect(screen.queryByText(/^Puede reservar desde/)).toBeNull();
  });

  it("says from which day she can book while no class of her Plan is open", async () => {
    const screen = await openLucia({
      ...assistantRoutes(),
      [luciaPath]: () => jsonResponse(toStart(far)),
    });

    await screen.findByTestId("client-plan-card");
    expect(
      screen.getByText(`Puede reservar desde el ${formatListDate(addCivilDays(far, -6))}.`),
    ).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Reservar clase" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Registrar pago" })).toBeNull();
  });

  // Audit 2-26: her plan begins in pause, so its first days are not hers to book.
  it("says once the day she is back when her Plan begins in pause", async () => {
    const paused = toStart(soon);
    const endsOn = addCivilDays(soon, 13);
    const freeze = { endsOn, id: "freeze-1", startsOn: soon, state: "approved" };
    const screen = await openLucia({
      ...assistantRoutes(),
      [luciaPath]: () =>
        jsonResponse({ ...paused, subscription: { ...paused.subscription, freeze } }),
    });

    const row = await screen.findByTestId("client-freeze-row");
    const back = `Puede reservar desde el ${formatListDate(addCivilDays(endsOn, 1))}`;
    expect(within(row).getByText(back)).toBeOnTheScreen();
    expect(screen.getAllByText(/^Puede reservar desde/)).toHaveLength(1);
    expect(screen.queryByRole("button", { name: "Reservar clase" })).toBeNull();
  });

  it.each([
    [soon, true],
    [far, false],
  ])("keeps the Coordinator from selling another (%s)", async (startsOn, books) => {
    const fetcher = routeFetcher({
      ...assistantRoutes(),
      "/api/v1/staff-members/current": () => jsonResponse(coordinator),
      [luciaPath]: () => jsonResponse(toStart(startsOn)),
    });
    const screen = await render(<App runtime={createStaffRuntime(fetcher, "coordinator")} />);
    await fireEvent.press(await screen.findByTestId("tab-clients", {}, { timeout: 10_000 }));
    await fireEvent.changeText(await screen.findByTestId("client-search-input"), "luc");
    await fireEvent.press(
      await screen.findByRole(
        "button",
        { name: /^Ver clienta Lucía Fernández/ },
        { timeout: 5000 },
      ),
    );

    await waitFor(() => expect(screen.getByText("Por empezar")).toBeOnTheScreen());
    expect(screen.queryByText("Registrar pago")).toBeNull();
    expect(screen.queryAllByText("Reservar clase")).toHaveLength(books ? 1 : 0);
    expect(screen.queryAllByText(/^Puede reservar desde/)).toHaveLength(books ? 0 : 1);
  });

  it("tags her in the search", async () => {
    const screen = await openLucia({
      ...assistantRoutes(),
      "/api/v1/assistant/clients?query=luc": () =>
        jsonResponse([
          { ...lucia, planStartsOn: soon },
          { ...lucia, id: "client-2", name: "Lucía Mamani", planStartsOn: null },
        ]),
      [luciaPath]: () => jsonResponse(toStart(soon)),
    });
    await fireEvent.press(screen.getByRole("button", { name: /^Volver|Clientas/ }));

    const row = within(await screen.findByTestId("client-result-client-lucia"));
    expect(row.getByText("Por empezar")).toBeOnTheScreen();
    const other = within(screen.getByTestId("client-result-client-2"));
    expect(other.queryByText("Por empezar")).toBeNull();
  });

  it.each([
    ["with places", 6],
    ["full", 0],
  ])("says her day in a class %s before it, with nothing to press", async (_, availableSeats) => {
    const screen = await openLucia({
      ...assistantRoutes(),
      [luciaPath]: () => jsonResponse(toStart(soon)),
      "/api/v1/sessions/session-1": () => jsonResponse({ ...sessionDetail, availableSeats }),
    });
    await fireEvent.press(await screen.findByRole("button", { name: "Reservar clase" }));
    await fireEvent.press(await screen.findByRole("button", { name: /^Reformer Pilates \d/ }));

    const actions = within(await screen.findByTestId("session-detail-actions"));
    await waitFor(() =>
      expect(actions.getByText(`Su plan empieza el ${formatListDate(soon)}.`)).toBeOnTheScreen(),
    );
    expect(actions.queryAllByRole("button")).toHaveLength(0);
  });

  it("books her into a class of her Plan", async () => {
    const screen = await openLucia({
      ...assistantRoutes(),
      [luciaPath]: () => jsonResponse(toStart(soon)),
      "/api/v1/sessions/session-1": () =>
        jsonResponse({
          ...sessionDetail,
          startsAt: `${soon}T15:00:00.000Z`,
          endsAt: `${soon}T15:50:00.000Z`,
        }),
    });
    await fireEvent.press(await screen.findByRole("button", { name: "Reservar clase" }));
    await fireEvent.press(await screen.findByRole("button", { name: /^Reformer Pilates \d/ }));

    expect(await screen.findByRole("button", { name: "Reservar para Lucía" })).toBeOnTheScreen();
  });

  it("cannot be added to a class before her Plan starts", async () => {
    const fetcher = routeFetcher(
      classRosterRoutes(assistant, {
        "/api/v1/assistant/clients?query=luc": () => jsonResponse([lucia]),
        [luciaPath]: () => jsonResponse(toStart(soon)),
      }),
    );
    const screen = await render(<App runtime={createStaffRuntime(fetcher, "assistant")} />);
    await fireEvent.press(await screen.findByTestId("tab-schedule", {}, { timeout: 10_000 }));
    await fireEvent.press(await screen.findByTestId("schedule-session-session-1"));
    await fireEvent.press(await screen.findByRole("button", { name: "Agregar una clienta" }));
    const sheet = within(await screen.findByTestId("add-client-sheet"));
    await fireEvent.changeText(sheet.getByLabelText("Buscar por nombre, teléfono o correo"), "luc");

    await waitFor(() =>
      expect(sheet.getByText(`Su plan empieza el ${formatListDate(soon)}`)).toBeOnTheScreen(),
    );
    expect(sheet.queryByRole("button", { name: /Lucía Fernández/ })).toBeNull();
  });
});
