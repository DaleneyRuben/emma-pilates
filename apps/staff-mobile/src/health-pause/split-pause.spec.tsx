import { fireEvent, render, waitFor, within } from "@testing-library/react-native";
import type { ClientHealthPausesDto, HealthPauseDto } from "@pilates/api-contracts";
import { Dimensions } from "react-native";

import App from "../../App";
import { approvedFreeze } from "../administrator/freeze-fixtures";
import { createStaffRuntime, jsonResponse } from "../test-support";
import { grantPreview } from "./health-pause-fixtures";
import {
  bodiesTo,
  openAndrea,
  pausedOverview,
  pauseFetcher,
  pausesOf,
  pausesPath,
  useBoardDay,
} from "./health-pause-test-support";
import { splitPause, splitReviews, wholePause } from "./split-pause-fixtures";

jest.setTimeout(30_000);

const file = "/api/v1/assistant/clients/client-andrea";
// Either row ends the pause: the screen asks for the one of its last days.
const own = "/api/v1/administrator/health-pauses/pause-2";
const endPreview = {
  ...grantPreview,
  action: "end",
  startsOn: "2026-11-25",
  endsOn: "2026-11-26",
  plan: {
    subscriptionId: "subscription-1",
    planName: "Paquete de 8 clases",
    endsOn: "2026-11-29",
    endsOnAfter: "2026-11-29",
  },
  otherPlans: [
    {
      subscriptionId: "subscription-2",
      planName: "Paquete de 12 clases",
      endsOn: "2027-01-19",
      endsOnAfter: "2026-12-29",
    },
  ],
  returnedClasses: [],
  cancelledBookings: [],
};
const routes = (pauses: ClientHealthPausesDto["pauses"] = splitPause) => ({
  // The server already gives this one whole, under the row that runs.
  [file]: () => jsonResponse(pausedOverview({ startsOn: "2026-11-25", endsOn: "2026-12-20" })),
  [pausesPath]: () => jsonResponse(pausesOf(pauses)),
  [`${own}/preview`]: () => jsonResponse(endPreview),
  [`POST ${own}/end`]: () => jsonResponse({ id: "pause-2" }),
});
const during = (whole: Partial<typeof wholePause>, rows: Partial<HealthPauseDto> = {}) =>
  splitPause.map((pause) => ({ ...pause, ...rows, wholePause: { ...wholePause, ...whole } }));

async function openPausas() {
  const fetcher = pauseFetcher("administrator", {
    ...routes(),
    "/api/v1/administrator/payments/pending": () => jsonResponse([]),
    "/api/v1/administrator/freezes": () => jsonResponse([]),
    "/api/v1/administrator/freezes/decided": () => jsonResponse([...splitReviews, approvedFreeze]),
  });
  const screen = await render(<App runtime={createStaffRuntime(fetcher, "administrator")} />);
  await fireEvent.press(await screen.findByRole("button", { name: /^Pausas/ }));
  await screen.findByRole("button", { name: "Ver la pausa de Andrea Rocha" });
  return screen;
}

