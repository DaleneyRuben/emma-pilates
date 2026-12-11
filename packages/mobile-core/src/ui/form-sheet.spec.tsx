import { fireEvent, render, within } from "@testing-library/react-native";
import { Dimensions } from "react-native";

import { FormSheet, swipeClosesSheet } from "./form-sheet";
import { SheetHeading } from "./sheet-header";
import { Text } from "./text";
import { rosa } from "./tokens";

const hidden = { includeHiddenElements: true };

const useWidth = (width: number) =>
  jest.spyOn(Dimensions, "get").mockReturnValue({ fontScale: 1, height: 1194, scale: 2, width });

afterEach(() => jest.restoreAllMocks());

// Design principles §2 (2026-12-09): one sheet for both apps. A grabber, the
// serif title with a small X on its right, closed by the X, the scrim, a
// swipe down or Android back; on tablet a centred 540 form sheet.
describe("FormSheet", () => {
  const renderSheet = (props: Partial<Parameters<typeof FormSheet>[0]> = {}) =>
    render(
      <FormSheet onClose={jest.fn()} testID="sample-sheet" visible {...props}>
        <SheetHeading>¿Cancelar esta reserva?</SheetHeading>
        <Text variant="cuerpo">Contenido</Text>
      </FormSheet>,
    );

  it("draws the phone sheet: 36×5 grabber, 12/16/34 padding, 28 top corners", async () => {
    const screen = await renderSheet();

    const sheet = screen.getByTestId("sample-sheet");
    expect(sheet).toHaveStyle({
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      paddingBottom: 34,
      paddingHorizontal: 16,
      paddingTop: 12,
    });
    expect(within(sheet).getByTestId("sheet-grabber")).toHaveStyle({
      backgroundColor: rosa[300],
      borderRadius: 3,
      height: 5,
      width: 36,
    });
  });

  it("puts a 44 pt «Cerrar» X with a 20 pt glyph at rosa profundo 70 % on the title row", async () => {
    const screen = await renderSheet({ closeTestID: "sample-close" });

    const close = screen.getByRole("button", { name: "Cerrar" });
    expect(close).toBe(screen.getByTestId("sample-close"));
    expect(close).toHaveStyle({ height: 44, position: "absolute", right: 8, top: 6, width: 44 });
    const glyph = within(close).getByTestId("glyph-cross", hidden);
    expect(glyph).toHaveProp("width", 20);
    expect(glyph).toHaveProp("stroke", "rgba(147,97,93,0.7)");
    expect(screen.getByRole("header", { name: "¿Cancelar esta reserva?" })).toHaveStyle({
      paddingRight: 40,
    });
  });

  it("closes from the X, the scrim and Android back", async () => {
    const onClose = jest.fn();
    const screen = await renderSheet({ onClose });

    await fireEvent.press(screen.getByRole("button", { name: "Cerrar" }));
    await fireEvent.press(screen.getByTestId("sheet-scrim"));
    await fireEvent(screen.getByTestId("sample-sheet-modal"), "requestClose");

    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it("stays open while locked: the X is disabled and the scrim and back do nothing", async () => {
    const onClose = jest.fn();
    const screen = await renderSheet({ locked: true, onClose });

    const close = screen.getByRole("button", { name: "Cerrar" });
    expect(close).toBeDisabled();
    await fireEvent.press(close);
    await fireEvent.press(screen.getByTestId("sheet-scrim"));
    await fireEvent(screen.getByTestId("sample-sheet-modal"), "requestClose");

    expect(onClose).not.toHaveBeenCalled();
  });

  it("lets the phone sheet be dragged down by its top strip", async () => {
    const screen = await renderSheet();

    const strip = screen.getByTestId("sheet-drag-zone");
    expect(strip.props.onResponderRelease).toEqual(expect.any(Function));
  });

  it("presents a centred 540 form sheet on tablet, without the grabber and with the X", async () => {
    useWidth(1024);
    const screen = await renderSheet();

    const sheet = screen.getByTestId("sample-sheet");
    expect(sheet).toHaveStyle({
      borderRadius: 28,
      paddingBottom: 24,
      paddingHorizontal: 24,
      paddingTop: 16,
      width: 540,
    });
    expect(screen.queryByTestId("sheet-grabber")).toBeNull();
    expect(screen.queryByTestId("sheet-drag-zone")).toBeNull();
    expect(screen.getByRole("button", { name: "Cerrar" })).toBeOnTheScreen();
  });

  it("renders nothing while hidden", async () => {
    const screen = await renderSheet({ visible: false });

    expect(screen.queryByTestId("sample-sheet")).toBeNull();
  });
});

describe("swipeClosesSheet", () => {
  it("closes after a drag of 80 pt or a quick flick down", () => {
    expect(swipeClosesSheet(90, 0.1)).toBe(true);
    expect(swipeClosesSheet(30, 0.8)).toBe(true);
    expect(swipeClosesSheet(40, 0.2)).toBe(false);
    expect(swipeClosesSheet(-120, -1)).toBe(false);
  });
});
