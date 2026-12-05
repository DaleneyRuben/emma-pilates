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
  detailLines = 1,
  detailSecond,
  detailSecondIcon,
  detailSecondLines = 1,
  detailSecondStrong = false,
  detailStrong = false,
  face,
  name,
  onPress,
  selected = false,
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
  /** Two where the line's end matters, as Pagos pendientes' time (audit E6). */
  detailLines?: 1 | 2;
  /** A second quiet line, such as the search results' email under the phone (audit SG-16). */
  detailSecond?: string;
  /** Follow-up 329: a glyph before the second line, as «Revisados»' ✓ or ✕. */
  detailSecondIcon?: GlyphName;
  /** Two where the line's end matters, as «Revisados»' decision time (follow-up 329). */
  detailSecondLines?: 1 | 2;
  /** Follow-up 329: the second line in `compacto-600`, as «Aprobado por Paola · 10:15». */
  detailSecondStrong?: boolean;
  /** The quiet line in `compacto-600` (audit SD-02), for a standing that needs her (E-D31's «QR con problema»). */
  detailStrong?: boolean;
  face?: ReactNode;
  name: string;
  onPress?: () => void;
  selected?: boolean;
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
              <Glyph
                color={selected ? colors.white : colors.text}
                name={detailIcon}
                size={14}
                strokeWidth={1.7}
              />
            )}
            <Text
              ellipsizeMode="tail"
              numberOfLines={detailLines}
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
              <Glyph
                color={selected ? colors.white : colors.text}
                name={detailSecondIcon}
                size={14}
                strokeWidth={2}
              />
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
        <Chevron size={16} strokeWidth={1.5} tone="muted" />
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
        selected && [chipStyles.boxSelected, styles.selected],
        pressed && styles.pressed,
      ]}
      testID={testID}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  amountColumn: { alignItems: "flex-end", gap: spacing.xs },
  body: { flex: 1 },
  detail: { alignItems: "center", flexDirection: "row", gap: spacing.xs },
  detailText: { flexShrink: 1 },
  pressed: { opacity: 0.7 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 64,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  selected: { borderRadius: radii.card },
});
