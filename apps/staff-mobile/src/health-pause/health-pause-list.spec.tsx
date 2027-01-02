import { fireEvent, render, waitFor, within } from "@testing-library/react-native";
import type { FreezeReviewDto } from "@pilates/api-contracts";
import { Dimensions } from "react-native";

import App from "../../App";
import { approvedFreeze, requestedFreeze } from "../administrator/freeze-fixtures";
import { createStaffRuntime, jsonResponse } from "../test-support";
import { activePause, grantPreview } from "./health-pause-fixtures";
import { pauseFetcher, pausesOf, pausesPath, useBoardDay } from "./health-pause-test-support";

jest.setTimeout(30_000);

const own = "/api/v1/administrator/health-pauses/pause-1";
const healthRow: FreezeReviewDto = {
  ...approvedFreeze,
  id: "pause-1",
  kind: "health",
  clientId: "client-andrea",
  clientName: "Andrea Rocha",
  startsOn: activePause.startsOn,
  endsOn: activePause.endsOn,
  reason: "Por salud",
  decidedByName: "Ana Méndez",
};

async function openPausas(
  decided = () => [healthRow, approvedFreeze],
  onEnd = () => {},
  requested: FreezeReviewDto[] = [],
) {
  const fetcher = pauseFetcher("administrator", {
    "/api/v1/administrator/payments/pending": () => jsonResponse([]),
    "/api/v1/administrator/freezes": () => jsonResponse(requested),
    "/api/v1/administrator/freezes/decided": () => jsonResponse(decided()),
    [pausesPath]: () => jsonResponse(pausesOf([activePause])),
    [`${own}/preview`]: () =>
      jsonResponse({ ...grantPreview, action: "end", cancelledBookings: [], returnedClasses: [] }),
    [`PUT ${own}`]: () => jsonResponse({ id: "pause-1" }),
    [`POST ${own}/end`]: () => {
      onEnd();
      return jsonResponse({ id: "pause-1" });
    },
    [`/api/v1/administrator/freezes/${approvedFreeze.id}`]: () => jsonResponse(approvedFreeze),
    [`/api/v1/administrator/freezes/${requestedFreeze.id}`]: () => jsonResponse(requestedFreeze),
    [`POST /api/v1/administrator/freezes/${requestedFreeze.id}/decision`]: () =>
      jsonResponse({ ...requestedFreeze, state: "approved" }),
  });
  const screen = await render(<App runtime={createStaffRuntime(fetcher, "administrator")} />);
  await fireEvent.press(await screen.findByRole("button", { name: /^Pausas/ }));
  await screen.findByRole("button", { name: "Ver la pausa de Andrea Rocha" });
  return screen;
}

