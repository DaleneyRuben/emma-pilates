import {
  Bone,
  BoneButton,
  BoneCard,
  BoneMainCard,
  BoneTitle,
  LoadingState,
  spacing,
} from "@pilates/mobile-core";
import { StyleSheet } from "react-native";

/** C12l: the plan's card, the renew card, the details' title and two facts. */
export function SubscriptionLoading() {
  return (
    <LoadingState label="Cargando plan">
      <BoneMainCard height={158} />
      <BoneCard style={styles.renew} testID="subscription-loading-renew">
        <BoneButton />
        <Bone height={12} radius={6} width="80%" />
      </BoneCard>
      <BoneTitle width={110} />
      <BoneCard style={styles.facts}>
        {[0, 1].map((index) => (
          <Bone height={16} key={index} testID="subscription-loading-fact" width="100%" />
        ))}
      </BoneCard>
    </LoadingState>
  );
}

const styles = StyleSheet.create({
  facts: { gap: spacing.xlSm, paddingHorizontal: spacing.mdLg, paddingVertical: spacing.lg },
  renew: { alignItems: "center", gap: spacing.md, padding: spacing.mdLg },
});
