import { render } from "@testing-library/react-native";
import type { ReactNode } from "react";
import { FlatList, ScrollView, StyleSheet, View, type ViewStyle } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import { FormScrollView } from "./form-scroll-view";
import { BandScrollView, InsideTabBar, Screen, useFootScroll } from "./screen";

// The floating bar's room at a tab screen's foot with no bottom safe area.
const clearance = 132;

const flat = (element: { props: Record<string, unknown> }, prop: string): ViewStyle =>
  StyleSheet.flatten(element.props[prop] as ViewStyle) ?? {};

// A phone whose bottom edge takes 34 pt, as an iPhone 16 Pro.
const Phone = ({ children }: { children: ReactNode }) => (
  <SafeAreaInsetsContext.Provider value={{ bottom: 34, left: 0, right: 0, top: 59 }}>
    {children}
  </SafeAreaInsetsContext.Provider>
);

function FootScroll({
  contentContainerStyle,
  style,
}: {
  contentContainerStyle?: object;
  style?: object;
}) {
  const foot = useFootScroll({ contentContainerStyle, style });
  return (
    <ScrollView {...foot} testID="scroll">
      <View />
    </ScrollView>
  );
}

function FootList() {
  const foot = useFootScroll({ contentContainerStyle: { gap: 8 } });
  return <FlatList {...foot} data={["a"]} renderItem={() => <View />} testID="list" />;
}

// Every tab screen but Inicio stopped its content above the floating bar with
// a hard cut and an empty band: the screen kept the bar's room as padding, so
// its scroll view ended there. The scroll runs to the screen's foot, under the
// fade and the capsule, and its content still ends with the bar's room.
describe("useFootScroll", () => {
  it("runs a tab screen's scroll view to the foot and keeps the room in its content", async () => {
    const screen = await render(
      <InsideTabBar>
        <Screen>
          <FootScroll contentContainerStyle={{ paddingBottom: 24 }} style={{ flex: 1 }} />
        </Screen>
      </InsideTabBar>,
    );
    const scroll = screen.getByTestId("scroll");

    expect(flat(scroll, "style")).toMatchObject({ flex: 1, marginBottom: -clearance });
    expect(flat(scroll, "contentContainerStyle")).toMatchObject({
      paddingBottom: 24 + clearance,
    });
    expect(scroll.props.scrollIndicatorInsets).toEqual({ bottom: clearance });
  });

  it("reaches through the screen's own bottom padding too", async () => {
    const screen = await render(
      <InsideTabBar>
        <Screen style={{ paddingBottom: 24 }}>
          <FootScroll />
        </Screen>
      </InsideTabBar>,
    );
    const scroll = screen.getByTestId("scroll");

    expect(flat(scroll, "style")).toMatchObject({ marginBottom: -(clearance + 24) });
    expect(flat(scroll, "contentContainerStyle")).toMatchObject({
      paddingBottom: clearance + 24,
    });
  });

  it("counts the content's padding shorthand", async () => {
    const screen = await render(
      <InsideTabBar>
        <Screen>
          <FootScroll contentContainerStyle={{ padding: 20 }} />
        </Screen>
      </InsideTabBar>,
    );

    expect(flat(screen.getByTestId("scroll"), "contentContainerStyle")).toMatchObject({
      padding: 20,
      paddingBottom: 20 + clearance,
    });
  });

  it("works for a list", async () => {
    const screen = await render(
      <InsideTabBar>
        <Screen>
          <FootList />
        </Screen>
      </InsideTabBar>,
    );
    const list = screen.getByTestId("list");

    expect(flat(list, "style")).toMatchObject({ marginBottom: -clearance });
    expect(flat(list, "contentContainerStyle")).toMatchObject({ gap: 8, paddingBottom: clearance });
  });

  // Round 1.7.0: «Elegir otro plan» was cut by a straight line over an empty
  // strip on Pago por transferencia. No bar floats over a task, but its screen
  // keeps the phone's bottom edge and its own padding.
  it("runs a task's scroll view through the phone's bottom edge", async () => {
    const screen = await render(
      <Phone>
        <Screen>
          <FootScroll contentContainerStyle={{ paddingBottom: 24 }} style={{ flex: 1 }} />
        </Screen>
      </Phone>,
    );
    const scroll = screen.getByTestId("scroll");

    expect(flat(scroll, "style")).toMatchObject({ flex: 1, marginBottom: -50 });
    expect(flat(scroll, "contentContainerStyle")).toMatchObject({ paddingBottom: 24 + 50 });
    expect(scroll.props.scrollIndicatorInsets).toEqual({ bottom: 50 });
  });

  it("leaves a scroll view alone where a footer panel owns the foot", async () => {
    const screen = await render(
      <Phone>
        <Screen edges={["top", "left", "right"]} style={{ paddingBottom: 0 }}>
          <FootScroll contentContainerStyle={{ paddingBottom: 24 }} />
        </Screen>
      </Phone>,
    );
    const scroll = screen.getByTestId("scroll");

    expect(flat(scroll, "style").marginBottom).toBeUndefined();
    expect(flat(scroll, "contentContainerStyle")).toEqual({ paddingBottom: 24 });
    expect(scroll.props.scrollIndicatorInsets).toBeUndefined();
  });

  it("reaches the foot from a screen nested in a task", async () => {
    const screen = await render(
      <Phone>
        <Screen>
          <Screen>
            <FootScroll />
          </Screen>
        </Screen>
      </Phone>,
    );

    expect(flat(screen.getByTestId("scroll"), "style")).toMatchObject({
      marginBottom: -(50 + 16),
    });
  });

  // The iPad's client file beside the search: the nested screen sits inside
  // its parent's room, so its scroll reaches through both paddings.
  it("reaches the outer foot from a screen nested in a tab screen", async () => {
    const screen = await render(
      <InsideTabBar>
        <Screen>
          <Screen>
            <FootScroll />
          </Screen>
        </Screen>
      </InsideTabBar>,
    );
    const scroll = screen.getByTestId("scroll");

    expect(flat(scroll, "style")).toMatchObject({ marginBottom: -(clearance + 16) });
    expect(flat(scroll, "contentContainerStyle")).toMatchObject({
      paddingBottom: clearance + 16,
    });
  });
});

