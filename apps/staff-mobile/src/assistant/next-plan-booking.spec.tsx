import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { formatListDate } from "@pilates/api-contracts";
import {
  addCivilDays,
  boliviaCivilDate,
  civilDateRange,
  clearMobileQueryCache,
} from "@pilates/mobile-core";

import App from "../../App";
import { classRosterRoutes } from "../schedule/class-roster-fixtures";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import {
  assistant,
  assistantRoutes,
  openLucia,
  overview,
  session,
  sessionDetail,
  subscription,
} from "./assistant-fixtures";

jest.setTimeout(30_000);

const today = boliviaCivilDate(new Date());
const ends = addCivilDays(today, 2);
const nextStarts = addCivilDays(today, 3);

const file = (left: number, startsOn = nextStarts) => ({
  ...overview,
  nextBooking: null,
  subscription: {
    status: "expiring_soon",
    subscription: {
      ...subscription,
      remainingClassAllowance: left,
      extraClasses: 0,
      startsOn: addCivilDays(ends, -29),
      endsOn: ends,
    },
    nextSubscription: {
      ...subscription,
      id: "subscription-2",
      remainingClassAllowance: 8,
      extraClasses: 0,
      startsOn,
      endsOn: addCivilDays(startsOn, 29),
    },
    founderRenewalDeadline: null,
    freeze: null,
    canRequestFreeze: false,
  },
});

const routesFor = (view: unknown, classDay: string) => {
  const at = { startsAt: `${classDay}T21:00:00.000Z`, endsAt: `${classDay}T21:50:00.000Z` };
  const { from, until } = civilDateRange(classDay);
  return {
    "/api/v1/assistant/clients/client-lucia": () => jsonResponse(view),
    [`/api/v1/sessions?branchId=branch-centro&from=${encodeURIComponent(from)}&until=${encodeURIComponent(until)}&limit=100&includeCancelled=true`]:
      () => jsonResponse([{ ...session, ...at }]),
    "/api/v1/sessions/session-1": () => jsonResponse({ ...sessionDetail, ...at }),
  };
};

/** Horario, the class of that day, «Agregar una clienta», her row. */
async function rowInHorario(left: number, classDay: string, view: unknown = file(left)) {
  const fetcher = routeFetcher(classRosterRoutes(assistant, routesFor(view, classDay)));
  const screen = await render(<App runtime={createStaffRuntime(fetcher, "assistant")} />);
  await fireEvent.press(await screen.findByTestId("tab-schedule", {}, { timeout: 10_000 }));
  await fireEvent.press(await screen.findByTestId(`schedule-day-${classDay}`));
  await fireEvent.press(await screen.findByTestId("schedule-session-session-1"));
  await waitFor(() => expect(screen.getByText("Mariana Peña")).toBeOnTheScreen());
  await fireEvent.press(screen.getByRole("button", { name: "Agregar una clienta" }));
  const sheet = within(await screen.findByTestId("add-client-sheet"));
  await fireEvent.changeText(sheet.getByLabelText("Buscar por nombre, teléfono o correo"), "luc");
  await waitFor(() => expect(sheet.getByText(/clases? disponibles?$|^Su plan/)).toBeOnTheScreen());
  return sheet;
}

/** Her file, «Reservar clase», the class of that day. */
async function classFromHerFile(left: number, classDay: string) {
  const screen = await openLucia({ ...assistantRoutes(), ...routesFor(file(left), classDay) });
  await fireEvent.press(await screen.findByRole("button", { name: "Reservar clase" }));
  await fireEvent.press(await screen.findByTestId(`assistant-day-${classDay}`));
  await fireEvent.press(await screen.findByTestId("session-card-session-1"));
  await screen.findByText(/^Sucursal /);
  return screen;
}

// Booking ADR-0013: a paid next Plan books the days it covers, as the client's
// own app does, also when nothing is left in the one of today.
describe("Booking on the next Plan she already paid", () => {
  const covered = addCivilDays(nextStarts, 1);
  const before = addCivilDays(today, 1);

  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("adds her to a class the next Plan covers, with its classes", async () => {
    const sheet = await rowInHorario(0, covered);
    expect(
      sheet.getByRole("button", { name: "Lucía Fernández, 8 clases disponibles" }),
    ).toBeOnTheScreen();
  });

  it("does not add her to a class before the next Plan starts", async () => {
    const sheet = await rowInHorario(0, before);
    expect(sheet.getByText("0 clases disponibles")).toBeOnTheScreen();
    expect(sheet.queryByRole("button", { name: /^Lucía Fernández/ })).toBeNull();
  });

  it("books the class from her file", async () => {
    const screen = await classFromHerFile(0, covered);
    expect(await screen.findByRole("button", { name: "Reservar para Lucía" })).toBeOnTheScreen();
    expect(screen.getByText(/8 clases disponibles/)).toBeOnTheScreen();
  });

  it("says there is nothing left before it starts, without selling a third Plan", async () => {
    const screen = await classFromHerFile(0, before);
    expect(await screen.findByText("Lucía no tiene clases disponibles.")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Registrar pago" })).toBeNull();
  });

  // Audit V02-05: five classes left, and her Plan ends before the class.
  describe("a class after her Plan's last day", () => {
    const only = (view = file(5)) => ({
      ...view,
      subscription: { ...view.subscription, nextSubscription: null },
    });
    const line = `Su plan termina el ${formatListDate(ends)}`;
    const openFrom = async (view: unknown) => {
      const screen = await openLucia({ ...assistantRoutes(), ...routesFor(view, covered) });
      await fireEvent.press(await screen.findByRole("button", { name: "Reservar clase" }));
      await fireEvent.press(await screen.findByTestId(`assistant-day-${covered}`));
      await fireEvent.press(await screen.findByTestId("session-card-session-1"));
      await screen.findByText(/^Sucursal /);
      return screen;
    };

    it("says when it ends and offers to take the next payment", async () => {
      const screen = await openFrom(only());

      expect(await screen.findByText(`${line}.`)).toBeOnTheScreen();
      expect(screen.getByText(/5 clases disponibles/)).toBeOnTheScreen();
      expect(screen.queryByRole("button", { name: "Reservar para Lucía" })).toBeNull();
      expect(screen.getByRole("button", { name: "Registrar pago" })).toBeOnTheScreen();
    });

    it("says it in the class's own list, where her row does not open", async () => {
      const sheet = await rowInHorario(5, covered, only());

      expect(sheet.getByText(line)).toBeOnTheScreen();
      expect(sheet.queryByRole("button", { name: /^Lucía Fernández/ })).toBeNull();
    });

    it("names the next Plan's start when the class falls before it", async () => {
      const starts = addCivilDays(covered, 2);
      const screen = await openFrom(file(5, starts));

      expect(
        await screen.findByText(`Su plan empieza el ${formatListDate(starts)}.`),
      ).toBeOnTheScreen();
      expect(screen.queryByRole("button", { name: "Registrar pago" })).toBeNull();
    });
  });

  it("offers no booking while the next Plan is past the booking window", async () => {
    const view = file(0, addCivilDays(today, 60));
    const screen = await openLucia({ ...assistantRoutes(), ...routesFor(view, before) });
    expect(await screen.findByText(/Próximo plan ya pagado/)).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Reservar clase" })).toBeNull();
  });
});
