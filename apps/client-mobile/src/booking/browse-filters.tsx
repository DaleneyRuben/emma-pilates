import {
  BranchPickerPill,
  Chip,
  colors,
  dayChipLabel,
  Glyph,
  PickerCheck,
  radii,
  shadows,
  spacing,
  surfaces,
  Text,
  useChosenInView,
  RowLines,
} from "@pilates/mobile-core";
import type { ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

/**
 * Walkthrough n.º 7: with one Branch, the Branch is fixed (no chevron, not
 * tappable); the picker pill appears from the second Branch.
 */
export function BranchLine({
  count,
  name,
  onToggle,
  open,
}: {
  count: number;
  name: string;
  onToggle: () => void;
  open: boolean;
}) {
  if (count > 1) return <BranchPickerPill name={name} onPress={onToggle} open={open} />;
  return (
    <View
      accessibilityLabel={`Sucursal ${name}`}
      accessible
      style={styles.branch}
      testID="branch-fixed"
    >
      <Glyph color={colors.textMuted} name="pin" size={16} strokeWidth={1.5} />
      <Text variant="compacto">
        Sucursal <Text variant="compacto-600">{name}</Text>
      </Text>
    </View>
  );
}

/**
 * C03's day strip inside the band: 64-high white tiles, today as «Hoy», the
 * chosen day in 600 with white labels (Rosa Emma). The seven days share
 * the width: 48-wide chips clipped the last one on a 411-wide Android phone
 * (MOB-074).
 */
export function DayStrip({
  booked = () => false,
  dates,
  frozen = () => false,
  onSelect,
  selected,
  today,
  trailing,
}: {
  /** Owner decision 4: a dot under each day she has a booking on. */
  booked?: (date: string) => boolean;
  dates: readonly string[];
  /** C1 B: a day inside an approved Freeze carries a lock and says so. */
  frozen?: (date: string) => boolean;
  onSelect: (date: string) => void;
  selected: string;
  today: string;
  trailing?: ReactNode;
}) {
  return (
    <View style={[styles.strip, styles.dayRow]} testID="browse-day-strip">
      {dates.map((date) => {
        const label = dayChipLabel(date);
        const isSelected = date === selected;
        const isFrozen = frozen(date);
        const isBooked = !isFrozen && booked(date);
        return (
          <Pressable
            accessibilityLabel={`${label.weekday} ${label.day}${isFrozen ? ", en pausa" : ""}${isBooked ? ", tienes una reserva" : ""}`}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            key={date}
            onPress={() => onSelect(date)}
            style={[styles.dayChip, isSelected && styles.dayChipSelected]}
            testID={`browse-day-${date}`}
          >
            <Text tone={isSelected ? "onDark" : "ink"} variant="pastilla">
              {date === today ? "Hoy" : label.weekday}
            </Text>
            <Text tone={isSelected ? "onDark" : "ink"} variant="numero-dia">
              {label.day}
            </Text>
            {isFrozen ? (
              <Glyph
                color={isSelected ? colors.onPrimary : colors.text}
                name="lock"
                size={12}
                strokeWidth={1.75}
              />
            ) : null}
            {isBooked ? (
              <View
                style={[styles.bookedDot, isSelected && styles.bookedDotSelected]}
                testID={`browse-day-dot-${date}`}
              />
            ) : null}
          </Pressable>
        );
      })}
      {trailing}
    </View>
  );
}

/**
 * C03d (FIX-031, follow-up 234): S13's «Otra» at the end of a strip whose
 * booking window is wider than seven days; a later day picked there shows
 * its number on the selected chip.
 */
export function DayStripOther({
  accessibilityLabel,
  label,
  onPress,
  selected,
}: {
  accessibilityLabel: string;
  label: string;
  onPress: () => void;
  selected: boolean;
}) {
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.dayChip, selected && styles.dayChipSelected]}
      testID="browse-day-other"
    >
      {selected ? (
        <Text tone="onDark" variant="numero-dia">
          {label}
        </Text>
      ) : (
        <Text variant="pastilla">{label}</Text>
      )}
    </Pressable>
  );
}

/**
 * C03e: the Branches on a white card under the band, the chosen one marked
 * by its check, never by weight (follow-up 285, rule 4).
 */
