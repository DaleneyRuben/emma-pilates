import type { EvaluationSlotDto } from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  colors,
  formatBolivianos,
  radii,
  spacing,
  Text,
  useMountedAt,
} from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import { firstName, slotDayLabel } from "./evaluation-appointment-format";
import { clockTime } from "./evaluation-format";
import type { OpenDay } from "./evaluation-slot-picker";

const priceLabel = (slot: EvaluationSlotDto) =>
  slot.included ? "Gratis" : formatBolivianos(slot.priceCentavos);

/** «Con Gabriela · Bs 100» (C13d), leaving out what the slots do not share (C13k5). */
export function nextSlotsLine(slots: EvaluationSlotDto[]): string {
  const names = new Set(slots.map((slot) => slot.nutritionistName));
  const prices = new Set(slots.map(priceLabel));
  const lead =
    names.size === 1 ? `Con ${firstName(slots[0]?.nutritionistName ?? "")}` : "Próximos horarios";
  return prices.size === 1 ? `${lead} · ${[...prices][0]}` : lead;
}

/**
 * C5 pick C «horarios a un toque»: the next three open slots as white boxes
 * with a 400 outline (C13d, C15), each opening Confirma tu cita. A
 * Branch, Nutritionist or price the three do not share goes under the time.
 */
export function NextSlots({
  days,
  onPick,
}: {
  days: OpenDay[];
  onPick: (slot: EvaluationSlotDto) => void;
}) {
  const today = boliviaCivilDate(new Date(useMountedAt()));
  const slots = days.flatMap((day) => day.slots).slice(0, 3);
  const differs = (pick: (slot: EvaluationSlotDto) => string) => new Set(slots.map(pick)).size > 1;
  const captions = (slot: EvaluationSlotDto) => [
    ...(differs((s) => s.branchId) ? [slot.branchName] : []),
    ...(differs((s) => s.nutritionistName) ? [firstName(slot.nutritionistName)] : []),
    ...(differs(priceLabel) ? [priceLabel(slot)] : []),
  ];

  return (
    <>
      <Text variant="secundario">{nextSlotsLine(slots)}</Text>
      <View style={styles.row}>
        {slots.map((slot) => {
          const dayLabel = slotDayLabel(slot.startsAt, today);
          const time = clockTime(slot.startsAt);
          const extra = captions(slot);
          return (
            <Pressable
              accessibilityLabel={[`Turno ${dayLabel} ${time}`, ...extra].join(" · ")}
              accessibilityRole="button"
              key={slot.id}
              onPress={() => onPick(slot)}
              style={({ pressed }) => [styles.box, pressed && styles.pressed]}
            >
              <Text style={styles.line} variant="pastilla">
                {dayLabel}
              </Text>
              <Text variant="cifra">{time}</Text>
              {extra.map((caption) => (
                <Text key={caption} style={styles.line} variant="pastilla">
                  {caption}
                </Text>
              ))}
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderColor: colors.borderStrong,
    borderRadius: radii.inset,
    borderWidth: 1.5,
    flex: 1,
    gap: spacing.xxs,
    justifyContent: "center",
    minHeight: 56,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.smd,
  },
  // As wide as the box: Android rounds a tight text down and drops its last
  // word, so «jue 24» read «jue».
  line: { alignSelf: "stretch", textAlign: "center" },
  pressed: { opacity: 0.85 },
  row: { flexDirection: "row", gap: spacing.sm },
});
