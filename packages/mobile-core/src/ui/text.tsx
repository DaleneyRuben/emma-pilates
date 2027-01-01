import { useState } from "react";
import {
  PixelRatio,
  Platform,
  StyleSheet,
  Text as NativeText,
  type StyleProp,
  type TextProps as NativeTextProps,
  type TextStyle,
  useWindowDimensions,
} from "react-native";

import {
  maxTextScale,
  textTones,
  textVariants,
  typeFaces,
  type TextTone,
  type TextVariant,
} from "./type-scale";
import { breakAtDots, wholeFigures } from "./whole-text";

const linkVariants: ReadonlySet<TextVariant> = new Set([
  "enlace",
  "enlace-cuerpo",
  "enlace-secundario",
  "enlace-pie",
]);

const capitals: ReadonlySet<TextVariant> = new Set(["etiqueta", "etiqueta-chica"]);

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

/** Oranienbaum's own line over its size (0.895 up, 0.26 down). */
const displayLine = 1.155;

/**
 * Tester 5-19: the titles are set tighter than their face, and Android cuts
 * what the last line leaves out of its box (the «p» and «g» of «por cada
 * amiga»). Padding under it is drawn on, and the same margin less keeps what
 * follows in its place.
 */
function roomUnderLastLine(variant: TextVariant, layout: TextLayoutStyle) {
  const { fontFamily, fontSize, lineHeight } = textVariants[variant];
  if (Platform.OS !== "android" || fontFamily !== typeFaces.display) return null;
  const cut = (fontSize * displayLine - lineHeight) / 2;
  const margin = layout.marginBottom ?? layout.marginVertical ?? layout.margin ?? 0;
  const padding = layout.paddingBottom ?? layout.paddingVertical ?? layout.padding ?? 0;
  if (cut <= 0 || typeof margin !== "number" || typeof padding !== "number") return null;
  // Whole pixels: a box one pixel off its lines is clipped at its padding.
  const room = PixelRatio.roundToNearestPixel(Math.ceil(cut * maxTextScale));
  return { marginBottom: margin - room, paddingBottom: padding + room };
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

/** Children made of words and figures alone, as one string. */
function plainWords(children: NativeTextProps["children"]): string | null {
  const parts = Array.isArray(children) ? (children as unknown[]) : [children];
  const plain = parts.every((part) => typeof part === "string" || typeof part === "number");
  return plain ? parts.join("") : null;
}

/** Facts joined by « · »: where a line would end or start with the dot, the next fact takes its own line. */
function FactsText({
  children,
  ...props
}: Omit<NativeTextProps, "children"> & { children: string }) {
  const { fontScale, width } = useWindowDimensions();
  const room = `${width}/${fontScale}/${children}`;
  const [broken, setBroken] = useState<{ room: string; text: string } | null>(null);
  const text = broken?.room === room ? broken.text : children;
  return (
    <NativeText
      {...props}
      accessibilityLabel={
        props.accessibilityLabel ??
        (text === children ? undefined : children.replaceAll("\u00a0", " "))
      }
      onTextLayout={(event) => {
        props.onTextLayout?.(event);
        const next = breakAtDots(
          text,
          event.nativeEvent.lines.map((line) => line.text),
        );
        if (next !== text) setBroken({ room, text: next });
      }}
    >
      {text}
    </NativeText>
  );
}

/**
 * Every text in both apps (follow-up 285). The variant sets the face, size,
 * line height and spacing; the tone sets the colour; the text grows with the
 * phone's text size up to 1.3 times. A caller may lower that cap, never raise
 * it. A figure never parts from its unit, nor a date in two lines (UI audit).
 */
export function Text({
  children,
  maxFontSizeMultiplier,
  strike = false,
  style,
  tone,
  variant,
  ...props
}: TextProps) {
  // A link on Marfil is Rosa profundo unless the caller names its surface (344j).
  const color = textTones[tone ?? (linkVariants.has(variant) ? "link" : "ink")];
  const layout = layoutOnly(style);
  const words = plainWords(children);
  const whole = words === null ? null : wholeFigures(words);
  const shared: NativeTextProps = {
    // Said, and found by a test, with its plain spaces.
    accessibilityLabel: words === whole ? undefined : (words ?? undefined),
    ...props,
    maxFontSizeMultiplier: Math.min(maxFontSizeMultiplier ?? maxTextScale, maxTextScale),
    // The caller's layout only: a loosely typed style can never set the
    // face, size, colour or opacity.
    style: [
      layout,
      roomUnderLastLine(variant, layout),
      textVariants[variant],
      { color },
      strike && { textDecorationLine: "line-through" },
    ],
  };
  // «Bs» is a symbol: in capitals it reads «BS 663» (UI audit, CLI-042).
  const amount =
    capitals.has(variant) && whole !== null ? /^(.*\b)?(Bs)(\u00a0.*)$/s.exec(whole) : null;
  if (amount !== null) {
    return (
      <NativeText {...shared}>
        {amount[1]}
        <NativeText
          maxFontSizeMultiplier={shared.maxFontSizeMultiplier}
          style={[textVariants[variant], { color }, styles.asWritten]}
        >
          {amount[2]}
        </NativeText>
        {amount[3]}
      </NativeText>
    );
  }
  return whole?.includes(" · ") ? (
    <FactsText {...shared}>{whole}</FactsText>
  ) : (
    <NativeText {...shared}>{whole ?? children}</NativeText>
  );
}

const styles = StyleSheet.create({ asWritten: { textTransform: "none" } });
