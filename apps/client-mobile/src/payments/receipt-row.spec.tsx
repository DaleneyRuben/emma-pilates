import { fireEvent, render } from "@testing-library/react-native";

import { ReceiptRow } from "./receipt-row";

const handlers = () => ({ onAttach: jest.fn(), onOpen: jest.fn(), onRemove: jest.fn() });

// Walkthrough n.º 7 and 23 (C10u, C10b): the receipt uploads with its
// progress, then reads «Comprobante listo» with a visible «Cambiar», the ×,
// and a thumbnail that opens it big; the row itself is no longer a button.
describe("ReceiptRow", () => {
  it("offers to choose a receipt", async () => {
    const actions = handlers();
    const screen = await render(<ReceiptRow {...actions} receipt={{ status: "empty" }} />);

    await fireEvent.press(
      screen.getByRole("button", { name: "Sube tu comprobante de transferencia" }),
    );
    expect(actions.onAttach).toHaveBeenCalledTimes(1);
    // Round 2 (C10): the row is its title alone, no «JPG o PNG · hasta 5 MB».
    expect(screen.getByText("Elegir comprobante")).toBeOnTheScreen();
    expect(screen.queryByText(/JPG o PNG/)).toBeNull();
  });

  it("shows the upload's progress", async () => {
    const screen = await render(
      <ReceiptRow
        {...handlers()}
        receipt={{ localUri: "file:///r.jpg", progress: 0.6, status: "uploading" }}
      />,
    );

    expect(screen.getByText("Subiendo comprobante")).toBeOnTheScreen();
    expect(screen.getByText("60 %")).toBeOnTheScreen();
    expect(screen.getByRole("progressbar")).toHaveAccessibilityValue({ max: 100, min: 0, now: 60 });
    expect(screen.queryByRole("button", { name: "Cambiar" })).toBeNull();
  });

  it("holds the ready receipt with Cambiar, the × and its thumbnail", async () => {
    const actions = handlers();
    const screen = await render(
      <ReceiptRow {...actions} receipt={{ localUri: "file:///r.jpg", status: "ready" }} />,
    );

    expect(screen.getByText("Comprobante listo")).toBeOnTheScreen();
    expect(screen.queryByText(/toca para cambiarlo/)).toBeNull();
    expect(screen.queryByRole("button", { name: /Comprobante listo/ })).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Cambiar" }));
    await fireEvent.press(screen.getByRole("button", { name: "Quitar comprobante" }));
    await fireEvent.press(screen.getByRole("button", { name: "Ver comprobante en grande" }));

    expect(actions.onAttach).toHaveBeenCalledTimes(1);
    expect(actions.onRemove).toHaveBeenCalledTimes(1);
    expect(actions.onOpen).toHaveBeenCalledTimes(1);
  });

  // Testing session: «Comprobante l…» on a 402 pt iPhone. The board's
  // measures leave the title whole: no row sides (344u), «Cambiar» in 14 pt bold
  // with 14 pt sides, 8 pt between it and the ×, and the title takes a second
  // line rather than cut on a narrower phone or a larger text size.
  it("lays the ready row out as C10b so the title is never cut", async () => {
    const screen = await render(
      <ReceiptRow {...handlers()} receipt={{ localUri: "file:///r.jpg", status: "ready" }} />,
    );

    // C10b (344u): the photo starts and the × ends with the lines around the row.
    expect(screen.getByTestId("payment-receipt")).toHaveStyle({
      paddingVertical: 8,
    });
    expect(screen.getByText("Cambiar")).toHaveStyle({ fontSize: 14 });
    expect(screen.getByRole("button", { name: "Cambiar" })).toHaveStyle({
      borderRadius: 999,
      minHeight: 44,
      paddingHorizontal: 12,
    });
    expect(screen.getByRole("button", { name: "Quitar comprobante" })).toHaveStyle({
      height: 44,
      width: 44,
    });
    const title = screen.getByText("Comprobante listo");
    // It wraps when it does not fit: Android shrank it under its own note.
    expect(title.props.adjustsFontSizeToFit).toBeUndefined();
    expect(title.props.numberOfLines).toBeUndefined();
  });
});
