import { cleanup, fireEvent, render } from "@testing-library/react-native";

import { StyleSheet } from "react-native";

import { PushPermissionSheet } from "./push-permission-sheet";

const hidden = { includeHiddenElements: true };

// Walkthrough n.º 16: each app gives the sheet its own title and text; the
// staff copy stays the default until the staff walkthrough proposes one.
describe("PushPermissionSheet", () => {
  afterEach(async () => {
    await cleanup();
  });

  it("keeps «¿Te avisamos?» as the default title", async () => {
    const screen = await render(
      <PushPermissionSheet onAccept={jest.fn()} onDecline={jest.fn()} reason="Texto" visible />,
    );

    expect(screen.getByText("¿Te avisamos?")).toBeOnTheScreen();
    expect(screen.getByText("Texto")).toBeOnTheScreen();
  });

  it("takes the app's own title and draws the bell on its lead disc", async () => {
    const screen = await render(
      <PushPermissionSheet
        onAccept={jest.fn()}
        onDecline={jest.fn()}
        reason="Te avisamos antes de cada clase."
        title="No te pierdas ninguna clase"
        visible
      />,
    );

    expect(screen.getByRole("header", { name: "No te pierdas ninguna clase" })).toHaveStyle({
      fontFamily: "Lora_500Medium",
      fontSize: 22,
      textAlign: "center",
    });
    expect(screen.getByText("Te avisamos antes de cada clase.")).toHaveStyle({
      color: "#93615D",
      textAlign: "center",
    });
    expect(screen.getByTestId("push-permission-sheet")).toHaveStyle({
      backgroundColor: "#FFFBFB",
      borderTopLeftRadius: 28,
    });
    // Audit CA-15, CE-6 (CP, C11n, E-A11): a 56 pt rosa 100 disc without a
    // rule, a 28 pt bell.
    const disc = screen.getByTestId("push-permission-disc");
    expect(disc).toHaveStyle({
      backgroundColor: "#F9E7DF",
      borderRadius: 28,
      height: 56,
      width: 56,
    });
    expect(StyleSheet.flatten(disc.props.style).borderWidth).toBeUndefined();
    const bell = screen.getByTestId("glyph-bell", hidden);
    expect(bell).toHaveProp("stroke", "#93615D");
    expect(bell).toHaveProp("width", 28);
    // Audit CC-05, CE-6: the boards' 40×4 rosa 300 grabber, radius 2.
    expect(screen.getByTestId("sheet-grabber")).toHaveStyle({
      backgroundColor: "#DAB9AB",
      borderRadius: 2,
      height: 4,
      width: 40,
    });
  });

  it("answers through stable test ids for the Maestro subflows", async () => {
    const onAccept = jest.fn();
    const onDecline = jest.fn();
    const screen = await render(
      <PushPermissionSheet onAccept={onAccept} onDecline={onDecline} reason="Texto" visible />,
    );

    await fireEvent.press(screen.getByTestId("push-permission-decline"));
    await fireEvent.press(screen.getByTestId("push-permission-accept"));

    expect(onDecline).toHaveBeenCalledTimes(1);
    expect(onAccept).toHaveBeenCalledTimes(1);
  });
});
