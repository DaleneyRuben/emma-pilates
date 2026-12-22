import {
  Bone,
  BoneButton,
  BoneCard,
  BoneField,
  BoneMainCard,
  BoneTitle,
  LoadingState,
  radii,
  spacing,
  surfaces,
  underCard,
} from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

/** C12l: the plan's card, the renew button, the details' title and two facts. */
export function SubscriptionLoading() {
  return (
    <LoadingState label="Cargando plan">
      <BoneMainCard height={158} />
      <View style={styles.renew} testID="subscription-loading-renew">
        <BoneButton />
        <Bone height={12} radius={6} width="80%" />
      </View>
      <BoneTitle width={110} />
      <BoneCard style={styles.facts}>
        {[0, 1].map((index) => (
          <Bone height={16} key={index} testID="subscription-loading-fact" width="100%" />
        ))}
      </BoneCard>
    </LoadingState>
  );
}

const weeks = [0, 1, 2, 3, 4];
const weekdays = [0, 1, 2, 3, 4, 5, 6];

/** C12o: the window notice, the calendar, the reason field and the button. */
export function FreezePlanLoading() {
  return (
    <LoadingState label="Cargando plan">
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
  field: { ...underCard, gap: spacing.smLg, paddingVertical: spacing.mdLg },
  month: { alignItems: "center", paddingBottom: spacing.smd, paddingTop: spacing.md },
  week: { flexDirection: "row" },
  weeks: { gap: spacing.lg, paddingVertical: spacing.sm },
  facts: { gap: spacing.xlSm, paddingVertical: spacing.lg },
  renew: { alignItems: "center", gap: spacing.md },
});
