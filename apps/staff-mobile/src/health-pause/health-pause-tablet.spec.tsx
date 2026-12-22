import { fireEvent, waitFor } from "@testing-library/react-native";
import { Dimensions } from "react-native";

import { jsonResponse } from "../test-support";
import { grantPreview } from "./health-pause-fixtures";
import { openPauseForm, pausesPath, pickDay, useBoardDay } from "./health-pause-test-support";

jest.setTimeout(30_000);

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
});
