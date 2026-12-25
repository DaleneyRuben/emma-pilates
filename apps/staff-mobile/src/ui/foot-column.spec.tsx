import { InsideTabBar, Screen } from "@pilates/mobile-core";
import { fireEvent, render } from "@testing-library/react-native";
import { createRef } from "react";
import {
  Dimensions,
  KeyboardAvoidingView,
  type ScrollView,
  StyleSheet,
  View,
  type ViewStyle,
} from "react-native";

import { CenteredCard } from "../assistant/assistant-layout";
import { ClippedFormScrollView, FootColumn, FootColumnScrollView } from "./foot-column";

const clearance = 132;

const flat = (element: { props: Record<string, unknown> }, prop: string): ViewStyle =>
  StyleSheet.flatten(element.props[prop] as ViewStyle) ?? {};

describe("A column that ends a tab screen around its scroll", () => {
  it("runs the column to the foot and pads only the scroll's content", async () => {
    const screen = await render(
      <InsideTabBar>
        <Screen>
          <FootColumn style={{ flex: 1 }} testID="column">
            <FootColumnScrollView
              contentContainerStyle={{ paddingBottom: 8 }}
              style={{ marginHorizontal: -16 }}
              testID="scroll"
            />
          </FootColumn>
        </Screen>
      </InsideTabBar>,
    );

    expect(flat(screen.getByTestId("column"), "style")).toEqual({
      flex: 1,
      marginBottom: -clearance,
    });
    expect(flat(screen.getByTestId("scroll"), "style")).toEqual({ marginHorizontal: -16 });
    expect(flat(screen.getByTestId("scroll"), "contentContainerStyle")).toEqual({
      paddingBottom: 8 + clearance,
    });
    expect(screen.getByTestId("scroll").props.scrollIndicatorInsets).toEqual({
      bottom: clearance,
    });
  });

  it("passes a ref through to the scroll view", async () => {
    const ref = createRef<ScrollView>();
    await render(
      <InsideTabBar>
        <Screen>
          <FootColumnScrollView ref={ref} />
        </Screen>
      </InsideTabBar>,
    );

    expect(ref.current).not.toBeNull();
  });

  it("runs a centred card to the foot only when asked", async () => {
    const screen = await render(
      <InsideTabBar>
        <Screen>
          <CenteredCard maxWidth={640}>
            <View />
          </CenteredCard>
          <CenteredCard maxWidth={640} reachesFoot>
            <View />
          </CenteredCard>
        </Screen>
      </InsideTabBar>,
    );

    const [plain, reaching] = screen.getAllByTestId("assistant-centered-card");
    expect(flat(plain!, "style").marginBottom).toBeUndefined();
    expect(flat(reaching!, "style")).toMatchObject({ flex: 1, marginBottom: -clearance });
  });

  it("runs a task's column through the foot its screen keeps", async () => {
    const screen = await render(
      <Screen>
        <FootColumn style={{ flex: 1 }} testID="column">
          <FootColumnScrollView contentContainerStyle={{ paddingBottom: 8 }} testID="scroll" />
        </FootColumn>
      </Screen>,
    );

    expect(flat(screen.getByTestId("column"), "style")).toEqual({ flex: 1, marginBottom: -16 });
    expect(flat(screen.getByTestId("scroll"), "contentContainerStyle")).toEqual({
      paddingBottom: 8 + 16,
    });
  });
});

// Pagos, Comentarios and Facturas beside their list on the iPad, and Caja: the
// clip under the band reaches the foot, so it cuts nothing above the bar.
describe("A clipped form", () => {
  it("runs its clip to the foot and pads the form's content", async () => {
    const screen = await render(
      <InsideTabBar>
        <Screen>
          <ClippedFormScrollView testID="form" />
        </Screen>
      </InsideTabBar>,
    );
    const form = screen.getByTestId("form");
    let clip = form.parent;
    while (
      clip !== null &&
      StyleSheet.flatten(clip.props.style as ViewStyle)?.overflow !== "hidden"
    ) {
      clip = clip.parent;
    }

    expect(flat(form, "style").marginBottom).toBeUndefined();
    expect(flat(screen.getByTestId("form-scroll"), "contentContainerStyle")).toMatchObject({
      paddingBottom: 24 + clearance,
    });
    expect(StyleSheet.flatten(clip?.props.style as ViewStyle)).toMatchObject({
      marginBottom: -clearance,
      overflow: "hidden",
    });
  });

  // Round 1.7.0: on a task the clip runs to the phone's bottom edge too, but
  // not over actions pinned there nor twice inside a column that reaches it.
  it.each([
    { contentBottom: 8 + 16, foot: "clip", margin: -16 },
    { contentBottom: 8 + 16, foot: "column", margin: undefined },
    { contentBottom: 8, foot: "pinned", margin: undefined },
  ] as const)("reaches a task's foot as its place asks: $foot", async (each) => {
    const screen = await render(
      <Screen>
        <ClippedFormScrollView
          contentContainerStyle={{ paddingBottom: 8 }}
          foot={each.foot}
          testID="form"
        />
      </Screen>,
    );
    const clip = screen.getByTestId("form").parent;

    expect(StyleSheet.flatten(clip?.props.style as ViewStyle).marginBottom).toBe(each.margin);
    expect(flat(screen.getByTestId("form-scroll"), "contentContainerStyle").paddingBottom).toBe(
      each.contentBottom,
    );
  });

  // Audit 5-09: measured from its parent's top, the keyboard seemed lower than
  // it is by the band's height, and the end of the form stayed behind it.
  it("measures the keyboard from where it stands in the window", async () => {
    const offsets: unknown[] = [];
    const draw = KeyboardAvoidingView.prototype.render;
    jest.spyOn(KeyboardAvoidingView.prototype, "render").mockImplementation(function (
      this: KeyboardAvoidingView,
    ) {
      offsets.push(this.props.keyboardVerticalOffset);
      return draw.call(this);
    });
    jest
      .spyOn(View.prototype, "measureInWindow")
      .mockImplementation((onMeasured) => onMeasured(0, 172, 390, 672));
    const screen = await render(<ClippedFormScrollView testID="form" />);

    await fireEvent(screen.getByTestId("form-clip"), "layout", {
      nativeEvent: { layout: { height: 672, width: 390, x: 0, y: 125 } },
    });

    expect(offsets.at(-1)).toBe(172);
    jest.restoreAllMocks();
  });
});

// Follow-up 374: no grey line at the edge of a tablet's column.
describe("The column's scroll bar", () => {
  afterEach(() => jest.restoreAllMocks());

  it.each([
    [390, true],
    [1280, false],
  ] as const)("at %i points wide shows: %s", async (width, shown) => {
    jest.spyOn(Dimensions, "get").mockReturnValue({ fontScale: 1, height: 800, scale: 2, width });
    const screen = await render(<FootColumnScrollView testID="scroll" />);

    expect(screen.getByTestId("scroll").props["showsVerticalScrollIndicator"]).toBe(shown);
  });
});