// E-D45: a health pause among the decided ones.
describe("Pausas with one for health", () => {
  useBoardDay();

  it("says who gave it and opens it, back to Pausas (E-D45, E-C21)", async () => {
    const screen = await openPausas();
    expect(screen.getByText("Por salud · la dio Ana Méndez")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Ver la pausa de Andrea Rocha" }));

    expect(await screen.findByTestId("health-pause-facts")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Terminar pausa" }));
    const sheet = within(await screen.findByTestId("health-pause-end"));
    await fireEvent.press(sheet.getByRole("button", { name: "Sí, terminar pausa" }));
    await waitFor(() => expect(screen.getByText("Le avisamos a Andrea.")).toBeOnTheScreen());
    expect(screen.getByRole("header", { name: "Pausas" })).toBeOnTheScreen();
  });

  it("stands beside the list on a tablet (E-D45T)", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const screen = await openPausas();

    expect(await screen.findByTestId("health-pause-facts")).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "Pausas" })).toBeOnTheScreen();
    // The board's «‹ Andrea Rocha» goes where it says: her file.
    const panel = within(screen.getByTestId("list-detail-detail"));
    expect(panel.queryByRole("button", { name: "Volver a Pausas" })).toBeNull();
    await fireEvent.press(panel.getByRole("button", { name: "Volver a Andrea Rocha" }));
    expect(
      await screen.findByRole(
        "button",
        { name: /^En pausa hasta el dom 20 dic/ },
        { timeout: 5_000 },
      ),
    ).toBeOnTheScreen();
    jest.restoreAllMocks();
  });

  // E-D45T beside E-C22T: the list stays on the left through every step.
  it("keeps every step of a change beside the list on a tablet", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const screen = await openPausas();
    const panel = () => within(screen.getByTestId("list-detail-detail"));
    const pausas = () => screen.getByRole("button", { name: "Ver la pausa de Andrea Rocha" });

    await fireEvent.press(await screen.findByRole("button", { name: "Cambiar pausa" }));
    await fireEvent.changeText(await panel().findByLabelText("Nota (opcional)"), "Otra nota.");
    expect(panel().getByRole("header", { name: "Cambiar pausa" })).toBeOnTheScreen();
    expect(pausas()).toBeOnTheScreen();

    await fireEvent.press(panel().getByRole("button", { name: "Continuar" }));
    expect(await panel().findByRole("header", { name: "Revisa los cambios" })).toBeOnTheScreen();
    expect(pausas()).toBeOnTheScreen();
    await fireEvent.press(panel().getByRole("button", { name: "Volver a Pausa por salud" }));
    expect(await panel().findByLabelText("Nota (opcional)")).toHaveDisplayValue("Otra nota.");
    await fireEvent.press(panel().getByRole("button", { name: "Volver a Pausa por salud" }));
    expect(await panel().findByTestId("health-pause-facts")).toBeOnTheScreen();

    await fireEvent.press(panel().getByRole("button", { name: "Cambiar pausa" }));
    await fireEvent.press(await panel().findByRole("button", { name: "Continuar" }));
    await fireEvent.press(await panel().findByRole("button", { name: "Guardar cambios" }));
    expect(await screen.findByText("Le avisamos a Andrea.")).toBeOnTheScreen();
    expect(await panel().findByTestId("health-pause-facts")).toBeOnTheScreen();
    expect(pausas()).toBeOnTheScreen();
    jest.restoreAllMocks();
  });

  it("lets a new decision's notice take the place of the last one on a tablet", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const screen = await openPausas(
      () => [healthRow],
      () => {},
      [requestedFreeze],
    );
    await fireEvent.press(screen.getByRole("button", { name: "Ver la pausa de Andrea Rocha" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Terminar pausa" }));
    const sheet = within(await screen.findByTestId("health-pause-end"));
    await fireEvent.press(sheet.getByRole("button", { name: "Sí, terminar pausa" }));
    expect(await screen.findByText("Le avisamos a Andrea.")).toBeOnTheScreen();

    await fireEvent.press(
      screen.getByRole("button", { name: `Revisar la pausa de ${requestedFreeze.clientName}` }),
    );
    await fireEvent.press(await screen.findByRole("button", { name: "Aprobar" }));
    expect(await screen.findByText("La clienta ya fue avisada.")).toBeOnTheScreen();
    expect(screen.queryByText("Le avisamos a Andrea.")).toBeNull();
    jest.restoreAllMocks();
  });

  it("shows the next one on a tablet once a pause is removed", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    let removed = false;
    const screen = await openPausas(
      () => (removed ? [approvedFreeze] : [healthRow, approvedFreeze]),
      () => {
        removed = true;
      },
    );
    await fireEvent.press(await screen.findByRole("button", { name: "Terminar pausa" }));
    const sheet = within(await screen.findByTestId("health-pause-end"));
    await fireEvent.press(sheet.getByRole("button", { name: "Sí, terminar pausa" }));

    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "Ver la pausa de Andrea Rocha" })).toBeNull(),
    );
    expect(await screen.findByText(/^Aprobada por Paola Mendoza/)).toBeOnTheScreen();
    expect(screen.queryByText("No pudimos cargar la pausa.")).toBeNull();
    jest.restoreAllMocks();
  });
});
