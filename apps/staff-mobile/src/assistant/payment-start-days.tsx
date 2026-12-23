import { formatListDate } from "@pilates/api-contracts";
import {
  addCivilDays,
  nextPlanStartOptions,
  spacing,
  StartDateStrip,
  startDateOptions,
  surfaces,
  Text,
  useStudioRules,
} from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";

/** Whether «Empieza» has its days: a first plan's wait for the studio's rules. */
export function usePaymentStartDays(renewalStartsOn: string | undefined): boolean {
  const studioRules = useStudioRules(useStaffFetcher());
  return renewalStartsOn !== undefined || studioRules !== undefined;
}

/**
 * Staff pick E3 C: «Empieza» as a strip of days. A first Plan offers the
 * studio's window from today; a next Plan (booking ADR-0013) offers the day
 * after the current end through 28 days after it, notes that end beside the
 * title and says the last day under the strip (E-P04). The strip sits on its
 * own closed card, where it fades before the border (E-P02, 344u).
 */
export function PaymentStartDays({
  onSelect,
  renewalStartsOn,
  selected,
  today,
}: {
  onSelect: (date: string) => void;
  renewalStartsOn: string | undefined;
  selected: string;
  today: string;
}) {
  const studioRules = useStudioRules(useStaffFetcher());
  if (renewalStartsOn !== undefined) {
    const options = nextPlanStartOptions(renewalStartsOn);
    const last = options[options.length - 1]?.date ?? renewalStartsOn;
    return (
      <View style={styles.block} testID="payment-start-days">
        <StartDateStrip
          inCard
          aside={`el actual vence el ${formatListDate(addCivilDays(renewalStartsOn, -1))}`}
          onSelect={onSelect}
          options={options}
          selected={selected}
          title="Empieza"
        />
        <Text variant="cuerpo">{`Se puede elegir hasta el ${formatListDate(last)}.`}</Text>
      </View>
    );
  }
  if (studioRules === undefined) return null;
  return (
    <View style={styles.block} testID="payment-start-days">
      <StartDateStrip
        inCard
        onSelect={onSelect}
        options={startDateOptions({
          today,
          startDateLimitDays: studioRules.startDateLimitDays,
          openingDate: studioRules.openingDate,
        })}
        selected={selected}
        title="Empieza"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    ...surfaces.outlined,
    gap: spacing.md,
    overflow: "hidden",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.mdLg,
  },
});
