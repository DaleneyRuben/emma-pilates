import type { FreezeReviewDto } from "@pilates/api-contracts";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { Dimensions, StyleSheet } from "react-native";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import {
  administratorProfile,
  approvedFreeze,
  refusedFreeze,
  requestedFreeze,
} from "./freeze-fixtures";

jest.setTimeout(30_000);

const explanation = "Pausan el plan de la clienta. Los días congelados se suman a su vencimiento.";

const openFreezes = async (
  requested: FreezeReviewDto[],
  decided: FreezeReviewDto[] | null,
  entry: string,
) => {
  const fetcher = routeFetcher({
    "/api/v1/staff-members/current": () => jsonResponse(administratorProfile),
    "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
    "/api/v1/administrator/payments/pending": () => jsonResponse([]),
    "/api/v1/administrator/freezes": () => jsonResponse(requested),
    ...(decided === null
      ? {}
      : { "/api/v1/administrator/freezes/decided": () => jsonResponse(decided) }),
    ...Object.fromEntries(
      [...requested, ...(decided ?? [])].map((freeze) => [
        `/api/v1/administrator/freezes/${freeze.id}`,
        () => jsonResponse(freeze),
      ]),
    ),
  });
  const screen = await render(<App runtime={createStaffRuntime(fetcher, "administrator")} />);
  await waitFor(() => expect(screen.getByRole("button", { name: entry })).toBeOnTheScreen());
  await fireEvent.press(screen.getByRole("button", { name: entry }));
  await waitFor(() =>
    expect(screen.getByRole("header", { name: "Congelamientos" })).toBeOnTheScreen(),
  );
  return screen;
};

describe("freezes list", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("heads the list like Facturas, with no explanation line (E-D07)", async () => {
    const screen = await openFreezes([requestedFreeze], [], "Congelamientos, 1, Por revisar");

    await waitFor(() => expect(screen.getByText("Por revisar · 1")).toBeOnTheScreen());
    // Walkthrough finding 52: the title sits in the bar, as on Facturas and
    // Cancelar una clase, instead of a cramped subtitle under it.
    expect(
      StyleSheet.flatten(screen.getByRole("header", { name: "Congelamientos" }).props.style),
    ).toMatchObject({ fontSize: 30 });
    // Redesign round 2 (E-D07): the note «Pausan el plan…» is gone.
    expect(screen.queryByText(explanation)).toBeNull();
  });

  // Redesign round 2 (E-D08): the empty state is the drawing and its title only.
  it("shows the empty state without a note or an explanation", async () => {
    const screen = await openFreezes([], [approvedFreeze], "Congelamientos, 0, Al día");

    await waitFor(() =>
      expect(screen.getByText("No hay solicitudes por revisar")).toBeOnTheScreen(),
    );
    // Board E-D08: the side drawing in a 104 pt disc.
    expect(screen.getByTestId("state-screen-illustration")).toHaveStyle({ height: 104 });
    expect(screen.queryByText(explanation)).toBeNull();
    expect(screen.queryByText("Te avisamos cuando una clienta pida pausar su plan.")).toBeNull();
  });

  it("shows the dates and days whole, with the reason on its own line", async () => {
    const screen = await openFreezes([requestedFreeze], [], "Congelamientos, 1, Por revisar");

    await waitFor(() => expect(screen.getByText("lun 9 al dom 15 nov · 7 días")).toBeOnTheScreen());
    expect(screen.getByText("lun 9 al dom 15 nov · 7 días").props.numberOfLines).toBeUndefined();
    expect(screen.getByText("Viaje de trabajo")).toBeOnTheScreen();
    // Review: the row's label replaces its text for screen readers, so the
    // dates, days and reason are its hint.
    expect(
      screen.getByRole("button", { name: "Revisar congelamiento de Lucía Fernández" }),
    ).toHaveProp("accessibilityHint", "lun 9 al dom 15 nov · 7 días · Viaje de trabajo");
    await fireEvent.press(
      screen.getByRole("button", { name: "Revisar congelamiento de Lucía Fernández" }),
    );
    await waitFor(() => expect(screen.getByLabelText("Revisar congelamiento")).toBeOnTheScreen());
  });

  it("lists the decided requests under the pending ones and opens them", async () => {
    const screen = await openFreezes(
      [requestedFreeze],
      [approvedFreeze, refusedFreeze],
      "Congelamientos, 1, Por revisar",
    );

    await waitFor(() => expect(screen.getByText("Decididas")).toBeOnTheScreen());
    expect(screen.getByText("Ana Rojas")).toBeOnTheScreen();
    expect(screen.getByText("lun 30 nov al vie 4 dic · 5 días")).toBeOnTheScreen();
    expect(screen.getByText("Aprobada · vence el vie 15 ene")).toBeOnTheScreen();
    expect(screen.getByText("Carla Vaca")).toBeOnTheScreen();
    expect(screen.getByText("Rechazada")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Ver congelamiento de Ana Rojas" }));
    await waitFor(() =>
      expect(
        screen.getByText("Aprobada por Paola Mendoza el dom 8 nov a las 10:15"),
      ).toBeOnTheScreen(),
    );
    expect(screen.queryByRole("button", { name: "Aprobar" })).toBeNull();
  });

  it("keeps the decided section when nothing waits for review", async () => {
    const screen = await openFreezes([], [approvedFreeze], "Congelamientos, 0, Al día");

    await waitFor(() =>
      expect(screen.getByText("No hay solicitudes por revisar")).toBeOnTheScreen(),
    );
    await waitFor(() => expect(screen.getByText("Decididas")).toBeOnTheScreen());
    expect(screen.getByText("Ana Rojas")).toBeOnTheScreen();
  });

  it("still lists the pending requests when an older API has no decided list", async () => {
    const screen = await openFreezes([requestedFreeze], null, "Congelamientos, 1, Por revisar");

    await waitFor(() => expect(screen.getByText("Por revisar · 1")).toBeOnTheScreen());
    expect(screen.queryByText("Decididas")).toBeNull();
  });

  // Audit E1 (decision 7, D07T): on a tablet the chosen request stands
  // beside the list, filled; a tap on a decided one shows it instead.
  it("shows the first request beside the list on a tablet", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const screen = await openFreezes(
      [requestedFreeze],
      [approvedFreeze],
      "Congelamientos, 1, Por revisar",
    );

    const detail = () => within(screen.getByTestId("list-detail-detail"));
    await waitFor(() =>
      expect(detail().getByRole("header", { name: "Revisar congelamiento" })).toBeOnTheScreen(),
    );
    expect(detail().getByRole("button", { name: "Aprobar" })).toBeOnTheScreen();
    expect(detail().queryByRole("button", { name: /^Volver/ })).toBeNull();
    expect(
      screen.getByRole("button", {
        name: `Revisar congelamiento de ${requestedFreeze.clientName}`,
      }),
    ).toHaveStyle({ backgroundColor: "#93615D" });

    await fireEvent.press(
      screen.getByRole("button", { name: `Ver congelamiento de ${approvedFreeze.clientName}` }),
    );
    await waitFor(() => expect(detail().queryByRole("button", { name: "Aprobar" })).toBeNull());
    jest.restoreAllMocks();
  });
});
