import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { Glyph, type GlyphName } from "./glyph";
import { Text } from "./text";
import { TextButton } from "./text-button";
import { colors, radii, spacing } from "./tokens";

/** The rose disc of a failure's icon. */
const discSize = 36;

/**
 * An informative line (redesign, rule 18, kit `note`): the alert glyph and the
 * words in `compacto` on a white strip, never the shape or shadow of a button.
 * A failure (`danger`) has no strip: the red glyph on a rose disc and the
 * sentence in red beside it, over the button, whatever else is asked for (R07).
 */
export function NoticeRow({
  action,
  bordered = false,
  centred = false,
  compact = false,
  danger = false,
  icon = "alert",
  message,
  soft = false,
  strong = false,
  style,
  testID,
  title,
  top = false,
}: {
  /** A link under the words, inside the strip (E-F01c «Reintentar», C19b «Abrir Ajustes»). */
  action?: { label: string; onPress: () => void; testID?: string };
  /**
   * Kit `aviso` with a rule (E-D05, E-D14, E-D19c): a rosa 200 rule round the
   * strip, padding 12/14, the words in `cuerpo` ink centred on the glyph; the
   * alert glyph draws at 20 in Destructivo, any other glyph at 18 in ink.
   */
  bordered?: boolean;
  /** In a button's place (follow-up 360): 54 pt high, the glyph and the words in the middle. */
  centred?: boolean;
  /** With `bordered`, the words in `compacto` 14 instead of `cuerpo` (C22d). */
  compact?: boolean;
  /** What failed: with no box, the red glyph on its disc and the words in Destructivo, announced as an alert (R07). */
  danger?: boolean;
  /** The kit's leading glyph: `alert` unless the board draws another (info, calendar, clock…). */
  icon?: GlyphName;
  message: string;
  /** On a white card or sheet: the rosa 50 fill instead of white (C01n, C10q3, C22d). */
  soft?: boolean;
  /** The words in `compacto-600` (15/500 with `bordered`, E-K06a), as the boards' bold one-line avisos (C03f, C04, C13). */
  strong?: boolean;
  /** Layout overrides from a board's own piece, such as C13's 44 pt `oferta`. */
  style?: StyleProp<ViewStyle>;
  testID?: string;
  /** A bold first line over the words, in the same strip (C02j). */
  title?: string;
  /** The glyph by the first line, as the soft strip always draws it (C01c4). */
  top?: boolean;
}) {
  // 1.7.0: only an alert or a refusal is brick; a clock, a tag or an info is Plomo.
  const redGlyph = danger || icon === "alert";
  const ruled = bordered && !danger;
  // E-N11, E-K06a: under a ruled strip's title the words drop to 14; alone and strong they are 15/500.
  const wordsVariant = danger
    ? title === undefined
      ? "cuerpo"
      : "compacto"
    : bordered && !compact && title === undefined
      ? strong
        ? "titulo-fila"
        : "cuerpo"
      : strong
        ? "compacto-600"
        : "compacto";
  const alone = action === undefined && title === undefined;
  const words = (
    <Text
      accessibilityRole={danger ? "alert" : undefined}
      // Under a title or over a link it takes its own height: `flex` there is
      // the column's, and left it none.
      style={centred ? styles.centredMessage : alone ? styles.message : undefined}
      tone={danger ? "destructivo" : undefined}
      variant={wordsVariant}
    >
      {message}
    </Text>
  );
  return (
    <View
      style={[
        styles.row,
        ruled && styles.bordered,
        soft && !danger && styles.soft,
        top && styles.top,
        centred && styles.centred,
        style,
        danger && styles.failure,
      ]}
      testID={testID}
    >
      <View style={danger && styles.disc}>
        <Glyph
          color={redGlyph ? colors.destructivo : colors.text}
          name={icon}
          size={ruled && icon === "alert" ? 20 : 18}
          strokeWidth={1.7}
        />
      </View>
      {alone ? (
        words
      ) : (
        <View style={styles.words}>
          {title === undefined ? null : (
            <Text
              tone={danger ? "destructivo" : undefined}
              variant={bordered || danger ? "titulo-fila" : "compacto-600"}
            >
              {title}
            </Text>
          )}
          {words}
          {action === undefined ? null : (
            <TextButton
              label={action.label}
              onPress={action.onPress}
              style={styles.action}
              testID={action.testID}
              tone={danger ? "destructivo" : "ink"}
            />
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  action: { alignSelf: "flex-start", paddingHorizontal: 0 },
  bordered: {
    alignItems: "center",
    borderColor: colors.borderSoft,
    borderWidth: 1,
    gap: spacing.smLg,
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.md,
  },
  centred: { alignItems: "center", justifyContent: "center", minHeight: 54 },
  centredMessage: { flexShrink: 1 },
  disc: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    borderRadius: discSize / 2,
    height: discSize,
    justifyContent: "center",
    width: discSize,
  },
  // R07: on the ground, with no box of its own.
  failure: {
    alignItems: "center",
    backgroundColor: "transparent",
    borderWidth: 0,
    gap: spacing.smLg,
    justifyContent: "flex-start",
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  message: { flex: 1 },
  soft: { alignItems: "flex-start", backgroundColor: colors.background },
  top: { alignItems: "flex-start" },
  words: { flex: 1, gap: spacing.xxs },
  row: {
    alignItems: "flex-start",
    backgroundColor: colors.card,
    borderRadius: radii.cell,
    flexDirection: "row",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.smLg,
  },
});
