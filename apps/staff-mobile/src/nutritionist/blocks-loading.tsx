import { Bone, spacing } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { RowCard } from "../ui/card-pieces";

/** E-N05a: the blocks to come, their heading over three days with two lines each. */
export function BlocksLoading() {
  return (
    <RowCard testID="blocks-loading">
      <View style={styles.heading}>
        <Bone height={12} width={190} />
      </View>
      {[0, 1, 2].map((row) => (
        <View key={row} style={styles.row}>
          <Bone height={16} width={32} />
          <View style={styles.lines}>
            <Bone height={16} width="42%" />
            <Bone height={12} width="74%" />
          </View>
        </View>
      ))}
    </RowCard>
  );
}

const styles = StyleSheet.create({
  heading: { paddingBottom: spacing.smd, paddingTop: spacing.mdLg },
  lines: { flex: 1, gap: 7 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    paddingVertical: spacing.mdLg,
  },
});
