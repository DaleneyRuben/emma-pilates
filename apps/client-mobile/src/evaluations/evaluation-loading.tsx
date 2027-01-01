import {
  Bone,
  BoneCard,
  BoneDiscRow,
  BoneTitle,
  LoadingState,
  radii,
  spacing,
  surfaces,
  TabletColumns,
} from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

/**
 * C13a: the offer line, the nutritionist, the booking title and the card of
 * days and times, each in rosa 200.
 */
export function EvaluationLoading() {
  return (
    <LoadingState label="Cargando evaluaciones">
      {/* 13T: the offer and the nutritionist beside the booking. */}
      <TabletColumns
        leftWidth={300}
        stackGap={spacing.smLg}
        left={
          <>
            <BoneCard style={styles.offer}>
              <BoneDiscRow disc={20} gap={spacing.smLg} lines={[["70%", 14]]} />
            </BoneCard>
            <BoneCard style={styles.nutritionist}>
              <BoneDiscRow
                disc={40}
                lines={[
                  ["46%", 14],
                  ["66%", 12],
                ]}
              />
            </BoneCard>
          </>
        }
        right={
          <>
            <BoneTitle width={190} />
            <BoneCard style={styles.slots} testID="evaluation-loading-slots">
              <Bone height={12} radius={6} width={110} />
              <View style={styles.strip}>
                {[0, 1, 2, 3, 4, 5].map((index) => (
                  <Bone
                    height={60}
                    key={index}
                    radius={radii.cell}
                    testID="evaluation-loading-day"
                    width={48}
                  />
                ))}
              </View>
              <View style={styles.timesTitle}>
                <Bone height={12} radius={6} width={170} />
              </View>
              <View style={styles.strip}>
                {[0, 1, 2].map((index) => (
                  <Bone
                    height={56}
                    key={index}
                    radius={radii.cell}
                    testID="evaluation-loading-slot"
                    width="31%"
                  />
                ))}
              </View>
              <Bone height={12} radius={6} width="62%" />
            </BoneCard>
          </>
        }
      />
    </LoadingState>
  );
}

const styles = StyleSheet.create({
  // C13a: one line between the offer and the Nutritionist.
  nutritionist: { paddingVertical: spacing.md },
  offer: { paddingVertical: spacing.mdLg },
  slots: {
    ...surfaces.outlined,
    gap: spacing.smLg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.mdLg,
  },
  strip: { flexDirection: "row", gap: spacing.sm },
  timesTitle: { marginTop: spacing.xs },
});