export function BranchSheet({
  branches,
  onSelect,
  selectedId,
}: {
  branches: readonly { address: string; id: string; name: string }[];
  onSelect: (id: string) => void;
  selectedId: string | undefined;
}) {
  return (
    <View style={styles.branchSheet}>
      <Text accessibilityRole="header" variant="titulo-seccion">
        Elige una sucursal
      </Text>
      <RowLines>
        {branches.map((branch) => (
          <Pressable
            accessibilityLabel={branch.name}
            accessibilityRole="button"
            accessibilityState={{ selected: branch.id === selectedId }}
            key={branch.id}
            onPress={() => onSelect(branch.id)}
            style={styles.branchRow}
          >
            <View style={styles.branchText}>
              <Text variant="titulo-fila">{branch.name}</Text>
              <Text variant="secundario">{branch.address}</Text>
            </View>
            <PickerCheck
              disc
              selected={branch.id === selectedId}
              testID={`picker-check-${branch.id}`}
            />
          </Pressable>
        ))}
      </RowLines>
    </View>
  );
}

/**
 * C03's Class Type filter: a row of Rosa Emma chips under the band. `wrap`
 * folds them onto more lines, as the tablet's list panel draws them (03T).
 */
export function ClassTypeStrip({
  onSelect,
  options,
  selected,
  wrap = false,
}: {
  onSelect: (id: string) => void;
  options: readonly { id: string; label: string }[];
  selected: string;
  wrap?: boolean;
}) {
  const { onChipLayout, strip } = useChosenInView(selected);
  const chips = options.map((option) => (
    <Chip
      key={option.id}
      label={option.label}
      onLayout={onChipLayout(option.id)}
      onPress={() => onSelect(option.id)}
      selected={option.id === selected}
    />
  ));
  if (wrap) {
    return (
      <View style={[styles.tabRow, styles.wrapRow]} testID="browse-class-type-strip">
        {chips}
      </View>
    );
  }
  return (
    <ScrollView
      {...strip}
      contentContainerStyle={[styles.tabRow, styles.tabRowToEdge]}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={[styles.strip, styles.toEdge]}
      testID="browse-class-type-strip"
    >
      {chips}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  bookedDot: {
    backgroundColor: colors.primary,
    borderRadius: 2.5,
    bottom: 5,
    height: 5,
    left: "50%",
    marginLeft: -2.5,
    position: "absolute",
    width: 5,
  },
  bookedDotSelected: { backgroundColor: colors.onPrimary },
  // C03i `sucursal-fija`: a plain 44 pt line on the ground, no capsule.
  branch: {
    alignItems: "center",
    alignSelf: "flex-start",
    flexDirection: "row",
    gap: spacing.sm,
    minHeight: 44,
  },
  branchRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
    minHeight: 48,
    paddingVertical: spacing.sm,
  },
  branchSheet: {
    ...surfaces.card,
    gap: spacing.xxs,
    paddingBottom: spacing.smd,
    paddingTop: spacing.mdLg,
  },
  branchText: { flex: 1, gap: spacing.xxs },
  // Kit `tira-de-dias` (audit row 25): each day a white tile with the disc
  // shadow, so it still reads on the tablet's white list panel.
  dayChip: {
    ...shadows.disc,
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: radii.inset,
    gap: 1,
    flex: 1,
    justifyContent: "center",
    minHeight: 58,
    minWidth: 0,
    paddingVertical: spacing.smd,
  },
  dayChipSelected: { backgroundColor: colors.primary },
  dayRow: { flexDirection: "row", gap: spacing.smd },
  // Horizontal strips keep their natural height: spare tablet height would
  // stretch them and an open Branch list would squash them.
  strip: { flexGrow: 0, flexShrink: 0 },
  tabRow: { alignItems: "center", flexGrow: 1, gap: spacing.smd, paddingVertical: spacing.xxs },
  // C03: the chips run to the screen's edges, past the column's side margin.
  tabRowToEdge: { paddingHorizontal: spacing.lg },
  toEdge: { marginHorizontal: -spacing.lg },
  wrapRow: { flexDirection: "row", flexGrow: 0, flexWrap: "wrap" },
});