describe("Scroll views that reach the foot by themselves", () => {
  it("runs Inicio's band scroll to the foot", async () => {
    const screen = await render(
      <InsideTabBar>
        <Screen>
          <BandScrollView contentContainerStyle={{ paddingBottom: 8 }} testID="band" />
        </Screen>
      </InsideTabBar>,
    );
    const band = screen.getByTestId("band");

    expect(flat(band, "style")).toMatchObject({ marginBottom: -clearance });
    expect(flat(band, "contentContainerStyle")).toMatchObject({ paddingBottom: 8 + clearance });
  });

  it("runs a form with no footer to the foot, and keeps a form with one as it was", async () => {
    const screen = await render(
      <InsideTabBar>
        <Screen>
          <FormScrollView contentContainerStyle={{ paddingBottom: 8 }} testID="open" />
          <FormScrollView
            contentContainerStyle={{ paddingBottom: 8 }}
            footer={<View />}
            testID="footed"
          />
        </Screen>
      </InsideTabBar>,
    );

    expect(flat(screen.getByTestId("open"), "style")).toMatchObject({
      marginBottom: -clearance,
    });
    expect(flat(screen.getByTestId("open-scroll"), "contentContainerStyle")).toMatchObject({
      paddingBottom: 8 + clearance,
    });
    expect(flat(screen.getByTestId("footed"), "style").marginBottom).toBeUndefined();
    expect(flat(screen.getByTestId("footed-scroll"), "contentContainerStyle")).toEqual({
      paddingBottom: 8,
    });
  });
});
