import { Platform } from "react-native";

import { colors } from "./tokens";
import { maxTextScale, textTones, textVariants, typeFaces } from "./type-scale";

/**
 * The text of a field (follow-up 285): `cuerpo` in ink, and the example text
 * of an empty field in the same ink, in italic, so it never reads as typed
 * (rule 7). React Native draws the placeholder with the input's own face, so
 * the face follows the value. A field box takes no line height: iOS would
 * push the caret off the text's centre.
 *
 * A counted amount (board E-S05) is typed as the figure it is, in
 * `cifra-grande`; Oranienbaum has no italic, so its «0» stays upright.
 *
 * A search (`"search"`, kit `field` with its icon) keeps its example
 * upright: the magnifier already says nothing is typed (audit E12).
 */
export function fieldTextProps(
  value: string | undefined,
  variant: "cuerpo" | "cifra-grande" | "search" = "cuerpo",
) {
  const empty = value === undefined || value.length === 0;
  const common = {
    maxFontSizeMultiplier: maxTextScale,
    placeholderTextColor: textTones.ink,
    // The caret in the app's rose, not the phone's blue or green. iOS reads the
    // first for everything; Android paints it behind the selected words, so
    // there it lets them show, and the caret and the handles have their own.
    selectionColor: Platform.OS === "android" ? colors.selection : colors.primary,
    cursorColor: colors.primary,
    selectionHandleColor: Platform.OS === "android" ? colors.primary : undefined,
  } as const;
  if (variant === "cifra-grande") {
    const { fontFamily, fontSize } = textVariants["cifra-grande"];
    return { ...common, style: { color: textTones.ink, fontFamily, fontSize } };
  }
  return {
    ...common,
    style: {
      color: textTones.ink,
      fontFamily: empty && variant !== "search" ? typeFaces.italic : typeFaces.regular,
      fontSize: textVariants.cuerpo.fontSize,
    },
  };
}
