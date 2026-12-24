import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { boliviaCivilDate, civilDateRange, clearMobileQueryCache } from "@pilates/mobile-core";
import { Dimensions } from "react-native";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher, studioRules } from "../test-support";
import {
  branch,
  classType,
  detail,
  listed,
  profile,
  subscription,
} from "./session-detail-test-support";

jest.setTimeout(20_000);

type Element = ReturnType<Awaited<ReturnType<typeof render>>["getByTestId"]>;

const hidden = { includeHiddenElements: true };
const { from, until } = civilDateRange(boliviaCivilDate(new Date()));
const listUrl = `/api/v1/sessions?branchId=branch-centro&from=${encodeURIComponent(from)}&until=${encodeURIComponent(until)}&limit=100`;

function windowSize(width: number, height: number) {
  jest.spyOn(Dimensions, "get").mockReturnValue({ fontScale: 1, height, scale: 2, width });
}

/** The nearest host row above an element, such as the band's title row. */
function rowAround(element: Element): Element {
  let node: Element | null = element.parent;
  while (node !== null) {
    const style = [node.props.style].flat(Infinity) as ({ flexDirection?: string } | null)[];
    if (typeof node.type === "string" && style.some((part) => part?.flexDirection === "row")) {
      return node;
    }
    node = node.parent;
  }
  throw new Error("no row");
}

async function openReservar(
  routes: Parameters<typeof routeFetcher>[0] = {},
  shows: RegExp | string = /^Reformer Pilates \d/,
) {
  const fetcher = routeFetcher({
    "/api/v1/clients/current": () => jsonResponse(profile),
    "/api/v1/clients/current/subscription": () => jsonResponse(subscription(5)),
    "/api/v1/branches": () => jsonResponse([branch]),
    "/api/v1/class-types": () => jsonResponse([classType]),
    [listUrl]: () => jsonResponse([listed(3)]),
    "/api/v1/sessions/session-1": () => jsonResponse(detail(3)),
    ...routes,
  });
  const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
  await waitFor(() => expect(screen.getByTestId("tab-booking", hidden)).toBeOnTheScreen(), {
    timeout: 10_000,
  });
  await fireEvent.press(screen.getByTestId("tab-booking", hidden));
  await waitFor(() => expect(screen.getByRole("button", { name: shows })).toBeOnTheScreen());
  return { fetcher, screen };
}

