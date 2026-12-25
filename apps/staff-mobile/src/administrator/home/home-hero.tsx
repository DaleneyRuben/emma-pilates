import { formatMoney } from "@pilates/api-contracts";
import { Bone, Chevron, colors, Glyph, radii, spacing, Text } from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import { useBoxSize } from "./home-box";

type Payments = { count: number; onPress: () => void; total: number };

/**
 * The payments at the top of the Administrator's Inicio (8D, owner,
 * 2026-12-24): how many wait and their total. With none, «Todo al día» only
 * when the eight boxes are up to date too; else just that no payment waits.
 */
export function HomeHero({ allCalm, payments }: { allCalm: boolean; payments: Payments }) {
  const { tablet } = useBoxSize();
  if (payments.count === 0) {
    return (
      <Pressable
        accessibilityLabel={
          allCalm ? "Todo al día. No hay pagos por confirmar" : "No hay pagos por confirmar"
        }
        accessibilityRole="button"
        // Follow-up 329: it still opens Pagos, for «Revisados».
        onPress={payments.onPress}
        style={({ pressed }) => [
          styles.block,
          styles.clear,
          !allCalm && styles.clearSmall,
          pressed && styles.pressed,
        ]}
        testID="administrator-home-all-clear"
      >
        <Glyph
          color={colors.onEmphasis}
          name="check"
          size={allCalm ? 44 : 32}
          strokeWidth={allCalm ? 1.5 : 1.7}
        />
        <View style={styles.words}>
          {allCalm ? (
            <>
              <Text tone="onRose" variant="titulo-pagina">
                Todo al día
              </Text>
              <Text tone="onRose" variant="cuerpo">
                No hay pagos por confirmar
              </Text>
            </>
          ) : (
            <Text tone="onRose" variant="titulo-seccion">
              No hay pagos por confirmar
            </Text>
          )}
        </View>
        <Chevron size={18} strokeWidth={1.7} tone="onRose" />
      </Pressable>
    );
  }
  const total = formatMoney(payments.total);
  return (
    <Pressable
      accessibilityLabel={`Por confirmar · ${payments.count} · ${total}`}
      accessibilityRole="button"
      onPress={payments.onPress}
      style={({ pressed }) => [
        styles.block,
        styles.waiting,
        tablet && styles.waitingTablet,
        pressed && styles.pressed,
      ]}
      testID="administrator-home-to-confirm"
    >
      <View style={[styles.total, tablet && styles.words]}>
        <Text tone="onRose" variant="etiqueta">
          {`Por confirmar · ${payments.count}`}
        </Text>
        <Text tone="onRose" variant="cifra-grande">
          {total}
        </Text>
      </View>
      <View style={[styles.review, tablet && styles.reviewTablet]}>
        <Text tone="onRose" variant="valor">
          Confirmar
        </Text>
        <Chevron size={16} strokeWidth={1.7} tone="onRose" />
      </View>
    </Pressable>
  );
}

/** Its place while Inicio loads. */
export function BoneHero() {
  return (
    <View style={[styles.block, styles.bones]} testID="home-hero-bone">
      <Bone height={12} width={120} />
      <Bone height={26} width={190} />
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    backgroundColor: colors.emphasis,
    borderRadius: radii.hero,
    minHeight: 112,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.xlSm,
    paddingTop: spacing.lg,
  },
  bones: { gap: spacing.md },
  clear: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.lg,
    paddingBottom: spacing.xlSm,
    paddingTop: spacing.xlSm,
  },
  clearSmall: { minHeight: 88 },
  pressed: { opacity: 0.85 },
  review: {
    alignItems: "center",
    alignSelf: "flex-end",
    flexDirection: "row",
    gap: spacing.xs,
    minHeight: 28,
  },
  reviewTablet: { alignSelf: "center" },
  total: { gap: spacing.sm },
  waiting: { justifyContent: "space-between" },
  waitingTablet: { alignItems: "center", flexDirection: "row" },
  words: { flex: 1, minWidth: 0 },
});
