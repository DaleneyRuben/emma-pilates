import { ActivityIndicator, StyleSheet, View } from "react-native";

import { Glyph, type GlyphName } from "./glyph";
import { Text } from "./text";
import { colors, spacing } from "./tokens";
import type { TextTone, TextVariant } from "./type-scale";

/**
 * A button's label, or while its request is in flight a spinner in its place
 * (follow-up 93). The label stays, invisible, so the button keeps its size;
 * the wrapper hides it, never the text's own style (follow-up 285, rule 5).
 */
export function ButtonLabel({
  busy = false,
  icon,
  label,
  spinnerColor,
  testID = "button-spinner",
  tone = "ink",
  variant = "boton",
}: {
  busy?: boolean;
  /** A 18 pt line icon before the words, as the kit's `btn` draws it. */
  icon?: GlyphName;
  label: string;
  spinnerColor: string;
  testID?: string;
  /** `onDark` on a 600 fill, `ink` everywhere else. */
  tone?: TextTone;
  /** `boton` for every button, `boton-chico` for a small one. */
  variant?: Extract<TextVariant, "boton" | "boton-chico" | "boton-contorno" | "boton-solido-chico">;
}) {
  // E-K02: the phone's own mark is a little larger beside the Bold 19.
  const large = icon === "whatsapp" && variant === "boton";
  return (
    <>
      {/* BUG7: never flattened, so the button's children keep their order
          when the opacity comes back (Fabric aborted on «Confirmar rechazo»). */}
      <View
        collapsable={false}
        style={[styles.label, icon !== undefined && styles.withIcon, busy && styles.hidden]}
        testID={busy ? "button-label-hidden" : "button-label"}
      >
        {/* #24 (Android): the label was measured short («Subir factura»
            drew as «Subir»), so it spans the button and centres itself rather
            than trusting its own measured width; a new label gets a fresh view. */}
        {icon === undefined ? null : (
          <Glyph
            color={
              tone === "onDark" || tone === "button"
                ? colors.onPrimary
                : tone === "destructivo"
                  ? colors.destructivo
                  : colors.text
            }
            name={icon}
            size={large ? 20 : 18}
            strokeWidth={large ? 1.8 : 1.7}
            testID={`button-icon-${icon}`}
          />
        )}
        <Text key={label} style={styles.text} tone={tone} variant={variant}>
          {label}
        </Text>
      </View>
      {/* BUG7: always mounted, stopped and hidden when idle, so ending busy
          never removes a child while the label changes. */}
      <ActivityIndicator
        animating={busy}
        color={spinnerColor}
        hidesWhenStopped
        size="small"
        style={styles.spinner}
        testID={busy ? testID : `${testID}-idle`}
      />
    </>
  );
}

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
  spinner: {
    bottom: 0,
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
});
