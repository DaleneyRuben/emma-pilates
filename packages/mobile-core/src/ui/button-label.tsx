import { useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { busyLabelLayout, spinnerBox } from "./busy-label-layout";
import { Glyph, type GlyphName } from "./glyph";
import { Text } from "./text";
import { colors, spacing } from "./tokens";
import type { TextTone, TextVariant } from "./type-scale";

/**
 * A button's label and, while its request is in flight, a spinner beside the
 * words (C04y, audit 1-20) or in its icon's place. The words stay readable
 * and in their own box, so the button keeps its size and its lines.
 */
export function ButtonLabel({
  busy = false,
  icon,
  label,
  largeIcon = false,
  spinnerColor,
  testID = "button-spinner",
  tone = "ink",
  variant = "boton",
}: {
  busy?: boolean;
  /** A 18 pt line icon before the words, as the kit's `btn` draws it. */
  icon?: GlyphName;
  label: string;
  /** The payment draws it at 21, stroke 2 (follow-up 362). */
  largeIcon?: boolean;
  spinnerColor: string;
  testID?: string;
  /** `onDark` on a 600 fill, `ink` everywhere else. */
  tone?: TextTone;
  /** `boton` for every button, `boton-chico` for a small one. */
  variant?: Extract<
    TextVariant,
    "boton" | "boton-17" | "boton-chico" | "boton-contorno" | "boton-solido-chico"
  >;
}) {
  // E-K02: the phone's own mark is a little larger beside the Bold 19.
  const large = icon === "whatsapp" && variant === "boton";
  const iconSize = icon === undefined ? 0 : largeIcon ? 21 : large ? 20 : 18;
  // Measured from the start, so the words are known before the first tap.
  const [width, setWidth] = useState(0);
  const [textWidth, setTextWidth] = useState(0);
  const beside = busy && icon === undefined ? busyLabelLayout({ textWidth, width }) : null;
  // BUG7: always mounted, stopped and hidden when idle, inside a view that is
  // never flattened, so ending busy never changes the button's children.
  const spinner = (
    <View
      collapsable={false}
      style={[
        styles.spinner,
        icon !== undefined
          ? { left: (iconSize - spinnerBox) / 2, opacity: 1 }
          : beside === null
            ? styles.hidden
            : { left: beside.spinnerLeft, opacity: 1, transform: [{ scale: beside.scale }] },
      ]}
      testID="button-spinner-place"
    >
      <ActivityIndicator
        animating={busy}
        color={spinnerColor}
        hidesWhenStopped
        size="small"
        style={styles.ring}
        testID={busy ? testID : `${testID}-idle`}
      />
    </View>
  );
  return (
    // BUG7: never flattened, so the button's children keep their order
    // when the spinner leaves (Fabric aborted on «Confirmar rechazo»).
    <View
      collapsable={false}
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
      style={[styles.label, icon !== undefined && styles.withIcon]}
      testID="button-label"
    >
      {/* #24 (Android): the label was measured short («Subir factura»
            drew as «Subir»), so it spans the button and centres itself rather
            than trusting its own measured width; a new label gets a fresh view. */}
      {icon === undefined ? null : (
        <View collapsable={false} testID="button-icon-place">
          <Glyph
            color={
              tone === "onDark" || tone === "button"
                ? colors.onPrimary
                : tone === "destructivo"
                  ? colors.destructivo
                  : colors.text
            }
            name={icon}
            size={iconSize}
            strokeWidth={largeIcon ? 2 : large ? 1.8 : 1.7}
            style={busy ? styles.hidden : undefined}
            testID={`button-icon-${icon}`}
          />
          {spinner}
        </View>
      )}
      <Text
        key={label}
        onTextLayout={({ nativeEvent }) =>
          setTextWidth(Math.max(0, ...nativeEvent.lines.map((line) => line.width)))
        }
        style={[
          styles.text,
          // The board's order: the ring, then the words; only the drawing moves.
          beside !== null && {
            transform: [{ translateX: beside.shift }, { scale: beside.scale }],
          },
        ]}
        tone={tone}
        variant={variant}
      >
        {label}
      </Text>
      {icon === undefined ? spinner : null}
    </View>
  );
}

/** The 20 pt system spinner at the board's 16. */
const ringScale = 0.8;

const styles = StyleSheet.create({
  hidden: {
    opacity: 0,
  },
  label: { alignSelf: "stretch" },
  text: { flexShrink: 1, textAlign: "center" },
  withIcon: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "center",
  },
  ring: { transform: [{ scale: ringScale }] },
  spinner: { bottom: 0, position: "absolute", justifyContent: "center", top: 0, width: spinnerBox },
});
