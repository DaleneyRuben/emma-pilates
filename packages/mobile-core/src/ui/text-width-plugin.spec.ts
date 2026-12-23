import type { AndroidConfig } from "expo/config-plugins";

import withAdvanceTextWidth, { addAdvanceTextWidth } from "./text-width-plugin";

type Styles = AndroidConfig.Resources.ResourceXML;

// The shape `expo prebuild` generates for both apps (SDK 57).
const generatedStyles = (): Styles => ({
  resources: {
    style: [
      {
        $: { name: "AppTheme", parent: "Theme.AppCompat.DayNight.NoActionBar" },
        item: [{ $: { name: "colorPrimary" }, _: "@color/colorPrimary" }],
      },
      { $: { name: "Theme.App.SplashScreen", parent: "AppTheme" }, item: [] },
    ],
  },
});

const styleNamed = (styles: Styles, name: string) =>
  styles.resources.style?.find((style) => style.$.name === name);

describe("addAdvanceTextWidth", () => {
  it("gives every text of the app theme a style that breaks lines the way they were measured", () => {
    const patched = addAdvanceTextWidth(generatedStyles());

    expect(styleNamed(patched, "AppTheme")?.item).toEqual([
      { $: { name: "colorPrimary" }, _: "@color/colorPrimary" },
      { $: { name: "android:textViewStyle" }, _: "@style/AdvanceWidthText" },
    ]);
    expect(styleNamed(patched, "AdvanceWidthText")).toEqual({
      $: { name: "AdvanceWidthText", parent: "Widget.AppCompat.TextView" },
      item: [{ $: { name: "android:useBoundsForWidth", "tools:targetApi": "35" }, _: "false" }],
    });
  });

  it("leaves the other styles untouched and patches only once", () => {
    const once = addAdvanceTextWidth(generatedStyles());

    expect(styleNamed(once, "Theme.App.SplashScreen")).toEqual(
      styleNamed(generatedStyles(), "Theme.App.SplashScreen"),
    );
    expect(addAdvanceTextWidth(once)).toEqual(once);
  });

  it("fails the prebuild when there is no app theme to patch", () => {
    expect(() => addAdvanceTextWidth({ resources: {} })).toThrow(
      "text-width-plugin: AppTheme not found",
    );
  });

  it("fails the prebuild when the app theme already sets another text style", () => {
    const styles = generatedStyles();
    styleNamed(styles, "AppTheme")?.item.push({
      $: { name: "android:textViewStyle" },
      _: "@style/Other",
    });

    expect(() => addAdvanceTextWidth(styles)).toThrow(
      "text-width-plugin: AppTheme already sets android:textViewStyle",
    );
  });
});

describe("withAdvanceTextWidth", () => {
  it("registers an Android styles mod", () => {
    const config = withAdvanceTextWidth({ name: "Emma Pilates", slug: "emma-pilates" });

    expect(config).toHaveProperty(["mods", "android", "styles"], expect.any(Function));
  });
});
