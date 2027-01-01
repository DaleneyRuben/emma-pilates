import { useState } from "react";
import { type LayoutChangeEvent, Pressable, ScrollView, StyleSheet, View } from "react-native";

import { dayChipLabel } from "../time/session-format";
import { CardStrip } from "../ui/card-strip";
import { SectionTitle } from "../ui/section-title";
import { useWideScreen } from "../ui/tablet-layout";
import { Text } from "../ui/text";
import { colors, radii, shadows, spacing } from "../ui/tokens";
import { startDateOptions, type StartDateOption } from "./start-date-options";

/**
 * C09 and S10 on v2: «Fecha de inicio» as the section title, then Lino tiles
 * with the day in cifra between the weekday and the month (72 high, follow-up
 * 256 § 1) and the chosen one in Palo de rosa.
 */
export function StartDateChooser({
  today,
  startDateLimitDays,
  openingDate,
  selected,
  onSelect,
}: {
  today?: string;
  startDateLimitDays: number;
  openingDate: string | null;
  selected: string;
  onSelect: (date: string) => void;
}) {
  const options = startDateOptions({ today, startDateLimitDays, openingDate });

  return <StartDateStrip onSelect={onSelect} options={options} selected={selected} />;
}

/**
 * The «Fecha de inicio» title and its row of day tiles, for any set of days.
 * Staff pick E3 C titles it «Empieza» and notes the current Plan's end in
 * `aside`, beside the title. On their closed card (`inCard`) the days have a
 * thin outline and the strip fades before the border (344u). On a phone's
 * page the strip runs to the screen's edges, past the side margin (C09).
 */
export function StartDateStrip({
  aside,
  inCard = false,
  options,
  selected,
  title = "Fecha de inicio",
  onSelect,
}: {
  aside?: string;
  inCard?: boolean;
  options: StartDateOption[];
  selected: string;
  title?: string;
  onSelect: (date: string) => void;
}) {
  const Strip = inCard ? CardStrip : ScrollView;
  const wide = useWideScreen();
  const toEdges = !wide && !inCard;
  // On a tablet's page the strip ends in the middle of the ground, so its days
  // share the width: the last one in view is whole, and it scrolls by whole days.
  const [width, setWidth] = useState(0);
  const tile = wide && !inCard && width > 0 ? wholeDayWidth(width) : undefined;
  // E-P02, E-P04: on its closed card the title is in small capitals.
  const heading = inCard ? (
    <Text accessibilityRole="header" style={styles.cardTitle} variant="etiqueta">
      {title}
    </Text>
  ) : (
    <SectionTitle>{title}</SectionTitle>
  );
  return (
    <View>
      {aside === undefined ? (
        heading
      ) : (
        <View style={styles.titleRow}>
          {heading}
          {/* Small text on a white capsule, never straight on 100 (audit d7);
              on the white card it is plain (E-P04). */}
          <View style={[styles.aside, inCard && styles.asideInCard]} testID="start-date-aside">
            <Text style={styles.asideText} variant="secundario">
              {aside}
            </Text>
          </View>
        </View>
      )}
      <Strip
        contentContainerStyle={[styles.row, toEdges && styles.rowToEdges]}
        {...(inCard ? null : { horizontal: true })}
        {...(tile === undefined
          ? null
          : { decelerationRate: "fast" as const, snapToInterval: tile + spacing.smd })}
        onLayout={({ nativeEvent }: LayoutChangeEvent) => setWidth(nativeEvent.layout.width)}
        showsHorizontalScrollIndicator={false}
        style={toEdges && styles.toEdges}
        testID="start-date-chooser"
      >
        {options.map((option) => (
          <StartDateChip
            key={option.date}
            option={option}
            outlined={inCard}
            selected={option.date === selected}
            width={tile}
            onSelect={onSelect}
          />
        ))}
      </Strip>
    </View>
  );
}

/** Redesign C09: a day's own width. */
const dayWidth = 50;

// Verification n.º 42 (follow-up 256 § 1): a strip can cross months, so each
// day names its month, short under the number and in full for VoiceOver.
const months = [
  ["ene", "enero"],
  ["feb", "febrero"],
  ["mar", "marzo"],
  ["abr", "abril"],
  ["may", "mayo"],
  ["jun", "junio"],
  ["jul", "julio"],
  ["ago", "agosto"],
  ["sep", "septiembre"],
  ["oct", "octubre"],
  ["nov", "noviembre"],
  ["dic", "diciembre"],
] as const;

/** The width that lets as many whole days as fit fill a row this wide. */
export function wholeDayWidth(row: number): number {
  const days = Math.max(1, Math.floor((row + spacing.smd) / (dayWidth + spacing.smd)));
  return (row + spacing.smd) / days - spacing.smd;
}

const monthOf = (civilDate: string) => months[Number(civilDate.slice(5, 7)) - 1] ?? months[0];

function StartDateChip({
  option,
  outlined,
  selected,
  width,
  onSelect,
}: {
  option: StartDateOption;
  outlined: boolean;
  selected: boolean;
  width: number | undefined;
  onSelect: (date: string) => void;
}) {
  const chip = dayChipLabel(option.date);
  const weekday = option.weekday === "" ? chip.weekday : option.weekday;
  const { day } = chip;
  const [shortMonth, month] = monthOf(option.date);
  // The chosen tile changes ground and tone, never weight.
  const tone = selected ? "onDark" : "ink";

  return (
    <Pressable
      accessibilityLabel={`${weekday} ${day} de ${month}`}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={() => onSelect(option.date)}
      style={[
        styles.chip,
        outlined && styles.outlined,
        selected && styles.chipSelected,
        width !== undefined && { width },
      ]}
      testID={`start-date-${option.date}`}
    >
      <Text tone={tone} variant="pastilla">
        {weekday}
      </Text>
      <Text tone={tone} variant="numero-dia">
        {day}
      </Text>
      <Text tone={tone} variant="pastilla">
        {shortMonth}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  aside: {
    backgroundColor: colors.card,
    borderRadius: radii.inset,
    flexShrink: 1,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.smLg,
    paddingVertical: spacing.xs,
  },
  asideInCard: {
    backgroundColor: "transparent",
    marginBottom: 0,
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  asideText: { textAlign: "right" },
  cardTitle: { marginBottom: spacing.smLg },
  // Redesign C09: 50 wide, 60 high, radius 14, the disc shadow.
  chip: {
    ...shadows.disc,
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: radii.cell,
    gap: 1,
    minHeight: 60,
    justifyContent: "center",
    minWidth: dayWidth,
    paddingHorizontal: spacing.xs,
    paddingVertical: 5,
  },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  outlined: { borderColor: colors.borderSoft, borderWidth: 1 },
  row: { gap: spacing.smd, paddingBottom: spacing.xs, paddingTop: spacing.xxs },
  rowToEdges: { paddingHorizontal: spacing.lg },
  titleRow: {
    alignItems: "baseline",
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
  },
  toEdges: { marginHorizontal: -spacing.lg },
});
