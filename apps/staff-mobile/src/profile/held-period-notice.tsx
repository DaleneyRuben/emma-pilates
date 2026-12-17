import { NoticeRow, OutlinedButton, spacing } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

/**
 * AFT-027 (E-M01q, option A): under the card of a period a missing
 * Attendance holds, a neutral aviso and «Guardar asistencia» with an
 * outline, never a disabled button.
 */
export function HeldPeriodNotice({ onSave, text }: { onSave: () => void; text: string }) {
  return (
    <View style={styles.foot} testID="pay-held-period">
      <NoticeRow icon="info" message={text} />
      <OutlinedButton label="Guardar asistencia" onPress={onSave} />
    </View>
  );
}

const styles = StyleSheet.create({
  foot: { gap: spacing.sm },
});
