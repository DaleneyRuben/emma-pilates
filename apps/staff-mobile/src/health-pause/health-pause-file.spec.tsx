import { fireEvent, waitFor, within } from "@testing-library/react-native";

import { jsonResponse } from "../test-support";
import { activePause, noPauses } from "./health-pause-fixtures";
import {
  andreaOverview,
  openAndrea,
  pausedOverview,
  pausesOf,
  pausesPath,
  useBoardDay,
} from "./health-pause-test-support";

jest.setTimeout(30_000);

const file = "/api/v1/assistant/clients/client-andrea";
const running = {
  [file]: () => jsonResponse(pausedOverview()),
  [pausesPath]: () => jsonResponse(pausesOf([activePause])),
};
const normal = {
  [file]: () => jsonResponse(pausedOverview({ id: "freeze-9" })),
  [pausesPath]: () => jsonResponse(noPauses),
};

// Follow-up 347: E-C17, E-C20, E-C20a to E-C20d.
describe("a Client's file and her pause", () => {
  useBoardDay();

  it.each(["administrator", "coordinator"] as const)(
    "offers «Pausa por salud» to the %s, last of her records (E-C17, E-C17a)",
    async (role) => {
      const { screen } = await openAndrea(role);
      const rows = within(screen.getByTestId("client-overview-rows"));
      const names = (await rows.findAllByRole("button")).map(
        (row) => row.props.accessibilityLabel as string,
      );
      expect(names.slice(-2)).toEqual(["Historial de clases", "Pausa por salud"]);
      expect(within(screen.getByTestId("client-plan-card")).getByText("Activa")).toBeOnTheScreen();
    },
  );

  it("offers it neither to reception nor without a plan", async () => {
    const assistant = await openAndrea("assistant");
    expect(assistant.screen.queryByRole("button", { name: "Pausa por salud" })).toBeNull();
    expect((assistant.fetcher.mock.calls as [string][]).some(([url]) => url === pausesPath)).toBe(
      false,
    );
  });

  it("offers it not without a plan", async () => {
    const { screen } = await openAndrea("coordinator", {
      [file]: () =>
        jsonResponse({ ...andreaOverview, subscription: { status: "none", subscription: null } }),
    });
    expect(screen.queryByRole("button", { name: "Pausa por salud" })).toBeNull();
  });

  it("says she is paused, until when, and opens the pause (E-C20, E-C20a)", async () => {
    const { screen } = await openAndrea("coordinator", running);

    expect(within(screen.getByTestId("client-plan-card")).getByText("En pausa")).toBeOnTheScreen();
    const row = within(screen.getByTestId("client-freeze-row"));
    expect(row.getByText("En pausa hasta el dom 20 dic")).toBeOnTheScreen();
    expect(await row.findByText("Por salud")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Pausa por salud" })).toBeNull();
    await fireEvent.press(screen.getByTestId("client-freeze-row"));
    await waitFor(() =>
      expect(screen.getByRole("header", { name: "Pausa por salud" })).toBeOnTheScreen(),
    );
  });

  // Rule 14: «salud» and the note are for administration and coordination only.
  it("tells reception only until when, whichever pause it is (E-C20b)", async () => {
    const { screen } = await openAndrea("assistant", running);

    const row = within(screen.getByTestId("client-freeze-row"));
    expect(row.getByText("En pausa hasta el dom 20 dic")).toBeOnTheScreen();
    expect(row.getByText("Puede reservar desde el lun 21 dic")).toBeOnTheScreen();
    expect(screen.queryByText(/salud/i)).toBeNull();
    expect(screen.queryByRole("button", { name: /En pausa hasta/ })).toBeNull();
  });

  it("keeps the plan active until the pause starts (E-C20d)", async () => {
    const dates = { endsOn: "2026-12-20", startsOn: "2026-12-07" };
    const { screen } = await openAndrea("administrator", {
      [file]: () => jsonResponse(pausedOverview(dates)),
      [pausesPath]: () =>
        jsonResponse(pausesOf([{ ...activePause, ...dates, state: "scheduled" }])),
    });

    expect(within(screen.getByTestId("client-plan-card")).getByText("Activa")).toBeOnTheScreen();
    expect(screen.getByText("En pausa del lun 7 al dom 20 dic")).toBeOnTheScreen();
    expect(await screen.findByText("Por salud")).toBeOnTheScreen();
  });

  it("still offers a health pause while her 15-day pause runs", async () => {
    const { screen } = await openAndrea("coordinator", normal);

    expect(await screen.findByText("Aprobada")).toBeOnTheScreen();
    expect(within(screen.getByTestId("client-plan-card")).getByText("En pausa")).toBeOnTheScreen();
    expect(screen.queryByText("Por salud")).toBeNull();
    expect(await screen.findByRole("button", { name: "Pausa por salud" })).toBeOnTheScreen();
  });

  it("opens the health pause that waits behind her 15-day pause", async () => {
    const { screen } = await openAndrea("coordinator", {
      ...normal,
      [file]: () => jsonResponse(pausedOverview({ endsOn: "2026-11-29", id: "freeze-9" })),
      [pausesPath]: () =>
        jsonResponse(pausesOf([{ ...activePause, startsOn: "2026-12-07", state: "scheduled" }])),
    });

    expect(screen.getByText("En pausa hasta el dom 29 nov")).toBeOnTheScreen();
    expect(
      await screen.findByRole("button", { name: /En pausa del lun 7 al dom 20 dic/ }),
    ).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Pausa por salud" })).toBeNull();
  });
});

describe("Buscar clienta and a paused Client", () => {
  useBoardDay();

  it("tags who is paused today (E-C20c)", async () => {
    const { screen } = await openAndrea("assistant", {
      "/api/v1/assistant/clients?query=and": () =>
        jsonResponse([
          { ...andreaOverview.client, pausedUntil: "2026-12-20" },
          { ...andreaOverview.client, id: "client-2", name: "Andrea Suárez", pausedUntil: null },
        ]),
    });
    await fireEvent.press(screen.getByRole("button", { name: "Volver a Clientas" }));

    const paused = await screen.findByTestId("client-result-client-andrea");
    expect(within(paused).getByText("En pausa")).toBeOnTheScreen();
    // The tag stands at the middle of the row, not beside her name.
    expect(within(paused).getByTestId("exception-pill")).toHaveStyle({ alignSelf: "center" });
    expect(within(screen.getByTestId("client-result-client-2")).queryByText("En pausa")).toBeNull();
  });
});
