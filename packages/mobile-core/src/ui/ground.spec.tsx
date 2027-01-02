import { render } from "@testing-library/react-native";
import { Animated, Dimensions, StyleSheet } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import { Ground } from "./ground";
import { WideScreens } from "./tablet-layout";

const plankStyle = async (scrollY?: Animated.Value) => {
  const screen = await render(<Ground decoration="plank" scrollY={scrollY} />);
  return StyleSheet.flatten(
    screen.getByTestId("ground-decoration-plank", { includeHiddenElements: true }).props.style,
  );
};

// Device round of PR #489: Perfil crashed while it loaded. Animated turns
// `transform: undefined` into null, and React Native reads it as a list.
describe("the ground's plank", () => {
  it("has no transform on a screen that does not scroll", async () => {
    expect(await plankStyle()).not.toHaveProperty("transform");
  });

  it("moves up with the list", async () => {
    expect(await plankStyle(new Animated.Value(30))).toMatchObject({
      transform: [{ translateY: -30 }],
    });
  });

  // STB-023: on an Android phone its legs touched «Instructora · Centro, Equipetrol, Urubó».
  it.each([
    { inset: 24, phone: "a phone with a low status bar", room: 113, size: "smaller" },
    { inset: 59, phone: "an iPhone", room: 148, size: "whole" },
  ])("ends over the line under her name on $phone, $size", async ({ inset, room, size }) => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ fontScale: 1, height: 914, scale: 2.625, width: 411 });
    const screen = await render(
      <SafeAreaInsetsContext.Provider value={{ bottom: 0, left: 0, right: 0, top: inset }}>
        <Ground decoration="plank" />
      </SafeAreaInsetsContext.Provider>,
    );
    const { height, top, width } = StyleSheet.flatten(
      screen.getByTestId("ground-decoration-plank", { includeHiddenElements: true }).props.style,
    );

    expect(top + height).toBeLessThanOrEqual(room + 0.01);
    if (size === "whole") expect(width).toBe(128);
    else expect(width).toBeLessThan(128);
    jest.restoreAllMocks();
  });

  // C18 on an iPad: its foot crossed the arrow of «Evaluación nutricional».
  it("ends over the first row on the Client's tablet, and keeps the team's size", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ fontScale: 1, height: 1194, scale: 2, width: 834 });
    const team = await plankStyle();
    expect(team.width).toBeCloseTo(166.4);

    const screen = await render(
      <WideScreens>
        <SafeAreaInsetsContext.Provider value={{ bottom: 20, left: 0, right: 0, top: 24 }}>
          <Ground decoration="plank" />
        </SafeAreaInsetsContext.Provider>
      </WideScreens>,
    );
    const { height, top } = StyleSheet.flatten(
      screen.getByTestId("ground-decoration-plank", { includeHiddenElements: true }).props.style,
    );
    expect(top + height).toBeCloseTo(134);
    jest.restoreAllMocks();
  });
});
