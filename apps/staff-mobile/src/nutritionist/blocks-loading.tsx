import { Bone, spacing } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { RowCard } from "../ui/card-pieces";
import { AvailabilityBlockRow } from "./availability-block-row";

/** E-N05a: the blocks to come, their heading over three days with two lines each. */
export function BlocksLoading() {
  return (
    <View>
      <View style={styles.heading}>
        <Bone height={12} width={190} />
      </View>
      {/* STB-044: the lines of the list itself, from the blocks' words on. */}
      <RowCard inset={AvailabilityBlockRow.rowLine} testID="blocks-loading">
        {[0, 1, 2].map((row) => (
          <View key={row} style={styles.row}>
            <View style={styles.day}>
              <Bone height={16} width={32} />
            </View>
            <View style={styles.lines}>
              <Bone height={16} width="42%" />
              <Bone height={12} width="74%" />
            </View>
          </View>
        ))}
      </RowCard>
    </View>
  );
}

const styles = StyleSheet.create({
  day: { width: 40 },
  heading: { paddingBottom: spacing.smd, paddingTop: spacing.mdLg },
  lines: { flex: 1, gap: 7 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    paddingVertical: spacing.mdLg,
  },
});
