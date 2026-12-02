import type { ClientSubscriptionDto } from "@pilates/api-contracts";
import { PlanRingCard } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { formatCivilDate } from "./home-format";
import { planClasses } from "./plan-classes";
import { promotionCardMaxWidth } from "./promotion-image";

type ActiveSubscription = NonNullable<ClientSubscriptionDto["subscription"]>;

function weekLine(classesLeftThisWeek: number | null | undefined): string | null {
  if (classesLeftThisWeek === null || classesLeftThisWeek === undefined) return null;
  // Said as Reservar's notice says it (review of FIX-082).
  if (classesLeftThisWeek === 0) return "ya usaste tus clases de esta semana";
  return classesLeftThisWeek === 1
    ? "esta semana te queda 1"
    : `esta semana te quedan ${classesLeftThisWeek}`;
}

/**
 * The Plan row's lines (FIX-082): the count left («25 restantes»), the plan
 * name, then the weekly cap (so 25 never reads against Reservar's 3), the
 * gift classes and the expiry.
 */
export function planRowLines(subscription: ActiveSubscription): {
  count: string;
  unit: string;
  detail: string;
  spoken: string;
} {
  const { left, breakdown } = planClasses(subscription);
  // Plan names often carry their own count («Trimestral 24 clases»), so the
  // count left says «restantes» rather than a second «clases».
  const unit = left === 1 ? "restante" : "restantes";
  const parts = [
    weekLine(subscription.classesLeftThisWeek),
    breakdown,
    `vence el ${formatCivilDate(subscription.endsOn)}`,
  ].filter((part): part is string => part !== null);
  const detail = parts.join(" · ");
  return {
    count: String(left),
    unit,
    detail: detail.charAt(0).toUpperCase() + detail.slice(1),
    spoken: `Mi plan, ${subscription.planName}, ${left === 1 ? "1 clase restante" : `${left} clases restantes`}, ${parts.join(", ")}`,
  };
}

/**
 * Inicio's Plan (redesign C02, rule 20): a white card with the ring that says
 * what is left of how many («35 de 36»), the plan's name, its detail and a
 * chevron, tappable as a whole. «Por vencer» is a label under the detail.
 */
export function PlanRow({
  expiringSoon,
  onPress,
  subscription,
}: {
  expiringSoon: boolean;
  onPress: () => void;
  subscription: ActiveSubscription;
}) {
  const { detail, spoken } = planRowLines(subscription);
  const { left } = planClasses(subscription);
  return (
    <View style={styles.capped} testID="home-plan-count">
      <PlanRingCard
        accessibilityLabel={expiringSoon ? `${spoken}, por vencer` : spoken}
        left={left}
        lines={[detail]}
        name={subscription.planName}
        of={subscription.originalClassAllowance + (subscription.extraClasses ?? 0)}
        onPress={onPress}
        state={expiringSoon ? "Por vencer" : undefined}
        testID="home-plan-card"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // Lined up with the button above it on a tablet.
  capped: { alignSelf: "flex-start", maxWidth: promotionCardMaxWidth, width: "100%" },
});
