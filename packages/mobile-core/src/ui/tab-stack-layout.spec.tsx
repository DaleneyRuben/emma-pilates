import { render } from "@testing-library/react-native";

import { Screen } from "./screen";
import { createTabStackScreenLayout, tabBarHidden, tabStackScreenLayout } from "./tab-stack-layout";

const edgesOf = (element: { props: { edges?: Record<string, string> } }) =>
  Object.entries(element.props.edges ?? {})
    .filter(([, mode]) => mode !== "off")
    .map(([edge]) => edge);

const navigationWithRoot = (key: string) => ({ getState: () => ({ routes: [{ key }] }) });

// A tab's root sits over the tab bar (FIX-023); a pushed screen hides the bar,
// so it keeps the bottom safe area or its fixed button sits under the home
// indicator (Mi plan's «Reservar una clase» on the iPhone, MOB-074 walk).
describe("tabStackScreenLayout", () => {
  it("drops the bottom safe area on the tab's root screen", async () => {
    const screen = await render(
      tabStackScreenLayout({
        children: <Screen testID="app-screen" />,
        navigation: navigationWithRoot("home"),
        route: { key: "home" },
      }),
    );

    expect(edgesOf(screen.getByTestId("app-screen"))).toEqual(["top", "right", "left"]);
  });

  it("keeps the bottom safe area on a pushed screen", async () => {
    const screen = await render(
      tabStackScreenLayout({
        children: <Screen testID="app-screen" />,
        navigation: navigationWithRoot("home"),
        route: { key: "subscription" },
      }),
    );

    expect(edgesOf(screen.getByTestId("app-screen"))).toEqual(["top", "right", "bottom", "left"]);
  });
});

// Audit row 19 (kit `deco`): only a tab's root draws the branch on its ground.
describe("the ground's branch in a tab's stack", () => {
  const layout = createTabStackScreenLayout(new Set(["EditProfile"]), new Set(["Home"]));

  it("draws it on the tab's root", async () => {
    const screen = await render(
      layout({
        children: <Screen testID="app-screen" />,
        navigation: navigationWithRoot("home"),
        route: { key: "home", name: "Home" },
      }),
    );

    expect(screen.getByTestId("ground-decoration-rama")).toBeTruthy();
  });

  it.each([
    ["a pushed browsing screen", "Notifications"],
    ["a form", "EditProfile"],
  ])("leaves it out of %s", async (_kind, name) => {
    const screen = await render(
      layout({
        children: <Screen testID="app-screen" />,
        navigation: navigationWithRoot("home"),
        route: { key: name, name },
      }),
    );

    expect(screen.queryByTestId("ground-decoration-rama")).toBeNull();
  });

  // Follow-up 317 (rule A): a link that opens a pushed screen into a tab
  // whose stack is not mounted yet puts it first; it still has a «‹».
  it("leaves it out of a pushed screen a link opened first", async () => {
    const screen = await render(
      layout({
        children: <Screen testID="app-screen" />,
        navigation: navigationWithRoot("subscription"),
        route: { key: "subscription", name: "Subscription" },
      }),
    );

    expect(screen.queryByTestId("ground-decoration-rama")).toBeNull();
  });
});

// Design follow-up 254 § 3: the bar stays on browsing screens and hides only
// inside a task, so only a task keeps the bottom safe area itself.
describe("createTabStackScreenLayout", () => {
  const layout = createTabStackScreenLayout(
    new Set(["EditProfile", "CashClose"]),
    new Set(["Home", "CashClose"]),
  );

  it("drops the bottom safe area on a pushed browsing screen, which keeps the bar", async () => {
    const screen = await render(
      layout({
        children: <Screen testID="app-screen" />,
        navigation: navigationWithRoot("home"),
        route: { key: "notifications", name: "Notifications" },
      }),
    );

    expect(edgesOf(screen.getByTestId("app-screen"))).toEqual(["top", "right", "left"]);
  });

  it("keeps the bottom safe area inside a task, which hides the bar", async () => {
    const screen = await render(
      layout({
        children: <Screen testID="app-screen" />,
        navigation: navigationWithRoot("home"),
        route: { key: "edit", name: "EditProfile" },
      }),
    );

    expect(edgesOf(screen.getByTestId("app-screen"))).toEqual(["top", "right", "bottom", "left"]);
  });
});

describe("createTabStackScreenLayout at the bottom of a stack", () => {
  const layout = createTabStackScreenLayout(
    new Set(["PaymentStatus", "CashClose"]),
    new Set(["Profile", "CashClose"]),
  );

  // A notification opened on a cold start puts a task at the bottom of its
  // stack; the bar is hidden there, so the task keeps the safe area.
  it("keeps the bottom safe area for a task that a link opened first", async () => {
    const screen = await render(
      layout({
        children: <Screen testID="app-screen" />,
        navigation: navigationWithRoot("status"),
        route: { key: "status", name: "PaymentStatus" },
      }),
    );

    expect(edgesOf(screen.getByTestId("app-screen"))).toEqual(["top", "right", "bottom", "left"]);
  });

  it("drops it on a tab root that another tab opens as a task", async () => {
    const screen = await render(
      layout({
        children: <Screen testID="app-screen" />,
        navigation: navigationWithRoot("cash"),
        route: { key: "cash", name: "CashClose" },
      }),
    );

    expect(edgesOf(screen.getByTestId("app-screen"))).toEqual(["top", "right", "left"]);
  });
});

describe("tabBarHidden", () => {
  const tasks = new Set(["CashClose", "EditProfile"]);

  it("hides the bar inside a task", () => {
    expect(tabBarHidden(tasks, "EditProfile", "Profile")).toBe(true);
  });

  it("keeps it on a browsing screen", () => {
    expect(tabBarHidden(tasks, "Notifications", "Profile")).toBe(false);
  });

  it("keeps it on a tab root even when another tab pushes it as a task", () => {
    expect(tabBarHidden(tasks, "CashClose", "CashClose")).toBe(false);
  });
});
