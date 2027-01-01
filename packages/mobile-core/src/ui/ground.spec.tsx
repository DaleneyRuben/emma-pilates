import { render } from "@testing-library/react-native";
import { Animated, StyleSheet } from "react-native";

import { Ground } from "./ground";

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
});
