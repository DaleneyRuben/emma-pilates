import {
  colors,
  ConfirmationSheet,
  Glyph,
  PrimaryButton,
  spacing,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

const title = "Necesitas un plan activo";
const note = "Con el plan trimestral, la primera evaluación del trimestre es gratis.";

/**
 * C13b (follow-up 294 §2): with no Plan that covers an Evaluation she sees
 * the real times; this card stands in for the Plan's offer above them.
 */
export function NoPlanNotice({ onPlans }: { onPlans: () => void }) {
  return (
    <View style={styles.card} testID="evaluation-no-plan-notice">
      <View style={styles.row}>
        <Glyph color={colors.text} name="lock" size={20} strokeWidth={1.7} />
        <View style={styles.text}>
          <Text variant="titulo-fila">{title}</Text>
          <Text variant="secundario">{note}</Text>
        </View>
      </View>
      <PrimaryButton label="Ver planes" onPress={onPlans} size="compact" />
    </View>
  );
}

/** C13b2: a time she taps without a Plan says so and never books. */
export function NoPlanSheet({
  onDismiss,
  onPlans,
  visible,
}: {
  onDismiss: () => void;
  onPlans: () => void;
  visible: boolean;
}) {
  return (
    <ConfirmationSheet
      confirmLabel="Ver planes"
      note={note}
      onConfirm={onPlans}
      onDismiss={onDismiss}
      testID="evaluation-no-plan-sheet"
      title={title}
      tone="primary"
      visible={visible}
    />
  );
}

const styles = StyleSheet.create({
  card: { ...surfaces.card, gap: spacing.smd, padding: spacing.lg },
  row: { alignItems: "flex-start", flexDirection: "row", gap: spacing.smd },
  text: { flex: 1, gap: spacing.xxs },
});
