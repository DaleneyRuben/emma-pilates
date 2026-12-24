import { fireEvent, render } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { OutlinedButton } from "./outlined-button";

// BUG7 (iPhone, «Confirmar rechazo»): Fabric aborted with «Attempt to unmount
// a view which has a different index» when busy ended. The label's wrapper
// could flatten into the button as its opacity came back while the spinner
// unmounted, so the button's children never change shape now.
describe("ButtonLabel", () => {
  it("keeps the label wrapper and the spinner mounted when busy ends", async () => {
    const screen = await render(
      <OutlinedButton busy label="Confirmar rechazo" onPress={jest.fn()} />,
    );
    expect(screen.getByTestId("button-label")).toHaveProp("collapsable", false);
    expect(screen.getByTestId("button-spinner")).toHaveProp("animating", true);

    await screen.rerender(<OutlinedButton label="Confirmar rechazo" onPress={jest.fn()} />);

    expect(screen.getByTestId("button-label")).toHaveProp("collapsable", false);
    expect(screen.getByTestId("button-spinner-idle")).toHaveProp("animating", false);
    expect(screen.queryByTestId("button-spinner")).toBeNull();
  });

  // Audit 1-20 (C04y): the spinner used to replace the words.
  it("keeps the words in their own box beside the spinner", async () => {
    const screen = await render(<OutlinedButton label="Reservar esta clase" onPress={jest.fn()} />);
    await fireEvent(screen.getByTestId("button-label"), "layout", {
      nativeEvent: { layout: { height: 20, width: 300, x: 0, y: 0 } },
    });
    await fireEvent(screen.getByText("Reservar esta clase"), "textLayout", {
      nativeEvent: { lines: [{ width: 160 }] },
    });
    const idle = StyleSheet.flatten(screen.getByTestId("button-label").props.style);

    await screen.rerender(<OutlinedButton busy label="Reservar esta clase" onPress={jest.fn()} />);

    expect(StyleSheet.flatten(screen.getByTestId("button-label").props.style)).toEqual(idle);
    expect(screen.getByText("Reservar esta clase")).toHaveStyle({
      transform: [{ translateX: 12 }, { scale: 1 }],
    });
    expect(screen.getByTestId("button-spinner-place")).toHaveStyle({
      left: 56,
      opacity: 1,
    });
    expect(screen.getByTestId("button-spinner-place")).toHaveProp("collapsable", false);
  });

  it("hides the spinner until the words are measured", async () => {
    const screen = await render(<OutlinedButton busy label="Enviar" onPress={jest.fn()} />);
    expect(screen.getByTestId("button-spinner-place")).toHaveStyle({ opacity: 0 });
    expect(screen.getByText("Enviar")).not.toHaveStyle({ transform: expect.anything() });
  });

  it("gives the icon's place to the spinner", async () => {
    const screen = await render(
      <OutlinedButton busy icon="upload" label="Enviar" onPress={jest.fn()} />,
    );
    expect(screen.getByTestId("button-icon-upload", { includeHiddenElements: true })).toHaveStyle({
      opacity: 0,
    });
    expect(screen.getByText("Enviar")).toBeOnTheScreen();
    // BUG7: the icon and the spinner share a view that is never flattened.
    expect(screen.getByTestId("button-icon-place")).toHaveProp("collapsable", false);
    // 20 over an 18 pt icon.
    expect(screen.getByTestId("button-spinner-place")).toHaveStyle({ left: -1 });
  });
});
