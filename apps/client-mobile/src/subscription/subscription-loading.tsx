import {
  Bone,
  BoneButton,
  BoneCard,
  BoneField,
  LoadingState,
  radii,
  spacing,
  surfaces,
  TabletColumn,
  Text,
} from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { RingFrame } from "./mi-plan-ring";

/** C12l (follow-up 361): the name and its line, the ring and the button. */
export function SubscriptionLoading() {
  return (
    <LoadingState label="Cargando plan">
      <View style={styles.head}>
        <Text tone="onRose" variant="etiqueta">
          Mi plan
        </Text>
        <Bone height={32} testID="subscription-loading-name" width={250} />
        <Bone height={16} testID="subscription-loading-line" width={150} />
      </View>
      <RingFrame>
        <Bone height={56} width={76} />
        <View style={styles.ringWords}>
          <Bone height={14} width={110} />
        </View>
      </RingFrame>
      <BoneButton />
    </LoadingState>
  );
}

/** The rows under the button, or beside the ring on a lying tablet. */
export function SubscriptionRowsLoading() {
  return (
    <BoneCard style={styles.rows}>
      {[0, 1].map((index) => (
        <Bone height={40} key={index} testID="subscription-loading-row" width="100%" />
      ))}
    </BoneCard>
  );
}

const weeks = [0, 1, 2, 3, 4];
const weekdays = [0, 1, 2, 3, 4, 5, 6];

/** C12o: the window notice, the calendar, the reason field and the button. */
export function FreezePlanLoading() {
  return (
    <LoadingState label="Cargando plan">
      {/* The form's own centred column on a tablet. */}
      <TabletColumn gap={spacing.smLg} width={560}>
        <Bone height={58} radius={radii.cell} testID="freeze-loading-notice" width="100%" />
        <BoneCard style={styles.calendar}>
          <View style={styles.month}>
            <Bone height={22} testID="freeze-loading-month" width={170} />
          </View>
          <View style={styles.weeks}>
            {weeks.map((week) => (
              <View key={week} style={styles.week}>
                {weekdays.map((day) => (
                  <View key={day} style={styles.day}>
                    <Bone height={16} radius={6} testID="freeze-loading-day" width={22} />
                  </View>
                ))}
              </View>
            ))}
          </View>
        </BoneCard>
        <BoneCard style={styles.field}>
          <BoneField labelWidth={70} />
          <Bone height={12} radius={6} width="86%" />
        </BoneCard>
        <BoneButton />
      </TabletColumn>
    </LoadingState>
  );
}

const styles = StyleSheet.create({
  calendar: {
    ...surfaces.outlined,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.smLg,
    paddingTop: spacing.smd,
  },
  day: { alignItems: "center", flex: 1 },
  field: { gap: spacing.smLg, paddingVertical: spacing.mdLg },
  month: { alignItems: "center", paddingBottom: spacing.smd, paddingTop: spacing.md },
  week: { flexDirection: "row" },
  weeks: { gap: spacing.lg, paddingVertical: spacing.sm },
  head: { alignItems: "center", gap: 7 },
  ringWords: { marginTop: spacing.md },
  rows: { gap: spacing.xl, paddingVertical: spacing.md },
});
