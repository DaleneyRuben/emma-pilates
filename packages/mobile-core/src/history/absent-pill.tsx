import { StyleSheet, View } from "react-native";

import { Text } from "../ui/text";
import { colors, spacing } from "../ui/tokens";

/**
 * Item 11 (owner, option A, board A-etiqueta): the outline label on a class
 * she missed, a rosa 400 rule around «No asististe».
 */
export function AbsentPill({ toStaff = false }: { toStaff?: boolean }) {
  return (
    <View style={styles.pill} testID="class-history-absent">
      <Text numberOfLines={1} variant="pastilla">
        {toStaff ? "No asistió" : "No asististe"}
      </Text>
    </View>
  );
}

/** What a screen reader adds to a missed class's row. */
export const absentLabel = (toStaff: boolean) => (toStaff ? "no asistió" : "no asististe");

const styles = StyleSheet.create({
  pill: {
    borderColor: colors.border,
    borderRadius: 999,
    borderWidth: 1.5,
    flexShrink: 0,
    paddingHorizontal: spacing.smLg,
    paddingVertical: spacing.xs,
  },
});
