import { fireEvent, render, within } from "@testing-library/react-native";
import { Pressable, StyleSheet } from "react-native";

import { Text } from "./text";
import { SwipeToRemove, useRemoveAction } from "./swipe-to-remove";

// Walkthrough n.º 10 (C19c, E-F15): a swipe to the left shows «Borrar»;
// VoiceOver and TalkBack reach the same action from the row.
describe("SwipeToRemove", () => {
  it("removes the row from its «Borrar» button", async () => {
    const onRemove = jest.fn();
    const screen = await render(
      <SwipeToRemove onRemove={onRemove} testID="row">
        <Text variant="cuerpo">Pago confirmado</Text>
      </SwipeToRemove>,
    );

    await fireEvent.press(
      screen.getByRole("button", { name: "Borrar", includeHiddenElements: true }),
    );

    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it("offers «Borrar» as an accessibility action", async () => {
    const onRemove = jest.fn();
    const screen = await render(
      <SwipeToRemove onRemove={onRemove} testID="row">
        <Text variant="cuerpo">Pago confirmado</Text>
      </SwipeToRemove>,
    );
    const row = screen.getByTestId("row");

    expect(row.props.accessibilityActions).toEqual([{ name: "remove", label: "Borrar" }]);
    await fireEvent(row, "accessibilityAction", { nativeEvent: { actionName: "remove" } });

    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  // The frame is no screen reader element: the focusable row inside it must
  // carry «Borrar» itself for VoiceOver and TalkBack to offer it.
  it("hands «Borrar» to the focusable row inside it", async () => {
    const onRemove = jest.fn();
    function Row() {
      return (
        <Pressable accessibilityLabel="Pago confirmado" onPress={jest.fn()} {...useRemoveAction()}>
          <Text variant="cuerpo">Pago confirmado</Text>
        </Pressable>
      );
    }
    const screen = await render(
      <SwipeToRemove onRemove={onRemove}>
        <Row />
      </SwipeToRemove>,
    );
    const row = screen.getByLabelText("Pago confirmado");

    expect(row.props.accessibilityActions).toEqual([{ name: "remove", label: "Borrar" }]);
    await fireEvent(row, "accessibilityAction", { nativeEvent: { actionName: "remove" } });

    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it("gives Maestro an id for «Borrar»", async () => {
    const screen = await render(
      <SwipeToRemove onRemove={jest.fn()} testID="row">
        <Text variant="cuerpo">Pago confirmado</Text>
      </SwipeToRemove>,
    );

    expect(screen.getByTestId("row-remove", { includeHiddenElements: true })).toBeTruthy();
  });

  it("offers no action to a row outside a swipe", async () => {
    function Row() {
      return (
        <Pressable accessibilityLabel="Pago confirmado" onPress={jest.fn()} {...useRemoveAction()}>
          <Text variant="cuerpo">Pago confirmado</Text>
        </Pressable>
      );
    }
    const screen = await render(<Row />);

    expect(screen.getByLabelText("Pago confirmado").props.accessibilityActions).toBeUndefined();
  });

  // C19c / E-F15 (audits CH-20, SE-12): the revealed action is rosa 50 with a
  // 200 rule on its left, its trash glyph and «Borrar» in Destructivo.
  // 1.7.0 C19c: the action and the row sit on Marfil, flat like the list.
  it("draws «Borrar» in Destructivo on Marfil", async () => {
    const screen = await render(
      <SwipeToRemove onRemove={jest.fn()} testID="row">
        <Text variant="cuerpo">Pago confirmado</Text>
      </SwipeToRemove>,
    );
    const action = screen.getByTestId("row-remove", { includeHiddenElements: true });

    expect(action).toHaveStyle({
      backgroundColor: "#FAF7F2",
      borderLeftColor: "#DABDB8",
      borderLeftWidth: 1,
      width: 96,
    });
    // C19, 19T: at rest the row lets the ground show, so the rose behind it
    // is never cut; the Marfil and «Borrar» come with the swipe.
    expect(StyleSheet.flatten(screen.getByTestId("row-content").props.style)).not.toHaveProperty(
      "backgroundColor",
    );
    expect(screen.getByTestId("row-backdrop", { includeHiddenElements: true })).toHaveStyle({
      backgroundColor: "#FAF7F2",
      opacity: 0,
    });
    expect(screen.getByTestId("row-under", { includeHiddenElements: true })).toHaveStyle({
      opacity: 0,
    });
    const glyph = within(action).getByTestId("glyph-trash", { includeHiddenElements: true });
    expect(glyph).toHaveProp("stroke", "#A04640");
    expect(glyph).toHaveProp("width", 20);
    expect(within(action).getByText("Borrar", { includeHiddenElements: true })).toHaveStyle({
      color: "#A04640",
      fontSize: 14,
    });
  });
});
