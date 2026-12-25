import { formatListDate, type ClientOverviewDto } from "@pilates/api-contracts";
import { colors, spacing, StatePill, surfaces, Text } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { bookableClasses, planToStartLabel } from "./bookable-classes";

type Subscription = NonNullable<ClientOverviewDto["subscription"]["subscription"]>;

// E-C08 / C11: only when it ends; the figure above already counts the classes.
function endsLine(subscription: Subscription, active: boolean): string {
  return `${active ? "Vence" : "Venció"} el ${formatListDate(subscription.endsOn)}`;
}

// An ended plan's leftovers cannot be booked, so they are not «disponibles».
function unitLabel(count: number, active: boolean): string {
  if (!active) return count === 1 ? "clase sin usar" : "clases sin usar";
  return count === 1 ? "clase disponible" : "clases disponibles";
}

/**
 * Staff pick E4 A (E-C08): S06's Plan as the screen's 600 hero, white text. The
 * name as an `etiqueta` and «Activa» while it runs, the classes she can still
 * book in `cifra-grande` with their unit in `destacado`, when the plan ends,
 * her extra or campaign classes, and the next Plan when one is already paid.
 */
export function ClientPlanCard({
  active,
  nextPlan,
  paused = false,
  startsLater = false,
  subscription,
}: {
  active: boolean;
  nextPlan: Subscription | null;
  /** «En pausa» from the first day of either pause to its last (E-C20). */
  paused?: boolean;
  /** Boards E1-ficha: paid, with its first day still ahead. */
  startsLater?: boolean;
  subscription: Subscription;
}) {
  const available = bookableClasses(subscription);
  return (
    <View style={styles.card} testID="client-plan-card">
      <View style={styles.top}>
        <Text style={styles.plan} tone="onRose" variant="etiqueta">
          {subscription.planName}
        </Text>
        {/* Redesign E-C08: «Activa» as a plain label; E-C11 draws none once it ended. */}
        {active ? (
          <StatePill tone="onRose">
            {startsLater ? planToStartLabel : paused ? "En pausa" : "Activa"}
          </StatePill>
        ) : null}
      </View>
      <View style={styles.count}>
        <Text tone="onRose" variant="cifra-grande">
          {String(available)}
        </Text>
        <Text style={styles.unit} tone="onRose" variant="destacado">
          {unitLabel(available, active)}
        </Text>
      </View>
      {startsLater ? (
        <Text tone="onRose" variant="cuerpo">
          {`Empieza el ${formatListDate(subscription.startsOn)}`}
        </Text>
      ) : null}
      <Text tone="onRose" variant="compacto">
        {endsLine(subscription, active)}
      </Text>
      {subscription.extraClassesLine ? (
        <Text tone="onRose" variant="cuerpo">
          {subscription.extraClassesLine}
        </Text>
      ) : null}
      {nextPlan === null ? null : (
        <>
          <View style={styles.rule} testID="client-plan-next-rule" />
          {/* E-C09: which Plan is paid, with no sentence about selling. */}
          <Text style={styles.next} tone="onRose" variant="compacto">
            {`Próximo plan ya pagado: ${nextPlan.planName}, desde el ${formatListDate(nextPlan.startsOn)}.`}
          </Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // Board E-C09: 12 under the rule.
  next: { marginTop: spacing.smd },
  card: {
    ...surfaces.emphasis,
    gap: spacing.smd,
    paddingHorizontal: spacing.xlSm,
    paddingBottom: spacing.lgXl,
    paddingTop: spacing.lg,
  },
  count: {
    alignItems: "baseline",
    flexDirection: "row",
    gap: spacing.smLg,
    marginTop: spacing.smd,
  },
  plan: { flex: 1 },
  rule: { backgroundColor: colors.border, height: 1, marginTop: spacing.sm },
  top: { alignItems: "center", flexDirection: "row", gap: spacing.md },
  unit: { flexShrink: 1 },
});
