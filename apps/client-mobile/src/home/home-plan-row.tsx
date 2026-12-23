import { type ClientSubscriptionDto, useGetCurrentClientHome } from "@pilates/api-contracts";
import { boliviaCivilDate, PlanRingCard } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { useClientFetcher } from "../client-fetcher";
import { planCardSubtitle, planCardTitle } from "./plan-card-copy";
import { planCount } from "./plan-classes";
import { startsOnLine } from "./plan-to-start-card";
import { promotionCardMaxWidth } from "./promotion-image";

type ActiveSubscription = NonNullable<ClientSubscriptionDto["subscription"]>;

/**
 * Inicio's Plan (redesign C02, follow-up 332): a white card with the ring that
 * says what is left of how many («35 de 36»), the plan's name (or how soon it
 * ends, C02q), one subtitle from the home summary and a chevron, tappable as
 * a whole. No weekly line, recommendation or end date.
 */
export function PlanRow({
  closed,
  frozen = false,
  onPress,
  ranOut = false,
  startsLater = false,
  subscription,
}: {
  /** The studio has not opened booking. */
  closed: boolean;
  /** Follow-up 334 (C02g): today falls in an approved freeze. */
  frozen?: boolean;
  onPress: () => void;
  /** Idea 13: nothing left to book, so the line says that over the week's count. */
  ranOut?: boolean;
  /** Board I1-inicio-reservada: her Plan has not started, so the line gives its day. */
  startsLater?: boolean;
  subscription: ActiveSubscription;
}) {
  const fetcher = useClientFetcher();
  const summary = useGetCurrentClientHome({ fetcher, query: { refetchOnMount: "always" } });
  const home = summary.data?.status === 200 ? summary.data.data : undefined;
  const today = boliviaCivilDate(new Date());
  // Inicio draws this card only for a Plan that still runs or is yet to start.
  const { left, of } = planCount(subscription, "active");
  const title = startsLater
    ? subscription.planName
    : planCardTitle(subscription.planName, subscription.endsOn, today);
  const subtitle = startsLater
    ? startsOnLine(subscription.startsOn)
    : planCardSubtitle({ closed, frozen, home, left, ranOut, today });
  const spoken = [
    "Mi plan",
    subscription.planName,
    `${left} de ${of} clases`,
    ...(title === subscription.planName ? [] : [title]),
    subtitle,
  ].join(", ");
  return (
    <View style={styles.capped} testID="home-plan-count">
      <PlanRingCard
        accessibilityLabel={spoken}
        left={left}
        lines={[subtitle]}
        name={title}
        of={of}
        onPress={onPress}
        testID="home-plan-card"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // Lined up with the button above it on a tablet.
  capped: { alignSelf: "flex-start", maxWidth: promotionCardMaxWidth, width: "100%" },
});
