import { render } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { InsideTabBar, Screen, TabRoot } from "./screen";

// The safe-area view hands its host an edge → mode map; the edges in force are
// the ones not switched off.
const edgesOf = (element: { props: { edges?: Record<string, string> } }) =>
  Object.entries(element.props.edges ?? {})
    .filter(([, mode]) => mode !== "off")
    .map(([edge]) => edge);

// FIX-023: inside the tabs the tab bar already covers the bottom safe area, so a
// screen that also kept the bottom edge and its padding ended about 40 pt above
// the bar on both apps.
describe("Screen inside the tab bar (FIX-023)", () => {
  it("keeps every safe-area edge and the padding outside the tabs", async () => {
    const screen = await render(<Screen testID="app-screen" />);

    expect(edgesOf(screen.getByTestId("app-screen"))).toEqual(["top", "right", "bottom", "left"]);
    expect(screen.getByTestId("app-screen")).toHaveStyle({ padding: 16 });
  });

  // Redesign: the floating tab bar lies over the screen's ground, so a tab
  // screen drops the bottom edge and keeps room for the capsule instead.
  it("drops the bottom edge and keeps room for the floating bar inside the tabs", async () => {
    const screen = await render(
      <InsideTabBar>
        <Screen testID="app-screen" />
      </InsideTabBar>,
    );

    expect(edgesOf(screen.getByTestId("app-screen"))).toEqual(["top", "right", "left"]);
    expect(screen.getByTestId("app-screen")).toHaveStyle({ paddingBottom: 22 + 68 + 42 });
  });

  it("adds the bar's room to a tab screen's own bottom padding, even zero", async () => {
    const screen = await render(
      <InsideTabBar>
        <Screen style={{ paddingBottom: 0 }} testID="zero" />
        <Screen style={{ paddingBottom: 24 }} testID="own" />
      </InsideTabBar>,
    );

    expect(screen.getByTestId("zero")).toHaveStyle({ paddingBottom: 132 });
    expect(screen.getByTestId("own")).toHaveStyle({ paddingBottom: 156 });
  });

  it("lets a screen choose its own edges", async () => {
    const screen = await render(
      <InsideTabBar>
        <Screen edges={["top"]} testID="app-screen" />
      </InsideTabBar>,
    );

    expect(edgesOf(screen.getByTestId("app-screen"))).toEqual(["top"]);
  });
});

// Boards 03T, E-D04T, E-D31T: one ground runs behind the list and the detail.
// A nested screen that painted its own cut the rosa off with a hard edge.
describe("Screen beside its list on a tablet", () => {
  it("lets its parent's ground show through", async () => {
    const screen = await render(
      <Screen testID="list-screen">
        <Screen testID="detail-screen" />
      </Screen>,
    );

    expect(screen.getByTestId("list-screen")).toHaveStyle({ backgroundColor: "#FAF7F2" });
    expect(screen.getByTestId("detail-screen")).toHaveStyle({ backgroundColor: "transparent" });
  });
});

// Redesign (option 3): the ground is 50 with two soft Rubor blobs in the
// corners, away from small text, and the branch top right (kit `shell.cjs`).
describe("Screen ground", () => {
  it("draws the blobs and the branch behind a tab's root screen", async () => {
    const screen = await render(
      <TabRoot>
        <Screen testID="app-screen" />
      </TabRoot>,
    );

    expect(screen.getByTestId("ground-blobs")).toBeTruthy();
    expect(screen.getByTestId("ground-decoration-rama")).toBeTruthy();
  });

  // Audit row 19 (kit `deco: 'none'`): a pushed screen or a form has no branch.
  it("leaves the branch out of a screen that is not a tab's root", async () => {
    const screen = await render(<Screen testID="app-screen" />);

    expect(screen.getByTestId("ground-blobs")).toBeTruthy();
    expect(screen.queryByTestId("ground-decoration-rama")).toBeNull();
  });

  // Follow-ups 357 and 358: smaller beside a drawing that needs the room.
  it("puts the branch where a screen asks for it", async () => {
    const screen = await render(
      <Screen branch={{ right: -12, top: 34, width: 69.4 }} decoration="rama" />,
    );

    expect(screen.getByTestId("ground-decoration-rama")).toHaveStyle({
      right: -12,
      top: 34,
      width: 69.4,
    });
  });

  it("lets a screen leave the branch out", async () => {
    const screen = await render(<Screen decoration="none" testID="app-screen" />);

    expect(screen.getByTestId("ground-blobs")).toBeTruthy();
    expect(screen.queryByTestId("ground-decoration-rama")).toBeNull();
  });
});

// Redesign (kit `toast`): a brief notice stands just above the floating bar
// on a tab screen, so the capsule never covers it.
describe("useNoticeBottom", () => {
  // The toast is the rendered root; its own style says where it stands.
  const bottomOf = (tree: unknown) =>
    (StyleSheet.flatten((tree as { props: { style: object } }).props.style) as { bottom?: number })
      .bottom;

  it("lifts a notice over the floating bar inside the tabs and keeps 16 elsewhere", async () => {
    const { UndoToast } = jest.requireActual<typeof import("./undo-toast")>("./undo-toast");
    const toast = <UndoToast onAction={jest.fn()} onExpire={jest.fn()} title="Reserva cancelada" />;

    // C05g, C05g3, E-D01d: 16 pt clear of the capsule.
    const inTabs = await render(<InsideTabBar>{toast}</InsideTabBar>);
    expect(bottomOf(inTabs.toJSON())).toBe(22 + 68 + 16);

    const outside = await render(toast);
    expect(bottomOf(outside.toJSON())).toBe(16);
  });
});

describe("A nested Screen", () => {
  it("stands on its parent's ground instead of drawing a second one", async () => {
    const screen = await render(
      <Screen>
        <Screen testID="inner" />
      </Screen>,
    );

    expect(screen.getAllByTestId("ground-blobs")).toHaveLength(1);
  });

  // Walk of #439 (Android tablet, landscape): Pagar sueldo in Sueldos' panel
  // ended 132 pt short, the tab bar's room kept twice. The outer Screen keeps it.
  it("keeps no second room for the floating tab bar", async () => {
    const screen = await render(
      <InsideTabBar>
        <Screen testID="outer">
          <Screen testID="inner" />
        </Screen>
      </InsideTabBar>,
    );

    expect(screen.getByTestId("outer")).toHaveStyle({ paddingBottom: 22 + 68 + 42 });
    expect(screen.getByTestId("inner")).not.toHaveStyle({ paddingBottom: 22 + 68 + 42 });
  });
});
