import {
  Chevron,
  chipStyles,
  colors,
  Glyph,
  type GlyphName,
  PersonAvatar,
  radii,
  spacing,
  Text,
  type TextTone,
  type TextVariant,
} from "@pilates/mobile-core";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

/**
 * A person in a Lino list group: initials on Palo de rosa (or the `face` given, such as a
 * Client's `ClientFace`, finding n.º 30), the name over one quiet line, an
 * optional trailing value (an amount in `titulo-lista`, audit SC-11; a pill) and a chevron when it
 * opens something. Put rows in `IconRowGroup` for the hairline inset 64.
 */
export function PersonRow({
  accessibilityLabel,
  amount,
  amountTag,
  detail,
  detailIcon,
  detailSecond,
  detailSecondIcon,
  detailSecondLines = 1,
  detailSecondStrong = false,
  detailStrong = false,
  face,
  foot,
  name,
  onPress,
  selected = false,
  squareSelected = false,
  testID,
  trailing,
}: {
  accessibilityLabel?: string;
  amount?: string;
  /** Follow-up 331: a tag under the amount (S3, S4). */
  amountTag?: ReactNode;
  detail?: string;
  /** A line icon before the quiet line, such as Sueldos' «Pagado el 25 nov» check. */
  detailIcon?: GlyphName;
  /** A second quiet line, such as the search results' email under the phone (audit SG-16). */
  detailSecond?: string;
  /** Follow-up 329: a glyph before the second line, as «Revisados»' ✓ or ✕. */
  detailSecondIcon?: GlyphName;
  /** Small decisions (E-D02b): «Revisados»' decision line wraps to two lines instead of «…». */
  detailSecondLines?: number;
  /** Follow-up 329: the second line in `compacto-600`, as «Confirmado por Paola · 10:15». */
  detailSecondStrong?: boolean;
  /** The quiet line in `compacto-600` (audit SD-02), for a standing that needs her (E-D31's «QR con problema»). */
  detailStrong?: boolean;
  face?: ReactNode;
  /** A long tag under the text, 2 pt under its last line (tester BUG8, E-D02d). */
  foot?: ReactNode;
  name: string;
  onPress?: () => void;
  selected?: boolean;
  /** Sueldos' open row is square, its words 12 inside (E-D31T, E-D32T). */
  squareSelected?: boolean;
  testID?: string;
  trailing?: ReactNode;
}) {
  // The open row is 600: its words turn white.
  const tone = selected ? "onDark" : "ink";
  const content = (
    <>
      {/* The chosen row's initials turn to a white disc (board `elegida`, rule 32). */}
      {face ?? <PersonAvatar name={name} onEmphasis={selected} photoUri={null} size={40} />}
      <View style={styles.body}>
        <Text tone={tone} variant="titulo-fila">
          {name}
        </Text>
        {detail === undefined ? null : (
          <View style={styles.detail}>
            {detailIcon === undefined ? null : (
              <GlyphLine tone={tone} variant={detailStrong ? "compacto-600" : "secundario"}>
                <Glyph
                  color={selected ? colors.white : colors.text}
                  name={detailIcon}
                  size={14}
                  strokeWidth={1.7}
                />
              </GlyphLine>
            )}
            <Text
              ellipsizeMode="tail"
              numberOfLines={1}
              style={styles.detailText}
              tone={tone}
              variant={detailStrong ? "compacto-600" : "secundario"}
            >
              {detail}
            </Text>
          </View>
        )}
        {detailSecond === undefined ? null : (
          <View style={styles.detail}>
            {detailSecondIcon === undefined ? null : (
              <GlyphLine tone={tone} variant={detailSecondStrong ? "compacto-600" : "secundario"}>
                <Glyph
                  color={selected ? colors.white : colors.text}
                  name={detailSecondIcon}
                  size={14}
                  strokeWidth={2}
                />
              </GlyphLine>
            )}
            <Text
              ellipsizeMode="tail"
              numberOfLines={detailSecondLines}
              style={styles.detailText}
              tone={tone}
              variant={detailSecondStrong ? "compacto-600" : "secundario"}
            >
              {detailSecond}
            </Text>
          </View>
        )}
        {foot === undefined ? null : (
          <View style={styles.foot} testID={testID === undefined ? undefined : `${testID}-foot`}>
            {foot}
          </View>
        )}
      </View>
      {trailing}
      {amount === undefined ? null : amountTag === undefined ? (
        <Text tone={tone} variant="titulo-lista">
          {amount}
        </Text>
      ) : (
        <View style={styles.amountColumn}>
          <Text tone={tone} variant="titulo-lista">
            {amount}
          </Text>
          {amountTag}
        </View>
      )}
      {/* The open row needs no way in: its panel already shows it. */}
      {onPress === undefined || selected ? null : (
        <Chevron flush size={16} strokeWidth={1.5} tone="muted" />
      )}
    </>
  );
  if (onPress === undefined) {
    return (
      <View style={styles.row} testID={testID}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel ?? name}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        selected && [chipStyles.boxSelected, styles.selected, squareSelected && styles.square],
        pressed && styles.pressed,
      ]}
      testID={testID}
    >
      {content}
    </Pressable>
  );
}

/**
 * A wrapped quiet line keeps its glyph on the first line, as the boards read:
 * a zero-width line of the same variant sets the height, so it grows with
 * the phone's text size.
 */
function GlyphLine({
  children,
  tone,
  variant,
}: {
  children: ReactNode;
  tone: TextTone;
  variant: TextVariant;
}) {
  return (
    <View style={styles.glyphLine}>
      <Text
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        tone={tone}
        variant={variant}
      >
        {"\u200B"}
      </Text>
      <View style={styles.glyphCentre}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  amountColumn: { alignItems: "flex-end", gap: spacing.xs },
  body: { flex: 1 },
  detail: { alignItems: "flex-start", flexDirection: "row", gap: spacing.xs },
  detailText: { flexShrink: 1 },
  foot: { alignItems: "flex-start", marginTop: spacing.xxs },
  glyphCentre: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
  glyphLine: { width: 14 },
  pressed: { opacity: 0.7 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 64,
    paddingVertical: spacing.sm,
  },
  selected: { borderRadius: radii.chosenRow, paddingHorizontal: spacing.lg },
  square: { borderRadius: 0, paddingHorizontal: spacing.md },
});
