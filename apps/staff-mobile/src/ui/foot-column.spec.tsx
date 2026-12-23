import { InsideTabBar, Screen } from "@pilates/mobile-core";
import { render } from "@testing-library/react-native";
import { createRef } from "react";
import { type ScrollView, StyleSheet, View, type ViewStyle } from "react-native";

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
});
