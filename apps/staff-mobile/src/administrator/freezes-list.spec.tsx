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

const explanation = "Pausan el plan de la clienta. Los días en pausa se suman a su vencimiento.";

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
  await waitFor(() => expect(screen.getByRole("header", { name: "Pausas" })).toBeOnTheScreen());
  return screen;
};

describe("freezes list", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("heads the list like Facturas, with no explanation line (E-D07)", async () => {
    const screen = await openFreezes([requestedFreeze], [], "Pausas, 1, Por revisar");

    await waitFor(() => expect(screen.getByText("Por revisar · 1")).toBeOnTheScreen());
    // Walkthrough finding 52: the title sits in the bar, as on Facturas and
    // Cancelar una clase, instead of a cramped subtitle under it.
    expect(
      StyleSheet.flatten(screen.getByRole("header", { name: "Pausas" }).props.style),
    ).toMatchObject({ fontSize: 34 });
    // Redesign round 2 (E-D07): the note «Pausan el plan…» is gone.
    expect(screen.queryByText(explanation)).toBeNull();
  });

  // Redesign round 2 (E-D08): the empty state is the drawing and its title only.
  it("shows the empty state without a note or an explanation", async () => {
    const screen = await openFreezes([], [approvedFreeze], "Pausas, Al día");

    await waitFor(() =>
      expect(screen.getByText("No hay solicitudes por revisar")).toBeOnTheScreen(),
    );
    // Board E-D08: the side drawing in a 104 pt disc.
    expect(screen.getByTestId("state-screen-illustration")).toHaveStyle({
      width: (240 * 104) / 148,
    });
    expect(screen.queryByText(explanation)).toBeNull();
    expect(screen.queryByText("Te avisamos cuando una clienta pida pausar su plan.")).toBeNull();
  });

  it("shows the dates and days whole, with the reason on its own line", async () => {
    const screen = await openFreezes([requestedFreeze], [], "Pausas, 1, Por revisar");

    await waitFor(() => expect(screen.getByText("lun 9 al dom 15 nov · 7 días")).toBeOnTheScreen());
    expect(screen.getByText("lun 9 al dom 15 nov · 7 días").props.numberOfLines).toBeUndefined();
    expect(screen.getByText("Viaje de trabajo")).toBeOnTheScreen();
    // Review: the row's label replaces its text for screen readers, so the
    // dates, days and reason are its hint.
    expect(screen.getByRole("button", { name: "Revisar la pausa de Lucía Fernández" })).toHaveProp(
      "accessibilityHint",
      "lun 9 al dom 15 nov · 7 días · Viaje de trabajo",
    );
    await fireEvent.press(
      screen.getByRole("button", { name: "Revisar la pausa de Lucía Fernández" }),
    );
    await waitFor(() => expect(screen.getByLabelText("Revisar pausa")).toBeOnTheScreen());
  });

  it("lists the decided requests under the pending ones and opens them", async () => {
    const screen = await openFreezes(
      [requestedFreeze],
      [approvedFreeze, refusedFreeze],
      "Pausas, 1, Por revisar",
    );

    await waitFor(() => expect(screen.getByText("Decididas")).toBeOnTheScreen());
    expect(screen.getByText("Ana Rojas")).toBeOnTheScreen();
    expect(screen.getByText("lun 30 nov al vie 4 dic · 5 días")).toBeOnTheScreen();
    expect(screen.getByText("Aprobada · vence el vie 15 ene")).toBeOnTheScreen();
    expect(screen.getByText("Carla Vaca")).toBeOnTheScreen();
    expect(screen.getByText("Rechazada")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Ver la pausa de Ana Rojas" }));
    await waitFor(() =>
      expect(
        screen.getByText("Aprobada por Paola Mendoza el dom 8 nov a las 10:15"),
      ).toBeOnTheScreen(),
    );
    expect(screen.queryByRole("button", { name: "Aprobar" })).toBeNull();
  });

  it("keeps the decided section when nothing waits for review", async () => {
    const screen = await openFreezes([], [approvedFreeze], "Pausas, Al día");

    await waitFor(() =>
      expect(screen.getByText("No hay solicitudes por revisar")).toBeOnTheScreen(),
    );
    await waitFor(() => expect(screen.getByText("Decididas")).toBeOnTheScreen());
    expect(screen.getByText("Ana Rojas")).toBeOnTheScreen();
  });

  // Audit 2-163: a list that did not load is not an empty one.
  it("says that the decided requests did not load, under the pending ones", async () => {
    const screen = await openFreezes([requestedFreeze], null, "Pausas, 1, Por revisar");

    await waitFor(() => expect(screen.getByText("Por revisar · 1")).toBeOnTheScreen());
    expect(await screen.findByText("Decididas")).toBeOnTheScreen();
    expect(screen.getByText("No pudimos cargar las pausas.")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeOnTheScreen();
  });

  // Audit E1 (decision 7, D07T): on a tablet the chosen request stands
  // beside the list, filled; a tap on a decided one shows it instead.
  it("shows the first request beside the list on a tablet", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const screen = await openFreezes([requestedFreeze], [approvedFreeze], "Pausas, 1, Por revisar");

    const detail = () => within(screen.getByTestId("list-detail-detail"));
    await waitFor(() =>
      expect(detail().getByRole("header", { name: "Revisar pausa" })).toBeOnTheScreen(),
    );
    expect(detail().getByRole("button", { name: "Aprobar" })).toBeOnTheScreen();
    expect(detail().queryByRole("button", { name: /^Volver/ })).toBeNull();
    // Audit 2-65 (E-D11): «Rechazar» has its way back to the review beside the list too.
    await fireEvent.press(detail().getByRole("button", { name: "Rechazar con un motivo" }));
    expect(detail().getByRole("header", { name: "Rechazar pausa" })).toBeOnTheScreen();
    await fireEvent.press(detail().getByRole("button", { name: "Volver a Revisar pausa" }));
    expect(detail().getByRole("header", { name: "Revisar pausa" })).toBeOnTheScreen();
    expect(
      screen.getByRole("button", {
        name: `Revisar la pausa de ${requestedFreeze.clientName}`,
      }),
    ).toHaveStyle({ backgroundColor: "#93615D", borderRadius: 16 });

    await fireEvent.press(
      screen.getByRole("button", { name: `Ver la pausa de ${approvedFreeze.clientName}` }),
    );
    await waitFor(() => expect(detail().queryByRole("button", { name: "Aprobar" })).toBeNull());
    jest.restoreAllMocks();
  });
});
