import { fireEvent, render } from "@testing-library/react-native";

import { CardActionRow, cardWithActionRow } from "./card-action-row";
import { textVariants } from "./type-scale";

// Follow-up 226 §1: under a card's content, an Arena hairline and then the
// action as a right-aligned text button; the card's bottom padding drops to 4.
describe("CardActionRow", () => {
  it("puts a right-aligned 44 pt text button under an Arena hairline", async () => {
    const onPress = jest.fn();
    const screen = await render(
      <CardActionRow label="Reprogramar" onPress={onPress} testID="reschedule" />,
    );

    const button = screen.getByTestId("reschedule");
    expect(button).toHaveStyle({ minHeight: 44, paddingHorizontal: 12 });
    expect(button.parent).toHaveStyle({
      borderTopColor: "#F9E7DF",
      borderTopWidth: 1,
      flexDirection: "row",
      justifyContent: "flex-end",
    });
    expect(screen.getByText("Reprogramar")).toHaveStyle({
      ...textVariants.enlace,
      color: "#93615D",
    });
    await fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("draws «Cancelar reserva» in the one ink: an error is said in words", async () => {
    const screen = await render(<CardActionRow label="Cancelar reserva" onPress={jest.fn()} />);

    expect(screen.getByText("Cancelar reserva")).toHaveStyle({ color: "#93615D" });
  });

  it("gives the card a bottom padding of 4", () => {
    expect(cardWithActionRow).toEqual({ paddingBottom: 4 });
  });

  // E-R07: «Cambiar de clase» and «Cancelar» side by side on the right.
  it("puts a second action before the first, both right-aligned", async () => {
    const onChange = jest.fn();
    const onCancel = jest.fn();
    const screen = await render(
      <CardActionRow
        label="Cancelar"
        onPress={onCancel}
        secondary={{ label: "Cambiar de clase", onPress: onChange, testID: "change" }}
        testID="cancel"
      />,
    );

    const cancel = screen.getByTestId("cancel");
    const change = screen.getByTestId("change");
    expect(change.parent).toBe(cancel.parent);
    expect(cancel.parent?.children.indexOf(change)).toBeLessThan(
      cancel.parent!.children.indexOf(cancel),
    );
    expect(change).toHaveStyle({ minHeight: 44, paddingHorizontal: 12 });
    await fireEvent.press(change);
    await fireEvent.press(cancel);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  // Tester NEW-A: a long disabled reason wraps inside the card, beside the
  // main action, instead of running out of it on the left. Tester NEW-F: the
  // short main action keeps its width, so «Cancelar» never breaks mid-word.
  it("lets only the second action shrink and wrap within the card", async () => {
    const screen = await render(
      <CardActionRow
        label="Cancelar"
        onPress={jest.fn()}
        secondary={{
          disabled: true,
          disabledReason: "Cambiar de clase · desde 2 h 30 antes",
          label: "Cambiar de clase",
          onPress: jest.fn(),
          testID: "change",
        }}
        testID="cancel"
      />,
    );

    expect(screen.getByTestId("change")).toHaveStyle({ flexShrink: 1 });
    expect(screen.getByTestId("cancel")).toHaveStyle({ flexShrink: 0 });
    expect(screen.getByText("Cambiar de clase · desde 2 h 30 antes")).toHaveStyle({
      textAlign: "right",
    });
  });

  it("lets a lone action shrink and wrap within the card", async () => {
    const screen = await render(
      <CardActionRow label="Ver factura" onPress={jest.fn()} testID="view" />,
    );

    expect(screen.getByTestId("view")).toHaveStyle({ flexShrink: 1 });
  });
});
