const { withAndroidStyles } = require("expo/config-plugins");

const themeName = "AppTheme";
const themeItem = "android:textViewStyle";
const styleName = "AdvanceWidthText";
const styleReference = `@style/${styleName}`;

// React Native 0.86 measures a text by its glyphs' advances. On Android 15 and
// later, an app that targets API 35 draws it by the glyphs' bounds, which can
// need a fraction of a pixel more: the last word then wraps to a second line
// outside the measured box and is never seen («Ver mi» for «Ver mi reserva»).
// Draw by advances too, as React Native itself does from 0.89
// (react-native#58280); delete this plugin with that upgrade.
const textStyle = {
  $: { name: styleName, parent: "Widget.AppCompat.TextView" },
  item: [{ $: { name: "android:useBoundsForWidth", "tools:targetApi": "35" }, _: "false" }],
};

function addAdvanceTextWidth(styles) {
  const existing = styles.resources.style ?? [];
  const theme = existing.find((style) => style.$.name === themeName);
  if (!theme) throw new Error(`text-width-plugin: ${themeName} not found`);

  const current = theme.item.find((item) => item.$.name === themeItem);
  if (current?._ === styleReference) return styles;
  if (current) throw new Error(`text-width-plugin: ${themeName} already sets ${themeItem}`);

  const patchedTheme = {
    ...theme,
    item: [...theme.item, { $: { name: themeItem }, _: styleReference }],
  };
  return {
    ...styles,
    resources: {
      ...styles.resources,
      style: [...existing.map((style) => (style === theme ? patchedTheme : style)), textStyle],
    },
  };
}

function withAdvanceTextWidth(config) {
  return withAndroidStyles(config, (stylesConfig) => ({
    ...stylesConfig,
    modResults: addAdvanceTextWidth(stylesConfig.modResults),
  }));
}

module.exports = withAdvanceTextWidth;
module.exports.addAdvanceTextWidth = addAdvanceTextWidth;
