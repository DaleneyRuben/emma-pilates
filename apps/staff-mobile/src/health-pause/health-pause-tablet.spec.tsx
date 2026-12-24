import { act, fireEvent, waitFor, within } from "@testing-library/react-native";
import { Dimensions } from "react-native";

import { jsonResponse } from "../test-support";
import { grantPreview, noPauses } from "./health-pause-fixtures";
import {
  andreaOverview,
  openPauseForm,
  pausesPath,
  pickDay,
  useBoardDay,
} from "./health-pause-test-support";

jest.setTimeout(30_000);

const carolina = { ...andreaOverview.client, id: "client-carolina", name: "Carolina Andrade" };

// E-C18T to E-C20T: every step stays in the panel beside the search.
describe("Pausa por salud on a tablet", () => {
  useBoardDay();
  beforeEach(() => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
  });
  afterEach(() => jest.restoreAllMocks());

  it("keeps the search beside each step and her answers on the way back", async () => {
    const { screen } = await openPauseForm("coordinator", {
      [`${pausesPath}/preview`]: () => jsonResponse(grantPreview),
      [`POST ${pausesPath}`]: () => jsonResponse({ id: "pause-1" }, 201),
    });
    expect(screen.getByTestId("client-search-panel")).toBeOnTheScreen();
    await fireEvent.changeText(await screen.findByLabelText("Nota (opcional)"), "Reposo.");
    await pickDay(screen, /Primer día en pausa/, "mar 17 de noviembre");
    await pickDay(screen, /Último día en pausa/, "dom 20 de diciembre", 1);
    await fireEvent.press(screen.getByRole("button", { name: "Continuar" }));
    await waitFor(() =>
      expect(screen.getByRole("header", { name: "Revisa la pausa" })).toBeOnTheScreen(),
    );
    expect(screen.getByTestId("client-search-panel")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Volver a Pausa por salud" }));
    expect(await screen.findByLabelText("Nota (opcional)")).toHaveDisplayValue("Reposo.");
    expect(
      screen.getByRole("button", { name: "Primer día en pausa, mar 17 nov, Cambiar" }),
    ).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Continuar" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Dar la pausa" }));
    await waitFor(() => expect(screen.getByText("Le avisamos a Andrea.")).toBeOnTheScreen());
    expect(screen.getByTestId("client-overview-rows")).toBeOnTheScreen();
    expect(screen.getByTestId("client-search-panel")).toBeOnTheScreen();
  });

  // E-C18T, E-C19T: the branch would cross «Elegir» and «Cambiar».
  it("draws no branch behind the steps, and the notice over the whole screen", async () => {
    const hidden = { includeHiddenElements: true };
    const { screen } = await openPauseForm("coordinator", {
      [`${pausesPath}/preview`]: () => jsonResponse(grantPreview),
      [`POST ${pausesPath}`]: () => jsonResponse({ id: "pause-1" }, 201),
    });
    // The other tabs stay mounted with theirs.
    const branches = () => screen.queryAllByTestId("ground-decoration-rama", hidden).length;
    const elsewhere = branches();
    await pickDay(screen, /Primer día en pausa/, "mar 17 de noviembre");
    await pickDay(screen, /Último día en pausa/, "dom 20 de diciembre", 1);
    await fireEvent.press(screen.getByRole("button", { name: "Continuar" }));
    await screen.findByRole("header", { name: "Revisa la pausa" });
    expect(branches()).toBe(elsewhere);

    await fireEvent.press(await screen.findByRole("button", { name: "Dar la pausa" }));
    await waitFor(() => expect(screen.getByText("Le avisamos a Andrea.")).toBeOnTheScreen());
    expect(
      within(screen.getByTestId("notice-layer")).getByText("Le avisamos a Andrea."),
    ).toBeOnTheScreen();
    // The file keeps the search screen's branch (E-C14T).
    expect(branches()).toBe(elsewhere + 1);
  });

  it("stays on another Client's file when a pause is saved after leaving", async () => {
    let answer: (response: Response) => void = () => undefined;
    const { screen } = await openPauseForm("coordinator", {
      "/api/v1/assistant/clients?query=and": () => jsonResponse([andreaOverview.client, carolina]),
      "/api/v1/assistant/clients/client-carolina": () =>
        jsonResponse({ ...andreaOverview, client: carolina }),
      "/api/v1/administrator/clients/client-carolina/contacts": () => jsonResponse({ items: [] }),
      "/api/v1/administrator/clients/client-carolina/health-pauses": () => jsonResponse(noPauses),
      [`${pausesPath}/preview`]: () => jsonResponse(grantPreview),
      [`POST ${pausesPath}`]: () =>
        new Promise<Response>((resolve) => {
          answer = resolve;
        }),
    });
    await pickDay(screen, /Primer día en pausa/, "mar 17 de noviembre");
    await pickDay(screen, /Último día en pausa/, "dom 20 de diciembre", 1);
    await fireEvent.press(screen.getByRole("button", { name: "Continuar" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Dar la pausa" }));
    await fireEvent.press(screen.getByRole("button", { name: /^Ver clienta Carolina Andrade/ }));
    await waitFor(() => expect(screen.getByTestId("client-overview-rows")).toBeOnTheScreen());
    await act(async () => answer(jsonResponse({ id: "pause-1" }, 201)));

    expect(screen.getByRole("header", { name: "Carolina Andrade" })).toBeOnTheScreen();
    expect(screen.queryByText("Le avisamos a Andrea.")).toBeNull();
  });
});
