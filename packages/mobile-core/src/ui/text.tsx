import {
  StyleSheet,
  Text as NativeText,
  type StyleProp,
  type TextProps as NativeTextProps,
  type TextStyle,
} from "react-native";

import {
  maxTextScale,
  textTones,
  textVariants,
  type TextTone,
  type TextVariant,
} from "./type-scale";

const linkVariants: ReadonlySet<TextVariant> = new Set([
  "enlace",
  "enlace-cuerpo",
  "enlace-secundario",
  "enlace-pie",
]);

/** What a variant owns: a caller's style can never set these (follow-up 285). */
const typographyKeys = [
  "color",
  "fontFamily",
  "fontSize",
  "fontStyle",
  "fontVariant",
  "fontWeight",
  "letterSpacing",
  "lineHeight",
  "opacity",
  "textDecorationColor",
  "textDecorationLine",
  "textDecorationStyle",
  "textShadowColor",
  "textShadowOffset",
  "textShadowRadius",
  "textTransform",
] as const;

type TypographyKey = (typeof typographyKeys)[number];

/** The caller's style without any typography, even when it was typed loosely. */
function layoutOnly(style: StyleProp<TextLayoutStyle>) {
  const flat: Record<string, unknown> = { ...StyleSheet.flatten(style) };
  for (const key of typographyKeys) delete flat[key];
  return flat as TextLayoutStyle;
}

/** Layout only: margins, flex, alignment, width. Never type or colour. */
export type TextLayoutStyle = Omit<TextStyle, TypographyKey>;

export type TextProps = Omit<NativeTextProps, "style"> & {
  /** Crossed out, for a struck price or a past day; never instead of words. */
  strike?: boolean;
  style?: StyleProp<TextLayoutStyle>;
  /** `ink` (Plomo) by default, `link` for link variants; `onDark` on Rosa profundo; `onRose` (cacao) on Rosa empolvado. */
  tone?: TextTone;
  variant: TextVariant;
};

/**
 * Every text in both apps (follow-up 285). The variant sets the face, size,
 * line height and spacing; the tone sets the colour; the text grows with the
 * phone's text size up to 1.3 times. A caller may lower that cap, never raise
 * it.
 */
export function Text({
  maxFontSizeMultiplier,
  strike = false,
  style,
  tone,
  variant,
  ...props
}: TextProps) {
  // A link on Marfil is Rosa profundo unless the caller names its surface (344j).
  const color = textTones[tone ?? (linkVariants.has(variant) ? "link" : "ink")];
  return (
    <NativeText
      {...props}
      maxFontSizeMultiplier={Math.min(maxFontSizeMultiplier ?? maxTextScale, maxTextScale)}
      // The caller's layout only: a loosely typed style can never set the
      // face, size, colour or opacity.
      style={[
        layoutOnly(style),
        textVariants[variant],
        { color },
        strike && { textDecorationLine: "line-through" },
      ]}
    />
  );
}
