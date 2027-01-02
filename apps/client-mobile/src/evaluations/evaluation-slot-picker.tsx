import type { EvaluationAvailabilityDto, EvaluationSlotDto } from "@pilates/api-contracts";
import {
  CardStrip,
  chipStyles,
  colors,
  dayChipLabel,
  formatBolivianos,
  maxTextScale,
  PersonAvatar,
  radii,
  spacing,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";

import { capitalized, clockTime, evaluationDate } from "./evaluation-format";

/** «Equipetrol», the longest name of a branch, in `pastilla` at the normal text size. */
const longestName = 60;
/** What a third of the card loses to paddings, outlines and the card's own margins. */
const aroundThirds = 58;
const aroundName = 23;

/** CLI-063: whether three turnos in a row leave room for a name without parting it. */
function useNamesFitThirds(): boolean {
  const { fontScale, width } = useWindowDimensions();
  const room = (width - aroundThirds) / 3 - aroundName;
  return room >= longestName * Math.min(fontScale, maxTextScale);
}

export type OpenDay = { date: string; slots: EvaluationSlotDto[] };

/**
 * The days with a bookable slot, leaving out the slot she already holds and,
 * for a new one, those her plan does not reach: she would pay and be refused.
 */
export const openDays = (
  availability: EvaluationAvailabilityDto,
  currentSlotId?: string,
  withinPlan = false,
): OpenDay[] =>
  availability.days
    .map((day) => ({
      date: day.date,
      slots: day.slots.filter(
        (slot) =>
          slot.bookable &&
          slot.id !== currentSlotId &&
          !(withinPlan && slot.coveredByPlan === false),
      ),
    }))
    .filter((day) => day.slots.length > 0);

/** One Nutritionist holds every open slot, so her row names her. */
export function hasSoleNutritionist(days: OpenDay[]): boolean {
  const names = new Set(days.flatMap((day) => day.slots).map((slot) => slot.nutritionistName));
  return names.size === 1;
}

export function SoleNutritionist({ days }: { days: OpenDay[] }) {
  const openSlots = days.flatMap((day) => day.slots);
  if (!hasSoleNutritionist(days)) return null;
  return (
    <NutritionistCard
      branchName={openSlots[0]?.branchName ?? ""}
      name={openSlots[0]?.nutritionistName ?? ""}
    />
  );
}

function NutritionistCard({ branchName, name }: { branchName: string; name: string }) {
  return (
    <View style={styles.nutritionist} testID="evaluation-nutritionist">
      <PersonAvatar name={name} photoUri={null} size={40} />
      <View style={styles.nutritionistText}>
        <Text variant="titulo-fila">{name}</Text>
        <Text variant="secundario">{`Nutricionista · 45 min · ${branchName}`}</Text>
      </View>
    </View>
  );
}

/**
 * C13's day chips and slot grid on one white card, with the section's note at
 * its foot. The Nutritionist's card (`SoleNutritionist`) goes above it.
 */
export function EvaluationSlotPicker({
  days,
  footer,
  onPick,
  plain = false,
}: {
  days: OpenDay[];
  /** The note under the slots, inside the card. */
  footer?: ReactNode;
  /** Already inside a white card («¿Otra evaluación?» opened): no card of its own. */
  plain?: boolean;
  onPick: (slot: EvaluationSlotDto) => void;
}) {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const selected = days.find((day) => day.date === selectedDate) ?? days[0];
  const openSlots = days.flatMap((day) => day.slots);
  const nutritionists = new Set(openSlots.map((slot) => slot.nutritionistName));
  const branches = new Set(openSlots.map((slot) => slot.branchId));
  // Walkthrough finding 100: with free and paid slots open, each says which.
  const mixedPrices =
    openSlots.some((slot) => slot.included) && openSlots.some((slot) => !slot.included);
  const named = branches.size > 1 || nutritionists.size > 1;
  const column = useNamesFitThirds() || !named ? styles.third : styles.half;
  const priceLabel = (slot: EvaluationSlotDto) =>
    slot.included ? "Gratis" : formatBolivianos(slot.priceCentavos);
  const slotLabel = (slot: EvaluationSlotDto) =>
    [
      clockTime(slot.startsAt),
      ...(branches.size > 1 ? [slot.branchName] : []),
      ...(nutritionists.size > 1 ? [slot.nutritionistName] : []),
      ...(mixedPrices ? [priceLabel(slot)] : []),
    ].join(" · ");

  return (
    <View style={plain ? styles.plain : styles.card} testID="evaluation-slot-card">
      <Text accessibilityRole="header" variant="titulo-seccion">
        Días disponibles
      </Text>
      <CardStrip
        contentContainerStyle={styles.days}
        inset={spacing.lg}
        testID="evaluation-day-strip"
      >
        {days.map((day) => {
          const chip = dayChipLabel(day.date);
          const isSelected = day.date === selected?.date;
          return (
            <Pressable
              accessibilityLabel={`${chip.weekday} ${chip.day}`}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              key={day.date}
              onPress={() => setSelectedDate(day.date)}
              style={[styles.day, chipStyles.box, isSelected && chipStyles.boxSelected]}
            >
              <Text tone={isSelected ? "onDark" : "ink"} variant="pastilla">
                {chip.weekday}
              </Text>
              <Text tone={isSelected ? "onDark" : "ink"} variant="numero-dia">
                {chip.day}
              </Text>
            </Pressable>
          );
        })}
      </CardStrip>
      {selected !== undefined ? (
        <>
          <View style={styles.dayHeader}>
            <Text style={styles.dayTitle} variant="titulo-seccion">
              {capitalized(evaluationDate(selected.slots[0]?.startsAt ?? ""))}
            </Text>
            <Text variant="pastilla">
              {selected.slots.length === 1 ? "1 horario" : `${selected.slots.length} horarios`}
            </Text>
          </View>
          <View style={styles.grid}>
            {selected.slots.map((slot) => (
              <View key={slot.id} style={column}>
                <Pressable
                  accessibilityLabel={`Horario ${slotLabel(slot)}`}
                  accessibilityRole="button"
                  onPress={() => onPick(slot)}
                  style={styles.slot}
                >
                  <Text variant="cifra">{clockTime(slot.startsAt)}</Text>
                  {branches.size > 1 ? (
                    <Text style={styles.centred} variant="pastilla">
                      {slot.branchName}
                    </Text>
                  ) : null}
                  {nutritionists.size > 1 ? (
                    <Text style={styles.centred} variant="pastilla">
                      {slot.nutritionistName}
                    </Text>
                  ) : null}
                  {mixedPrices ? <Text variant="pastilla">{priceLabel(slot)}</Text> : null}
                </Pressable>
              </View>
            ))}
          </View>
        </>
      ) : null}
      {footer}
    </View>
  );
}

const styles = StyleSheet.create({
  // 344u: closed like the tiles; the day strip stops before its border and fades.
  card: {
    ...surfaces.outlined,
    gap: spacing.smLg,
    overflow: "hidden",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.mdLg,
  },
  centred: { textAlign: "center" },
  plain: { gap: spacing.smLg },
  // C13's day chips: 48 × 60, white with a 400 outline, the chosen one 600.
  day: {
    alignItems: "center",
    borderRadius: radii.inset,
    gap: spacing.xxs,
    height: 60,
    justifyContent: "center",
    width: 48,
  },
  dayHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: spacing.xs,
  },
  dayTitle: { flexShrink: 1 },
  days: { gap: spacing.sm },
  // Thirds with their gap inside them: a gap beside percentages sent the third down.
  grid: { flexDirection: "row", flexWrap: "wrap", margin: -spacing.xs },
  half: { padding: spacing.xs, width: "50%" },
  third: { padding: spacing.xs, width: "33.33%" },
  nutritionist: {
    ...surfaces.card,
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  nutritionistText: { flex: 1, gap: spacing.xxs },
  // C13's slots: 56 high, white with a 1.5 400 outline, the time in `cifra`.
  slot: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderColor: colors.borderStrong,
    borderRadius: radii.inset,
    borderWidth: 1.5,
    // CLI-063: as tall as the tallest of its row.
    flexGrow: 1,
    justifyContent: "center",
    minHeight: 56,
    paddingHorizontal: spacing.smd,
    paddingVertical: spacing.xs,
    width: "100%",
  },
});
