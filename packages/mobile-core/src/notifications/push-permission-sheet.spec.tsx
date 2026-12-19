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
      fontFamily: "CrimsonPro_600SemiBold",
      fontSize: 24,
      textAlign: "center",
    });
    expect(screen.getByText("Te avisamos antes de cada clase.")).toHaveStyle({
      color: "#4A4A4A",
      textAlign: "center",
    });
    expect(screen.getByTestId("push-permission-sheet")).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderTopLeftRadius: 28,
    });
    // Audit CA-15, CE-6 (CP, C11n, E-A11): a 56 pt rosa 100 disc without a
    // rule, a 28 pt bell.
    const disc = screen.getByTestId("push-permission-disc");
    expect(disc).toHaveStyle({
      backgroundColor: "#EFE1DD",
      borderRadius: 28,
      height: 56,
      width: 56,
    });
    expect(StyleSheet.flatten(disc.props.style).borderWidth).toBeUndefined();
    const bell = screen.getByTestId("glyph-bell", hidden);
    expect(bell).toHaveProp("stroke", "#4A4A4A");
    expect(bell).toHaveProp("width", 28);
    // Design principles §6: the boards' 36×5 rosa 300 grabber, radius 3.
    expect(screen.getByTestId("sheet-grabber")).toHaveStyle({
      backgroundColor: "#D8C9BB",
      borderRadius: 3,
      height: 5,
      width: 36,
    });
  });

  // Design principles §2: the X declines, and keeps the Maestro test id.
  it("declines from the X, which carries the Maestro subflows' test id", async () => {
    const onAccept = jest.fn();
    const onDecline = jest.fn();
    const screen = await render(
      <PushPermissionSheet onAccept={onAccept} onDecline={onDecline} reason="Texto" visible />,
    );

    expect(screen.queryByText("Ahora no")).toBeNull();
    const close = screen.getByTestId("push-permission-decline");
    expect(close).toBe(screen.getByRole("button", { name: "Cerrar" }));
    await fireEvent.press(close);
    await fireEvent.press(screen.getByTestId("sheet-scrim"));
    await fireEvent.press(screen.getByTestId("push-permission-accept"));

    expect(onDecline).toHaveBeenCalledTimes(2);
    expect(onAccept).toHaveBeenCalledTimes(1);
  });
});
