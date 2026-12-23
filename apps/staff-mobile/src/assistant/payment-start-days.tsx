import { formatListDate } from "@pilates/api-contracts";
import {
  addCivilDays,
  nextPlanStartOptions,
  openingAhead,
  spacing,
  StartDateStrip,
  startDateOptions,
  surfaces,
  Text,
  useStudioRules,
} from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";

/**
 * Whether «Empieza» has its days (a first plan's wait for the studio's rules)
 * and the first of them: today, or the opening day while it is ahead.
 */
export function usePaymentStartDays(
  renewalStartsOn: string | undefined,
  today: string,
): { firstDay: string; hasDays: boolean } {
  const studioRules = useStudioRules(useStaffFetcher());
  return {
    firstDay: renewalStartsOn ?? openingAhead(today, studioRules?.openingDate ?? null) ?? today,
    hasDays: renewalStartsOn !== undefined || studioRules !== undefined,
  };
}

/**
 * Staff pick E3 C: «Empieza» as a strip of days. A first Plan offers the
 * studio's window from today, or from the opening day while it is ahead
 * (ADR-0018), which its line names; a next Plan (booking ADR-0013) offers the day
 * after the current end through 28 days after it, notes that end beside the
 * title and says the last day under the strip (E-P04). The strip sits on its
 * own closed card, where it fades before the border (E-P02, 344u).
 */
export function PaymentStartDays({
  discount,
  onSelect,
  renewalStartsOn,
  selected,
  today,
}: {
  /** The last day that keeps her discount, once her plan ended (idea 9). */
  discount: { day: string; percent: number } | null;
  onSelect: (date: string) => void;
  renewalStartsOn: string | undefined;
  selected: string;
  today: string;
}) {
  const studioRules = useStudioRules(useStaffFetcher());
  const discountLine =
    discount === null ? null : (
      <Text variant="cuerpo">
        {`Con ${discount.percent} % de descuento, hasta el ${formatListDate(discount.day)}.`}
      </Text>
    );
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
        {discountLine}
      </View>
    );
  }
  if (studioRules === undefined) return null;
  const opening = openingAhead(today, studioRules.openingDate);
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
      {discountLine}
      {opening === null ? null : (
        <Text variant="cuerpo">{`El estudio abre el ${formatListDate(opening)}.`}</Text>
      )}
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
