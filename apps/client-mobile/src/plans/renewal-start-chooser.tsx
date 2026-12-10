import { formatListDate } from "@pilates/api-contracts";
import {
  nextPlanStartOptions,
  spacing,
  StartDateStrip,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

/**
 * Round 2 (C09r): the next Plan's «Fecha de inicio» (booking ADR-0013, from
 * the day after the current end through 28 days after it) and one line with
 * the window, «Puedes empezar entre el jue 25 feb y el mié 24 mar.». The
 * Client's own copy of core's NextPlanStartChooser, whose longer line staff
 * screens may still want.
 */
export function RenewalStartChooser({
  firstDay,
  onSelect,
  selected,
}: {
  firstDay: string;
  onSelect: (date: string) => void;
  selected: string;
}) {
  const options = nextPlanStartOptions(firstDay);
  const last = options[options.length - 1]?.date ?? firstDay;
  return (
    <View style={styles.block}>
      <StartDateStrip onSelect={onSelect} options={options} selected={selected} />
      {/* A sentence never sits straight on 100: its own white card (audit d6). */}
      <View style={styles.lineCard} testID="next-plan-start-line">
        <Text variant="cuerpo">
          {`Puedes empezar entre el ${formatListDate(firstDay)} y el ${formatListDate(last)}.`}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: spacing.md },
  lineCard: { ...surfaces.card, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
});
