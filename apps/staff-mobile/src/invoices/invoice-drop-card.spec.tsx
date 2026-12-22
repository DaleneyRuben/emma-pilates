import { render } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { InvoiceDropCard } from "./invoice-cards";

const noop = () => undefined;

// E-D19 (344u): the drop box is its dashed 400 line alone, at its edge.
describe("E-D19 invoice drop box", () => {
  it("draws one dashed line at its edge", async () => {
    const screen = await render(<InvoiceDropCard busy={false} onPress={noop} />);
    const box = screen.getByRole("button", { name: "Sube la factura emitida" });
    expect(StyleSheet.flatten(box.props.style)).not.toHaveProperty("borderWidth");

    const dashed = screen.getByTestId("invoice-drop-dashes");
    expect(StyleSheet.flatten(dashed.props.style)).toMatchObject({
      borderColor: "#C8A09D",
      borderStyle: "dashed",
      borderWidth: 1.5,
      bottom: 0,
      left: 0,
      position: "absolute",
      right: 0,
      top: 0,
    });
    expect(dashed.props.pointerEvents).toBe("none");
  });

  // Audit SC-15 (E-D19): the box carries the document page, not the receipt.
  it("draws the document icon on its disc", async () => {
    const screen = await render(<InvoiceDropCard busy={false} onPress={noop} />);

    expect(screen.getByTestId("glyph-document", { includeHiddenElements: true })).toBeOnTheScreen();
  });
});
