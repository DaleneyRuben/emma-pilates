import { fireEvent, render } from "@testing-library/react-native";
import { useState } from "react";
import { ScrollView, TextInput } from "react-native";

import { type InvoiceChoice, InvoiceDataFields } from "../payments/invoice-data-card";
import { ConfirmationSheet } from "./confirmation-sheet";
import { FormField } from "./form-field";

/** The focused field, measured `y` points below the top of the sheet's visible frame. */
function focusedFieldAt(y: number, height = 52) {
  const field = {
    measureLayout: (_frame: unknown, onSuccess: (...box: number[]) => void) =>
      onSuccess(0, y, 300, height),
  };
  jest
    .spyOn(TextInput.State, "currentlyFocusedInput")
    .mockReturnValue(field as unknown as ReturnType<typeof TextInput.State.currentlyFocusedInput>);
  // The sheet's visible frame, which the test renderer leaves empty.
  jest
    .spyOn(ScrollView.prototype, "getNativeScrollRef")
    .mockReturnValue({} as ReturnType<ScrollView["getNativeScrollRef"]>);
}

function Sheet() {
  return (
    <ConfirmationSheet
      confirmLabel="Usar en este pago"
      onConfirm={jest.fn()}
      onDismiss={jest.fn()}
      testID="invoice-data-sheet"
      title="Datos de facturación"
      tone="primary"
      visible
    >
      <FormField label="NIT o CI" testID="tax-id" />
    </ConfirmationSheet>
  );
}

// Item 4 (owner, 2026-12-04): the keyboard covered the fields of a sheet.
describe("a sheet with fields over the keyboard", () => {
  beforeEach(() => {
    // The mocked ScrollView's methods are shared jest.fn()s: start each test clean.
    jest.clearAllMocks();
    jest
      .spyOn(globalThis, "requestAnimationFrame")
      .mockImplementation((step: FrameRequestCallback) => {
        step(0);
        return 0;
      });
  });
  afterEach(() => jest.restoreAllMocks());

  it("scrolls a focused field hidden under the sheet's frame up into view, with room under it", async () => {
    const scrollTo = jest.spyOn(ScrollView.prototype, "scrollTo");
    const screen = await render(<Sheet />);
    const scroll = screen.getByTestId("invoice-data-sheet-scroll");
    await fireEvent(scroll, "layout", { nativeEvent: { layout: { height: 300, width: 390 } } });
    focusedFieldAt(280);

    await fireEvent(screen.getByLabelText("NIT o CI"), "focus");

    // 280 + 52 + 24 of room − the 300 pt frame.
    expect(scrollTo).toHaveBeenLastCalledWith({ animated: true, y: 56 });
  });

  it("scrolls back to a focused field above what shows, never past the top", async () => {
    const scrollTo = jest.spyOn(ScrollView.prototype, "scrollTo");
    const screen = await render(<Sheet />);
    const scroll = screen.getByTestId("invoice-data-sheet-scroll");
    await fireEvent(scroll, "layout", { nativeEvent: { layout: { height: 300, width: 390 } } });
    await fireEvent(scroll, "scroll", { nativeEvent: { contentOffset: { x: 0, y: 200 } } });
    focusedFieldAt(-100);

    await fireEvent(screen.getByLabelText("NIT o CI"), "focus");

    // 200 − 100 − 24 of room.
    expect(scrollTo).toHaveBeenLastCalledWith({ animated: true, y: 76 });
  });

  it("leaves a focused field that already shows where it is", async () => {
    const scrollTo = jest.spyOn(ScrollView.prototype, "scrollTo");
    const screen = await render(<Sheet />);
    await fireEvent(screen.getByTestId("invoice-data-sheet-scroll"), "layout", {
      nativeEvent: { layout: { height: 300, width: 390 } },
    });
    focusedFieldAt(100);

    await fireEvent(screen.getByLabelText("NIT o CI"), "focus");

    expect(scrollTo).not.toHaveBeenCalled();
  });
});

function Fields() {
  const [value, setValue] = useState<InvoiceChoice>({
    name: "",
    prefilled: false,
    taxId: "",
    wantsInvoice: true,
  });
  return <InvoiceDataFields onChange={setValue} prefilledNote="" value={value} />;
}

describe("the invoice fields' return key", () => {
  afterEach(() => jest.restoreAllMocks());

  it("goes from the NIT to the name, then closes the keyboard", async () => {
    const focus = jest.spyOn(TextInput.prototype, "focus");
    const screen = await render(<Fields />);
    const taxId = screen.getByLabelText("NIT o CI");
    const name = screen.getByLabelText("Nombre o razón social");
    expect(taxId).toHaveProp("returnKeyType", "next");
    expect(taxId).toHaveProp("submitBehavior", "submit");
    expect(name).toHaveProp("returnKeyType", "done");

    await fireEvent(taxId, "submitEditing");

    expect(focus).toHaveBeenCalledTimes(1);
  });
});
