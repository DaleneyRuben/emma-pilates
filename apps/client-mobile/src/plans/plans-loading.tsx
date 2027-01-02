import {
  Bone,
  BoneButton,
  BoneCard,
  BoneFacts,
  BoneTitle,
  brand,
  LoadingState,
  radii,
  spacing,
  TabletColumns,
} from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { LastLayer, LayerGround, LayerHead, layerStyle } from "./layer";
import { type LayerTone, threeTones } from "./layer-tones";
import type { PlanLayout } from "./plan-layout";

/** One bar on a layer: rose on a light one, white on the rose one. */
function LayerBar({ height, tone, width }: { height: number; tone: LayerTone; width: number }) {
  return <View style={[styles.bar, tone === "rose" && styles.barOnRose, { height, width }]} />;
}

/** C08x: the offer, the durations and three layers, where the Plans will stand. */
export function PlansLoading({ layout }: { layout: PlanLayout }) {
  const { tablet } = layout;
  return (
    <LoadingState label="Cargando planes">
      <View>
        <LayerHead layout={layout}>
          <View style={[styles.offer, tablet && styles.offerTablet]}>
            <Bone height={16} testID="plans-loading-banner" width="70%" />
          </View>
          <View style={styles.tabs}>
            <Bone height={tablet ? 54 : 48} radius={radii.pill} width="100%" />
          </View>
        </LayerHead>
        {threeTones.map((tone, place) => (
          <View key={place} style={layerStyle(layout, tone)} testID="plans-loading-row">
            <LayerGround layout={layout} tone={tone} />
            <View style={styles.bars}>
              <LayerBar height={28} tone={tone} width={118} />
              <LayerBar height={22} tone={tone} width={84} />
            </View>
            <View style={[styles.bars, { marginTop: tablet ? 11 : 9 }]}>
              <LayerBar height={13} tone={tone} width={170} />
              <LayerBar height={13} tone={tone} width={92} />
            </View>
          </View>
        ))}
        <LastLayer layout={layout} />
      </View>
    </LoadingState>
  );
}

/** C09a, 09T: what the plan includes, then its days, the breakdown and the button. */
export function PlanDetailLoading() {
  return (
    <LoadingState label="Cargando plan">
      <TabletColumns
        gap={spacing.lg}
        left={
          <>
            <BoneTitle width={120} />
            <BoneCard style={styles.includes}>
              {[0, 1, 2, 3].map((index) => (
                <View key={index} style={styles.include} testID="plan-loading-include">
                  <Bone height={18} radius={9} width={18} />
                  <Bone height={12} width="70%" />
                </View>
              ))}
            </BoneCard>
          </>
        }
        right={
          <>
            <BoneTitle width={140} />
            <View style={styles.days}>
              {[0, 1, 2, 3, 4].map((index) => (
                <Bone
                  height={64}
                  key={index}
                  radius={radii.cell}
                  testID="plan-loading-day"
                  width={50}
                />
              ))}
            </View>
            <BoneTitle width={100} />
            <BoneFacts rows={3} />
            <BoneButton />
          </>
        }
        stackGap={spacing.smLg}
      />
    </LoadingState>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: brand.tint, borderRadius: 8 },
  // White at 62 %, so the layer keeps its own colour under the bars.
  barOnRose: { backgroundColor: "rgba(255, 253, 250, 0.62)" },
  bars: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  days: { flexDirection: "row", gap: spacing.smd },
  include: { alignItems: "center", flexDirection: "row", gap: spacing.smLg, paddingVertical: 6 },
  includes: { paddingVertical: spacing.smd },
  offer: { alignItems: "center", marginBottom: 14, paddingVertical: 2 },
  offerTablet: { marginBottom: 16, paddingVertical: 3.5 },
  tabs: { marginHorizontal: -4 },
});
