import {
  Chevron,
  colors,
  Glyph,
  type GlyphName,
  SectionTitle,
  spacing,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { Children, Fragment, isValidElement, type PropsWithChildren } from "react";
import { Pressable, StyleSheet, View } from "react-native";

// 02's «Accesos rápidos» (Rosa Emma C02s, C02b): a `titulo-seccion` title,
// closed Rosa empolvado tiles (1.7.0 C02) with the icon on a 40 pt 100 disc and
// a `titulo-fila` label; without a Plan, rows in one white card split by a
// hairline (audit row 18), the booking row locked while a payment is pending.
export function ShortcutSection({ children }: PropsWithChildren) {
  return (
    <View>
      <SectionTitle>Accesos rápidos</SectionTitle>
      <View style={styles.stack}>{children}</View>
    </View>
  );
}

/** Without a Plan (C02b–C02d): the rows in one white card, a hairline between them. */
export function ShortcutRows({ children }: PropsWithChildren) {
  const rows = Children.toArray(children).filter(isValidElement);
  return (
    <View style={styles.rowsCard} testID="shortcut-rows">
      {rows.map((row, index) => (
        <Fragment key={row.key ?? index}>
          {index === 0 ? null : <View style={styles.hairline} testID="shortcut-divider" />}
          {row}
        </Fragment>
      ))}
    </View>
  );
}

export function ShortcutTiles({
  children,
  stacked = false,
}: PropsWithChildren<{ stacked?: boolean }>) {
  return (
    // 02T: in the tablet's right column the tiles stand one under the other.
    <View style={[styles.tiles, stacked && styles.stacked]} testID="shortcut-tiles">
      {children}
    </View>
  );
}

function TileIcon({ color = colors.text, icon }: { color?: string; icon: GlyphName }) {
  return (
    <View style={styles.disc} testID="shortcut-disc">
      <Glyph color={color} name={icon} size={20} strokeWidth={1.7} />
    </View>
  );
}

/**
 * The locked «Reservar una clase» row without a Plan: the lock, and a note
 * only where the card above does not already say it (round 2: C02c keeps
 * it; C02d, C02n and C02n2 drop it).
 */
export function LockedShortcutRow({ label, note }: { label: string; note?: string }) {
  return (
    // The label hides the note from screen readers, so the hint carries it.
    <Pressable
      accessibilityHint={note}
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled: true }}
      disabled
      style={styles.row}
    >
      <TileIcon icon="calendar" />
      <View style={styles.rowBody}>
        <Text variant="titulo-fila">{label}</Text>
        {note === undefined ? null : <Text variant="secundario">{note}</Text>}
      </View>
      <Glyph color={colors.text} name="lock" size={18} strokeWidth={1.7} testID="shortcut-lock" />
    </Pressable>
  );
}

/**
 * A full-width white row: the icon, the label over its optional note, and a
 * chevron (C02b's rows without a Plan: one line each in round 2).
 */
export function ShortcutRow({
  hint,
  icon,
  label,
  note,
  onPress,
}: {
  hint?: string;
  icon: GlyphName;
  label: string;
  note?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityHint={hint}
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <TileIcon icon={icon} />
      <View style={styles.rowBody}>
        <Text variant="titulo-fila">{label}</Text>
        {note === undefined ? null : <Text variant="secundario">{note}</Text>}
      </View>
      <Chevron size={16} strokeWidth={1.7} testID="shortcut-row-chevron" />
    </Pressable>
  );
}

/**
 * A tile: the icon and the label, and a note only when the board draws one
 * (without a Plan). `hint` carries the live summary for screen readers.
 */
export function ShortcutTile({
  hint,
  icon,
  label,
  note,
  onPress,
  stacked = false,
}: {
  hint?: string;
  icon: GlyphName;
  label: string;
  note?: string;
  onPress: () => void;
  /** One tile under another: it keeps its own height instead of sharing the row. */
  stacked?: boolean;
}) {
  const wide = note !== undefined;
  return (
    <Pressable
      accessibilityHint={hint}
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.tile,
        stacked && styles.tileStacked,
        pressed && styles.pressed,
      ]}
    >
      <TileIcon color={colors.onEmphasis} icon={icon} />
      <View style={styles.tileBody}>
        <Text tone="onRose" variant="compacto-600">
          {label}
        </Text>
        {wide ? (
          <Text tone="onRose" variant="secundario">
            {note}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Redesign (kit `icoDisc`): the icon on a 100 disc.
  disc: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  hairline: { backgroundColor: colors.hairline, height: 1, marginHorizontal: spacing.md },
  pressed: { opacity: 0.7 },
  // Audit CB-16 (C02b fila): gap 10, padding 10/12, at least 48 pt.
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.smLg,
    minHeight: 48,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.smLg,
  },
  rowBody: { flex: 1, gap: spacing.xxs },
  rowsCard: { ...surfaces.card, overflow: "hidden" },
  stack: { gap: spacing.smLg },
  stacked: { flexDirection: "column" },
  // 1.7.0 C02 (`acceso`): a closed Rosa empolvado tile, radius 20, padding 12.
  tile: {
    ...surfaces.medio,
    alignItems: "center",
    flex: 1,
    flexDirection: "row",
    gap: spacing.smLg,
    minHeight: 44,
    padding: spacing.md,
  },
  tileStacked: { flexBasis: "auto", flexGrow: 0, flexShrink: 0 },
  tileBody: { flex: 1, gap: spacing.xxs, minWidth: 0 },
  tiles: { flexDirection: "row", gap: spacing.smLg },
});
