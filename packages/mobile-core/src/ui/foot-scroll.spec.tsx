import { render } from "@testing-library/react-native";
import { createRef } from "react";
import { ScrollView, StyleSheet, View, type ViewStyle } from "react-native";

import { FootFlatList, FootScrollView, FootSectionList } from "./foot-scroll";
import { InsideTabBar, Screen } from "./screen";

const clearance = 132;

const flat = (element: { props: Record<string, unknown> }, prop: string): ViewStyle =>
  StyleSheet.flatten(element.props[prop] as ViewStyle) ?? {};

// A screen renders its scroll view in the same component as the Screen, above
// the Screen's context: these read it from inside.
describe("Foot scroll views on a tab screen", () => {
  it("run a scroll view, a list and a section list to the foot", async () => {
    const screen = await render(
      <InsideTabBar>
        <Screen>
          <FootScrollView contentContainerStyle={{ paddingBottom: 8 }} testID="scroll" />
          <FootFlatList data={["a"]} renderItem={() => <View />} testID="list" />
          <FootSectionList
            renderItem={() => <View />}
            sections={[{ data: ["a"], title: "Hoy" }]}
            style={{ flex: 1 }}
            testID="sections"
          />
        </Screen>
      </InsideTabBar>,
    );

    expect(flat(screen.getByTestId("scroll"), "style")).toMatchObject({
      marginBottom: -clearance,
    });
    expect(flat(screen.getByTestId("scroll"), "contentContainerStyle")).toMatchObject({
      paddingBottom: 8 + clearance,
    });
    expect(flat(screen.getByTestId("list"), "contentContainerStyle")).toMatchObject({
      paddingBottom: clearance,
    });
    expect(flat(screen.getByTestId("sections"), "style")).toMatchObject({
      flex: 1,
      marginBottom: -clearance,
    });
  });

  it("pass a ref through to the scroll view", async () => {
    const ref = createRef<ScrollView>();
    await render(
      <InsideTabBar>
        <Screen>
          <FootScrollView ref={ref} />
        </Screen>
      </InsideTabBar>,
    );

    expect(ref.current).not.toBeNull();
  });

  it("leave a task screen's scroll view as it was", async () => {
    const screen = await render(
      <Screen>
        <FootScrollView contentContainerStyle={{ paddingBottom: 8 }} testID="scroll" />
      </Screen>,
    );

    expect(flat(screen.getByTestId("scroll"), "style").marginBottom).toBeUndefined();
    expect(flat(screen.getByTestId("scroll"), "contentContainerStyle")).toEqual({
      paddingBottom: 8,
    });
  });
});
