import type { ClientSubscriptionSummaryDto, StudioRulesDto } from "@pilates/api-contracts";
import {
  bookingClosedUntil,
  bookingNoticeLine,
  bookingOpensOn,
  bookingWindowDays,
  illustrations,
  MainCard,
  OutlinedButton,
  PrimaryButton,
  spacing,
  useWideScreen,
} from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { formatCivilDate } from "./home-format";
import { promotionCardMaxWidth } from "./promotion-image";

export const planToStartLabel = "Por empezar";

/** «Empieza el lun 30 nov». */
export const startsOnLine = (startsOn: string): string => `Empieza el ${formatCivilDate(startsOn)}`;

/** The first day she can book in that Plan, or null while the studio has not opened booking. */
export const bookingOpensForPlan = (
  startsOn: string,
  rules: StudioRulesDto | undefined,
): string | null =>
  bookingClosedUntil(rules) === null ? bookingOpensOn(startsOn, bookingWindowDays(rules)) : null;

/**
 * Before her first class enters the booking window: from which day she can
 * book. Null while the studio has not opened booking: no day can be promised.
 * Once `open`, that she can; `first` when no Plan of hers ended before.
 */
export const bookingOpensLine = (opensOn: string | null, open = false, first = true): string => {
  if (open) return `Ya puedes reservar tu ${first ? "primera" : "próxima"} clase.`;
  return opensOn === null
    ? bookingNoticeLine
    : `Podrás reservar desde el ${formatCivilDate(opensOn)}.`;
};

/**
 * Inicio's main card for a paid Plan that starts later (owner 2026-12-23,
 * boards I1-inicio): its day, and booking as the solid action once its first
 * classes are open. Until then «Mi plan» is the one button.
 */
export function PlanToStartCard({
  first,
  onBook,
  onDetail,
  open,
  opensOn,
  plan,
}: {
  /** No Plan of hers ended before this one. */
  first: boolean;
  onBook: () => void;
  onDetail: () => void;
  open: boolean;
  opensOn: string | null;
  plan: ClientSubscriptionSummaryDto;
}) {
  const wide = useWideScreen();
  const detail = { label: "Mi plan", onPress: onDetail, testID: "home-plan-detail" };
  return (
    <View style={styles.capped} testID="home-plan-to-start">
      <MainCard
        eyebrow={`Tu plan · ${plan.planName}`}
        figure={{
          bottom: 6,
          right: wide ? 0 : -70,
          source: illustrations.cobraWhite,
          width: 160,
        }}
        lines={[{ text: bookingOpensLine(opensOn, open, first) }]}
        textWidth={wide ? 460 : 300}
        title={startsOnLine(plan.startsOn)}
      />
      {open ? (
        <>
          <PrimaryButton label="Reservar una clase" onPress={onBook} testID="home-book" />
          <OutlinedButton {...detail} />
        </>
      ) : (
        <PrimaryButton {...detail} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  capped: {
    alignSelf: "flex-start",
    gap: spacing.md,
    maxWidth: promotionCardMaxWidth,
    width: "100%",
  },
});
