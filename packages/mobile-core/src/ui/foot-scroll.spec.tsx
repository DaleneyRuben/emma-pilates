import { render } from "@testing-library/react-native";
import { createRef } from "react";
import { Dimensions, type ScrollView, StyleSheet, type ViewStyle } from "react-native";

import { bolivia } from "../account/phone-number";
import { CountryPicker } from "./country-picker";
import { FootScrollView } from "./foot-scroll";
import { FormScrollView } from "./form-scroll-view";
import { KeyboardSheetScroll } from "./keyboard-sheet";
import { BandScrollView, InsideTabBar, Screen } from "./screen";
import { FadeScrollView } from "./scroll-fade";
import { ZoomableView } from "./zoomable-view";

const clearance = 132;

const flat = (element: { props: Record<string, unknown> }, prop: string): ViewStyle =>
  StyleSheet.flatten(element.props[prop] as ViewStyle) ?? {};

// A screen renders its scroll view in the same component as the Screen, above
// the Screen's context: these read it from inside.
describe("Foot scroll views on a tab screen", () => {
  it("run a scroll view to the foot", async () => {
    const screen = await render(
      <InsideTabBar>
        <Screen>
          <FootScrollView contentContainerStyle={{ paddingBottom: 8 }} testID="scroll" />
        </Screen>
      </InsideTabBar>,
    );

    expect(flat(screen.getByTestId("scroll"), "style")).toMatchObject({
      marginBottom: -clearance,
    });
    expect(flat(screen.getByTestId("scroll"), "contentContainerStyle")).toMatchObject({
      paddingBottom: 8 + clearance,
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

  it("run a task's scroll view through the foot its screen keeps", async () => {
    const screen = await render(
      <Screen>
        <FootScrollView contentContainerStyle={{ paddingBottom: 8 }} testID="scroll" />
      </Screen>,
    );

    expect(flat(screen.getByTestId("scroll"), "style").marginBottom).toBe(-16);
    expect(flat(screen.getByTestId("scroll"), "contentContainerStyle")).toEqual({
      paddingBottom: 8 + 16,
    });
  });
});

// Follow-up 374: on a lying Android tablet the bar was a grey line between the two columns.
describe("The scroll bar", () => {
  afterEach(() => jest.restoreAllMocks());

  it.each([
    [390, true],
    [767, true],
    [768, false],
    [1280, false],
  ] as const)("at %i points wide shows: %s", async (width, shown) => {
    jest.spyOn(Dimensions, "get").mockReturnValue({ fontScale: 1, height: 800, scale: 2, width });
    const screen = await render(
      <Screen>
        <FootScrollView testID="foot" />
        <FadeScrollView testID="fade" />
        <BandScrollView testID="band" />
        <FormScrollView testID="form" />
        <KeyboardSheetScroll testID="sheet" />
        <ZoomableView scroll={{ contentContainerStyle: {}, testID: "zoom" }} testID="zoomable">
          {null}
        </ZoomableView>
      </Screen>,
    );

    for (const id of ["foot", "fade", "band", "form-scroll", "sheet", "zoom"]) {
      expect(screen.getByTestId(id).props["showsVerticalScrollIndicator"]).toBe(shown);
    }
  });

  it("is off in a tablet's list of countries too", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ fontScale: 1, height: 800, scale: 2, width: 1280 });
    const screen = await render(
      <CountryPicker onClose={jest.fn()} onPick={jest.fn()} selected={bolivia} visible />,
    );

    expect(screen.getByTestId("country-list").props["showsVerticalScrollIndicator"]).toBe(false);
  });
});