// Follow-up 289 (03T/04T): on a tablet Reservar is the S04 split. The list
// panel holds the days, the Class Types and the classes; the chosen class
// opens beside it with its action at the panel's foot.
describe("Reservar on a tablet", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  it("lays out the band, the list panel and «Elige una clase»", async () => {
    windowSize(834, 1194);
    const { screen } = await openReservar();

    expect(screen.getByTestId("split-panels")).toHaveStyle({
      flexDirection: "row",
      marginHorizontal: -32,
    });
    expect(screen.getByTestId("split-panels-list")).toHaveStyle({ width: 392 });
    const list = within(screen.getByTestId("split-panels-list"));
    expect(list.getByTestId("browse-day-strip")).toBeOnTheScreen();
    expect(list.getByTestId("browse-class-type-strip")).toHaveStyle({ flexWrap: "wrap" });
    expect(list.getByTestId("browse-day-header")).toBeOnTheScreen();
    // Round 2 (03T, 03Tr): the tablet's day header has no class count.
    expect(list.queryByText(/^\d+ clases?$/)).toBeNull();
    // The days left the band; the Branch rides there as a pill, under the title.
    const band = within(screen.getByTestId("browse-header"));
    expect(band.queryByTestId("browse-day-strip")).toBeNull();
    expect(band.getByText("Sucursal: Centro")).toBeOnTheScreen();
    const title = screen.getByRole("header", { name: "Reservar" });
    expect(within(rowAround(title)).queryByTestId("browse-band-pills")).toBeNull();

    const empty = within(screen.getByTestId("session-panel-empty"));
    expect(empty.getByText("Elige una clase")).toBeOnTheScreen();
    // Board 03Tc (`elige`, audit row 32): the prompt stands on a white card.
    expect(empty.getByTestId("session-panel-empty-card")).toHaveStyle({
      backgroundColor: "transparent",
    });
    // Board 03Tc: a rosa 50 disc ringed in rosa 200 and a Work Sans 16/600 title.
    expect(empty.getByTestId("empty-state-disc", hidden)).toHaveStyle({
      backgroundColor: "#FAF7F2",
      borderColor: "#DABDB8",
      borderWidth: 1,
      height: 64,
    });
    expect(empty.getByText("Elige una clase")).toHaveStyle({
      fontFamily: "FiraSans_500Medium",
      fontSize: 16,
    });
    // §3.6: an empty state is its drawing and one sentence, no second line.
    expect(
      empty.queryByText("Toca una clase de la lista para ver el detalle y reservarla aquí."),
    ).toBeNull();
  });

  // R3-1 (owner, iPad): «Reservar una clase» kept the class chosen in the split.
  it("opens the split with no class chosen on every «Reservar una clase»", async () => {
    windowSize(834, 1194);
    const { screen } = await openReservar({ "/api/v1/bookings": () => jsonResponse([]) });

    for (let round = 1; round <= 2; round += 1) {
      await fireEvent.press(screen.getByRole("button", { name: /^Reformer Pilates \d/ }));
      await within(screen.getByTestId("split-panels-detail")).findByText("Sobre la clase");
      await fireEvent.press(screen.getByTestId("tab-bookings", hidden));
      await fireEvent.press(await screen.findByRole("button", { name: "Reservar una clase" }));

      await waitFor(() =>
        expect(
          within(screen.getByTestId("session-panel-empty")).getByText("Elige una clase"),
        ).toBeOnTheScreen(),
      );
    }
  });

  it("opens the chosen class beside the list and books from there", async () => {
    windowSize(834, 1194);
    const booked = jest.fn(() => jsonResponse({ id: "booking-1" }, 201));
    const { screen } = await openReservar({ "POST /api/v1/sessions/session-1/bookings": booked });

    await fireEvent.press(screen.getByRole("button", { name: /^Reformer Pilates \d/ }));
    const detail = within(screen.getByTestId("split-panels-detail"));
    await waitFor(() => expect(detail.getByText("Sobre la clase")).toBeOnTheScreen());
    // The row stays in the list, marked; the class has no back button.
    // Audit (03T, rule 32): the chosen class is filled rosa profundo, marked selected.
    expect(screen.getByTestId("session-card-session-1")).toHaveStyle({
      backgroundColor: "#93615D",
      borderRadius: 16,
    });
    expect(screen.getByTestId("session-card-session-1")).toHaveProp("accessibilityState", {
      selected: true,
    });
    expect(screen.getByRole("button", { name: /^Reformer Pilates \d/ })).toBeOnTheScreen();
    expect(detail.queryByTestId("back-bar")).toBeNull();
    // Redesign C04 (rule 27): the action ends the panel's content.
    expect(detail.getByTestId("session-footer")).toHaveStyle({ marginTop: 4 });
    // 03Tr/04Tz (one fact once): the list header names the day and the band
    // the Branch, so the panel has no day label and no «Sucursal» row; and no
    // «Usarás 1 de tus 5 clases.» under the button.
    expect(detail.queryByTestId("session-hero-day")).toBeNull();
    expect(detail.queryByTestId("session-fact-branch")).toBeNull();
    expect(detail.getByTestId("session-fact-places")).toBeOnTheScreen();
    expect(detail.queryByText(/^Usarás/)).toBeNull();

    await fireEvent.press(detail.getByRole("button", { name: "Reservar esta clase" }));
    await waitFor(() => expect(screen.getByText("Reserva confirmada")).toBeOnTheScreen());
    expect(booked).toHaveBeenCalledTimes(1);
  });

  it("closes the class when another day no longer lists it", async () => {
    windowSize(834, 1194);
    const { screen } = await openReservar({});

    await fireEvent.press(screen.getByRole("button", { name: /^Reformer Pilates \d/ }));
    const detail = within(screen.getByTestId("split-panels-detail"));
    await waitFor(() => expect(detail.getByText("Sobre la clase")).toBeOnTheScreen());
    const days = within(screen.getByTestId("browse-day-strip")).getAllByRole("button");
    await fireEvent.press(days[days.length - 1]!);

    await waitFor(() => expect(screen.getByTestId("session-panel-empty")).toBeOnTheScreen());
  });

  it("puts the title and the pills on one row on a landscape tablet", async () => {
    windowSize(1194, 834);
    const { screen } = await openReservar();

    const title = screen.getByRole("header", { name: "Reservar" });
    expect(within(rowAround(title)).getByTestId("browse-band-pills")).toBeOnTheScreen();
    expect(screen.getByTestId("split-panels-list")).toHaveStyle({ width: 392 });
  });

  it("keeps the phone's list and pushes the detail under 768 pt", async () => {
    windowSize(390, 844);
    const { screen } = await openReservar();

    expect(screen.queryByTestId("split-panels")).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: /^Reformer Pilates \d/ }));
    await waitFor(() => expect(screen.getByText("Sobre la clase")).toBeOnTheScreen());
    expect(screen.getByTestId("back-bar")).toBeOnTheScreen();
  });

  // 1-45 (03Ts): «Elige una clase» asked for one while there was none.
  it("says beside the days that the schedule is coming, with no filters", async () => {
    windowSize(834, 1194);
    const { screen } = await openReservar(
      {
        "/api/v1/clients/current/subscription": () =>
          jsonResponse({ status: "none", subscription: null }),
        "/api/v1/studio-rules": () =>
          jsonResponse({ ...studioRules, plansFromPriceCentavos: null }),
        "/api/v1/plans": () => jsonResponse([]),
        [listUrl]: () => jsonResponse([]),
      },
      "Ver lo que viene",
    );

    expect(
      within(screen.getByTestId("session-panel-empty")).getByText("El horario llega muy pronto."),
    ).toBeOnTheScreen();
    expect(screen.getAllByText("El horario llega muy pronto.")).toHaveLength(1);
    expect(screen.queryByText("Elige una clase")).toBeNull();
    expect(screen.queryByText("Todas")).toBeNull();
  });
});