// R20: a renewal inside a pause leaves it on two plans, and it is still one pause.
describe("a health pause two plans share", () => {
  useBoardDay();
  afterEach(() => jest.restoreAllMocks());

  it("is one row of her file, until its true end", async () => {
    const { screen } = await openAndrea("coordinator", routes());

    expect(await screen.findByText("Por salud")).toBeOnTheScreen();
    expect(screen.getAllByText(/^En pausa (hasta|del)/)).toHaveLength(1);
    expect(screen.getByText("En pausa hasta el dom 20 dic")).toBeOnTheScreen();
  });

  it("reads whole, with the end of each plan and nothing to change", async () => {
    const { screen } = await openAndrea("coordinator", routes());
    await screen.findByText("Por salud");
    await fireEvent.press(screen.getByTestId("client-freeze-row"));

    const hero = within(await screen.findByTestId("health-pause-hero"));
    expect(hero.getByText("Del mié 25 nov al dom 20 dic · 26 días")).toBeOnTheScreen();
    expect(hero.getByText("Puede reservar desde el lun 21 dic")).toBeOnTheScreen();
    const facts = within(screen.getByTestId("health-pause-facts"));
    expect(
      facts.getByLabelText("El plan vence el dom 29 nov. Paquete de 8 clases. Antes, el vie 4 dic"),
    ).toBeOnTheScreen();
    expect(
      facts.getByLabelText(
        "El plan vence el mar 19 ene. Paquete de 12 clases. Antes, el mar 29 dic",
      ),
    ).toBeOnTheScreen();
    expect(facts.queryByText("Vence")).toBeNull();
    expect(facts.getByText("Ana Méndez · vie 27 nov")).toBeOnTheScreen();
    expect(facts.queryByText("La cambió")).toBeNull();
    expect(screen.getByText("Operación de rodilla. Reposo de cuatro semanas.")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Cambiar pausa" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Quitar pausa" })).toBeNull();
  });

  it("ends it all, saying where each plan is left", async () => {
    const { fetcher, screen } = await openAndrea("coordinator", routes());
    await screen.findByText("Por salud");
    await fireEvent.press(screen.getByTestId("client-freeze-row"));
    await fireEvent.press(await screen.findByRole("button", { name: "Terminar pausa" }));

    const sheet = within(await screen.findByTestId("health-pause-end"));
    expect(sheet.getByText("¿Terminar la pausa hoy?")).toBeOnTheScreen();
    expect(sheet.getByText("Andrea puede reservar desde hoy.")).toBeOnTheScreen();
    expect(sheet.getByText("El plan vence el dom 29 nov")).toBeOnTheScreen();
    expect(sheet.getByText("El plan vence el mar 29 dic")).toBeOnTheScreen();
    expect(sheet.getByText("Con la pausa completa, el mar 19 ene")).toBeOnTheScreen();
    await fireEvent.press(sheet.getByRole("button", { name: "Sí, terminar pausa" }));
    await waitFor(() => expect(screen.getByText("Le avisamos a Andrea.")).toBeOnTheScreen());
    expect(bodiesTo(fetcher, "POST", `${own}/end`)).toEqual([{ version: 1 }]);
  });

  it("is removed, not ended, until its own first day is over", async () => {
    const { screen } = await openAndrea(
      "administrator",
      routes(during({ startsOn: "2026-11-27" })),
    );
    await screen.findByText("Por salud");
    await fireEvent.press(screen.getByTestId("client-freeze-row"));

    expect(await screen.findByRole("button", { name: "Quitar pausa" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Terminar pausa" })).toBeNull();
  });

  it("keeps the first half open while the second one runs", async () => {
    const [second, first] = splitPause;
    const { screen } = await openAndrea(
      "administrator",
      routes([
        { ...second!, state: "active" },
        { ...first!, state: "ended" },
      ]),
    );
    await screen.findByText("Por salud");
    expect(screen.getAllByText(/^En pausa/)).toHaveLength(2);
    await fireEvent.press(screen.getByTestId("client-freeze-row"));

    expect(await screen.findByRole("button", { name: "Terminar pausa" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Borrar nota" })).toBeNull();
    expect(screen.queryByText("Terminó")).toBeNull();
  });

  it("reads as any other once only one half is left", async () => {
    const [second, first] = splitPause;
    const left = {
      ...wholePause,
      endsOn: "2026-11-29",
      canBookFrom: "2026-11-30",
      // Voiding the renewal moved the plan again: its end is the half's.
      halves: [{ ...wholePause.halves[0]!, planEndsOn: "2026-12-09" }],
    };
    const { screen } = await openAndrea(
      "coordinator",
      routes([
        { ...second!, state: "removed", note: null, wholePause: left },
        { ...first!, wholePause: left },
      ]),
    );
    await screen.findByText("Por salud");
    await fireEvent.press(screen.getByTestId("client-freeze-row"));

    const facts = within(await screen.findByTestId("health-pause-facts"));
    expect(facts.getByText("mié 9 dic (antes vie 4 dic)")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Cambiar pausa" })).toBeOnTheScreen();
  });

  it("is one row of Pausas, by who gave it, and opens whole", async () => {
    const screen = await openPausas();

    expect(screen.getAllByRole("button", { name: "Ver la pausa de Andrea Rocha" })).toHaveLength(1);
    expect(screen.getByText("mié 25 nov al dom 20 dic · 26 días")).toBeOnTheScreen();
    expect(screen.getByText("Por salud · la dio Ana Méndez")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Ver la pausa de Andrea Rocha" }));
    expect(await screen.findByText("Del mié 25 nov al dom 20 dic · 26 días")).toBeOnTheScreen();
  });

  it("stands whole beside the list on a tablet", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const screen = await openPausas();
    if (screen.queryByTestId("health-pause-hero") === null) {
      await fireEvent.press(screen.getByRole("button", { name: "Ver la pausa de Andrea Rocha" }));
    }

    expect(await screen.findByText("Del mié 25 nov al dom 20 dic · 26 días")).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "Pausas" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Cambiar pausa" })).toBeNull();
  });
});
