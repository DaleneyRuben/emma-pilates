import {
  Bone,
  BoneButton,
  BoneCard,
  BoneList,
  BoneMainCard,
  BoneTitle,
  LoadingState,
  radii,
  spacing,
} from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

/** C08x: the notice line, then plan rows with a price and no thumbnail. */
export function PlansLoading() {
  return (
    <LoadingState label="Cargando planes">
      <Bone height={40} radius={radii.cell} testID="plans-loading-banner" width="100%" />
      <BoneList
        row={() => (
          <View style={styles.planRow} testID="plans-loading-row">
            <View style={styles.lines}>
              <Bone height={14} width="46%" />
              <Bone height={12} width="64%" />
            </View>
            <Bone height={20} width={64} />
          </View>
        )}
        rows={6}
      />
    </LoadingState>
  );
}

/** C09a: the plan's card, what it includes, its days, the breakdown and the button. */
export function PlanDetailLoading() {
  return (
    <LoadingState label="Cargando plan">
      <BoneMainCard height={112} />
      <BoneTitle width={120} />
      <BoneCard style={styles.includes}>
        {[0, 1, 2, 3].map((index) => (
          <View key={index} style={styles.include} testID="plan-loading-include">
            <Bone height={18} radius={9} width={18} />
            <Bone height={12} width="70%" />
          </View>
        ))}
      </BoneCard>
      <BoneTitle width={140} />
      <View style={styles.days}>
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <Bone height={64} key={index} radius={radii.cell} testID="plan-loading-day" width={50} />
        ))}
      </View>
      <BoneTitle width={100} />
      <Bone height={120} radius={radii.card} width="100%" />
      <BoneButton />
    </LoadingState>
  );
}

const styles = StyleSheet.create({
  days: { flexDirection: "row", gap: spacing.smd },
  include: { alignItems: "center", flexDirection: "row", gap: spacing.smLg, paddingVertical: 9 },
  includes: { paddingHorizontal: spacing.mdLg, paddingVertical: spacing.smd },
  lines: { flex: 1, gap: 7 },
  planRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.smLg,
    paddingHorizontal: spacing.mdLg,
    paddingVertical: 11,
  },
});
