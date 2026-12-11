import { render } from "@testing-library/react-native";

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
    expect(screen.getByTestId("button-label-hidden")).toHaveProp("collapsable", false);
    expect(screen.getByTestId("button-spinner")).toHaveProp("animating", true);

    await screen.rerender(<OutlinedButton label="Confirmar rechazo" onPress={jest.fn()} />);

    expect(screen.getByTestId("button-label")).toHaveProp("collapsable", false);
    expect(screen.getByTestId("button-spinner-idle")).toHaveProp("animating", false);
    expect(screen.queryByTestId("button-spinner")).toBeNull();
  });
});
