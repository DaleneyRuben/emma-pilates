import type { AndroidConfig, ConfigPlugin } from "expo/config-plugins";

type Styles = AndroidConfig.Resources.ResourceXML;

/** Makes every Android text break its lines on the width React Native measured. */
export function addAdvanceTextWidth(styles: Styles): Styles;

declare const withAdvanceTextWidth: ConfigPlugin;
export default withAdvanceTextWidth;
