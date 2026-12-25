import { NavigationContext } from "@react-navigation/native";
import { act, fireEvent, render } from "@testing-library/react-native";
import type { ComponentProps } from "react";
import { Dimensions, View } from "react-native";

import { FloatingTabBar, type FloatingTabBarProps } from "./floating-tab-bar";

const titles = ["Inicio", "Reservar", "Mis reservas", "Perfil"];

function props(
  index = 0,
  hidden = false,
): FloatingTabBarProps & { navigation: { emit: jest.Mock; dispatch: jest.Mock } } {
  const routes = titles.map((title, position) => ({
    key: `r${position}`,
    name: title,
    params: undefined,
  }));
  const descriptors = Object.fromEntries(
    routes.map((route, position) => [
      route.key,
      {
        options: {
          tabBarAccessibilityLabel: `${titles[position]}, tab`,
          tabBarButtonTestID: `tab-${position}`,
          tabBarIcon: ({ color, focused }: { color: string; focused: boolean; size: number }) => (
            <View accessibilityHint={color} testID={`icon-${position}-${focused ? "on" : "off"}`} />
          ),
          tabBarStyle: hidden && position === index ? { display: "none" as const } : undefined,
          title: titles[position],
        },
      },
    ]),
  );
  return {
    descriptors,
    insets: { bottom: 34 },
    navigation: { dispatch: jest.fn(), emit: jest.fn(() => ({ defaultPrevented: false })) },
    state: { index, key: "tabs", routes },
  };
}

// Redesign (option 3, rule 5): a floating capsule with a label on every tab
// and the open one in a filled 600 disc; 16 pt from the sides on a phone and
// 460 pt wide, centred, on a tablet.
describe("FloatingTabBar", () => {
  const usual = { screen: Dimensions.get("screen"), window: Dimensions.get("window") };
  // The screen's size is shared by the whole file.
  afterEach(async () => {
    await act(() => Dimensions.set(usual));
  });

  it("floats a white capsule 16 pt from the sides with every tab labelled", async () => {
    const screen = await render(<FloatingTabBar {...props()} />);

    expect(screen.getByTestId("floating-tab-bar")).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderRadius: 34,
      minHeight: 68,
    });
    expect(screen.getByTestId("floating-tab-bar-area")).toHaveStyle({ paddingHorizontal: 16 });
    for (const title of titles) expect(screen.getByText(title)).toBeOnTheScreen();
  });

  it("keeps every name whole with the largest type on a narrow phone", async () => {
    const window = { fontScale: 2, height: 640, scale: 3, width: 320 };
    Dimensions.set({ screen: window, window });
    const screen = await render(<FloatingTabBar {...props()} />);

    const caps = titles.map(
      (title) => screen.getByText(title).props.maxFontSizeMultiplier as number,
    );
    expect(new Set(caps).size).toBe(1);
    expect(caps[0]).toBeGreaterThanOrEqual(1.2);
    expect(caps[0]).toBeLessThan(1.27);
  });

  it("puts the open tab's icon in a filled disc with a white tint", async () => {
    const screen = await render(<FloatingTabBar {...props(1)} />);

    expect(screen.getByTestId("open-tab-disc")).toHaveStyle({});
    expect(screen.getByTestId("icon-1-on")).toHaveProp("accessibilityHint", "#93615D");
    expect(screen.getByTestId("icon-0-off")).toHaveProp("accessibilityHint", "#4A4A4A");
    expect(screen.getByRole("tab", { name: "Reservar, tab" })).toBeSelected();
  });

  it("navigates to a closed tab when it is pressed", async () => {
    const bar = props(0);
    const screen = await render(<FloatingTabBar {...bar} />);

    await fireEvent.press(screen.getByTestId("tab-2"));

    expect(bar.navigation.emit).toHaveBeenCalledWith(
      expect.objectContaining({ target: "r2", type: "tabPress" }),
    );
    expect(bar.navigation.dispatch).toHaveBeenCalledTimes(1);
  });

  it("fades the ground in under the capsule, 126 pt high", async () => {
    const screen = await render(<FloatingTabBar {...props()} />);

    expect(screen.getByTestId("floating-tab-bar-fade")).toHaveStyle({ bottom: 0, height: 126 });
  });

  // C05g, C05g3, E-D01d: a toast over the bar stays solid rosa profundo, so
  // while one shows the fade ends under it, 16 pt over the capsule.
  it("ends the fade under a toast standing over the bar", async () => {
    const { BrandToast } = jest.requireActual<typeof import("./brand-toast")>("./brand-toast");
    const { InsideTabBar } = jest.requireActual<typeof import("./screen")>("./screen");
    const screen = await render(
      <>
        <InsideTabBar>
          <BrandToast brief title="Reserva confirmada" />
        </InsideTabBar>
        <FloatingTabBar {...props()} />
      </>,
    );

    expect(screen.getByTestId("floating-tab-bar-fade")).toHaveStyle({ height: 22 + 68 + 16 });
    await screen.unmount();
    const after = await render(<FloatingTabBar {...props()} />);
    expect(after.getByTestId("floating-tab-bar-fade")).toHaveStyle({ height: 126 });
  });

  // Review of #439: a toast left on a tab the client walked away from (an
  // UndoToast's 5 s) does not shorten the fade on the tab she opened.
  it("keeps the full fade while the toast's screen is out of focus", async () => {
    const { BrandToast } = jest.requireActual<typeof import("./brand-toast")>("./brand-toast");
    const { InsideTabBar } = jest.requireActual<typeof import("./screen")>("./screen");
    let focused = false;
    const listeners = new Set<() => void>();
    const navigation = {
      addListener: (_type: "blur" | "focus", listener: () => void) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
      isFocused: () => focused,
    } as unknown as ComponentProps<typeof NavigationContext.Provider>["value"];
    const screen = await render(
      <>
        <NavigationContext.Provider value={navigation}>
          <InsideTabBar>
            <BrandToast brief title="Notificación borrada" />
          </InsideTabBar>
        </NavigationContext.Provider>
        <FloatingTabBar {...props()} />
      </>,
    );

    expect(screen.getByTestId("floating-tab-bar-fade")).toHaveStyle({ height: 126 });
    await act(async () => {
      focused = true;
      listeners.forEach((listener) => listener());
    });
    expect(screen.getByTestId("floating-tab-bar-fade")).toHaveStyle({ height: 22 + 68 + 16 });
  });

  it("hides while a task hides it", async () => {
    const screen = await render(<FloatingTabBar {...props(0, true)} />);

    expect(screen.queryByTestId("floating-tab-bar")).toBeNull();
  });

  it("is 460 pt wide and centred on a tablet", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ fontScale: 1, height: 1194, scale: 2, width: 834 });
    const screen = await render(<FloatingTabBar {...props()} />);

    expect(screen.getByTestId("floating-tab-bar")).toHaveStyle({ alignSelf: "center", width: 460 });
    jest.restoreAllMocks();
  });
});
