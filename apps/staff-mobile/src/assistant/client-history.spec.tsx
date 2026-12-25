import { cleanup, fireEvent, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache, illustrations, textVariants } from "@pilates/mobile-core";
import { Dimensions, StyleSheet } from "react-native";

import { jsonResponse } from "../test-support";
import { assistantRoutes, openLucia } from "./assistant-fixtures";

jest.setTimeout(20_000);

const hidden = { includeHiddenElements: true };

async function openHistory(routes: ReturnType<typeof assistantRoutes>) {
  const screen = await openLucia(routes);
  await fireEvent.press(screen.getByTestId("client-overview-history"));
  await waitFor(() => {
    expect(screen.getByRole("tab", { name: "Historial" })).toHaveProp("accessibilityState", {
      selected: true,
    });
  });
  return screen;
}

// MOB-040: S22 draws the same rows between rules as 07, headed by «Ha
// asistido a», with the frame's bare empty state.
describe("Assistant Client history (S22)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  // Audit SB-03 (E-R10T): on a tablet each month stays one card of rows under
  // its serif title, not a grid of class cards.
  it("keeps each month one card of rows on a tablet", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const screen = await openHistory(assistantRoutes());

    await waitFor(() => {
      expect(screen.getByText("3 clases desde agosto")).toBeOnTheScreen();
    });
    expect(screen.queryByTestId("class-history-grid")).toBeNull();
    expect(screen.getByRole("header", { name: "Septiembre 2026" })).toBeOnTheScreen();
    expect(screen.getAllByTestId("class-history-card")).toHaveLength(2);
    expect(screen.getAllByTestId("class-history-row")).toHaveLength(3);
  });

  it("draws each class as a ruled row under the summary and the month counts", async () => {
    const screen = await openHistory(assistantRoutes());

    await waitFor(() => {
      expect(screen.getByText("Asistió a")).toBeOnTheScreen();
    });
    // Rosa Emma C05d: the summary is the 600 hero, each month a white card
    // under its serif title. Audit CD-04 (board E-R10): the count is a
    // titulo-seccion, Lora 24.
    expect(screen.getByText("3 clases desde agosto")).toHaveStyle(textVariants["titulo-seccion"]);
    expect(screen.getByTestId("class-history-summary")).toHaveStyle({
      backgroundColor: "#DABDB8",
    });
    // Audit CD-03 (E-R10): the month's serif title stands above its card.
    expect(screen.getByRole("header", { name: "Septiembre 2026" })).toHaveStyle(
      textVariants["titulo-seccion"],
    );
    expect(screen.getAllByTestId("class-history-card")).toHaveLength(2);
    expect(screen.getByText("2 clases")).toBeOnTheScreen();
    expect(screen.getByText("1 clase")).toBeOnTheScreen();
    // Audit CD-02 (E-R10): the row's date line in `titulo-lista`, with the hour.
    expect(screen.getByText(/^mar 15 sept · \d\d:\d\d$/)).toHaveStyle(
      textVariants["titulo-seccion"],
    );
    expect(screen.getAllByTestId("class-thumb")).toHaveLength(3);

    const rows = screen.getAllByTestId("class-history-row");
    expect(rows).toHaveLength(3);
    expect(StyleSheet.flatten(rows[0].props.style)).not.toHaveProperty("backgroundColor");
    expect(StyleSheet.flatten(rows[0].props.style)).toMatchObject({
      borderBottomColor: "#DABDB8",
      borderBottomWidth: 1,
    });
    expect(StyleSheet.flatten(rows[2].props.style)).not.toHaveProperty("borderBottomWidth");
  });

  it("centres the empty state's titulo-bloque title with the Rosa profundo clock", async () => {
    const screen = await openHistory({
      ...assistantRoutes(),
      "/api/v1/assistant/clients/client-lucia/class-history": () => jsonResponse([]),
    });

    await waitFor(() => {
      expect(screen.getByText("Todavía no tomó clases")).toHaveStyle({
        ...textVariants["titulo-seccion"],
        textAlign: "center",
      });
    });
    // Board E-R11: the cobra drawing in its 148 pt disc, in place of the glyph.
    expect(screen.getByTestId("empty-state-illustration")).toHaveStyle({ height: 148 });
    expect(screen.getByTestId("empty-state-illustration").children[0]).toHaveProp(
      "source",
      illustrations.cobra,
    );
    expect(screen.queryByTestId("empty-state-icon-clock", hidden)).toBeNull();
    // Redesign E-R11: one sentence, no second line.
    expect(screen.queryByText("Aquí verás las clases a las que asistió.")).toBeNull();
  });
});
