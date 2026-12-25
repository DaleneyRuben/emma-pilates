import type { PlanDto } from "@pilates/api-contracts";
import { Chevron, colors, describePlanCardLabel, radii, Text } from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import { arrowPlace, lastLayerStyle, TappableLayer } from "./layer";
import type { LayerTone } from "./layer-tones";
import {
  type DurationKey,
  type DurationTab,
  planCardTerms,
  planCardTitle,
  pricePerClass,
} from "./plan-catalog";
import { formatBolivianos } from "./plan-format";
import type { PlanLayout } from "./plan-layout";

/** How far a tapped layer's arrow moves on, and what its words fade to. */
const pressedArrow = { transform: [{ translateX: 4 }] };
const pressedWords = { opacity: 0.7 };
/** Classes, prices and durations grow this far; the smaller lines, up to 1.3. */
const figureScale = 1.25;

/**
 * The last layer, on the ground's own colour: «¿Solo quieres probar?» and the
 * Clase suelta with its price and days from the Plan itself; it opens like any Plan.
 */
export function SingleClassLayer({
  layout,
  onPress,
  plan,
}: {
  layout: PlanLayout;
  onPress: () => void;
  plan: PlanDto;
}) {
  const { tablet } = layout;
  return (
    <TappableLayer
      layout={layout}
      onPress={onPress}
      style={lastLayerStyle(layout)}
      testID={`plan-card-${plan.id}`}
      tone="ground"
    >
      {(pressed) => (
        <>
          <View style={[styles.room, pressed && pressedWords]}>
            <Text variant={tablet ? "capa-18-600" : "capa-16-600"}>¿Solo quieres probar?</Text>
            <Text variant={tablet ? "capa-16" : "capa-14"}>
              {`Clase suelta · ${formatBolivianos(plan.priceCentavos)} · ${plan.durationDays} días`}
            </Text>
          </View>
          <View
            style={[
              arrowPlace(layout),
              tablet ? styles.lastArrowTablet : styles.lastArrow,
              pressed && pressedArrow,
            ]}
          >
            <Chevron size={tablet ? 20 : 18} />
          </View>
        </>
      )}
    </TappableLayer>
  );
}

/** Mensual, Bimestral and Trimestral: a white pill track, the chosen one 600. */
export function PlanDurationTabs({
  layout,
  onSelect,
  selected,
  tabs,
}: {
  layout: PlanLayout;
  onSelect: (key: DurationKey) => void;
  selected: DurationKey;
  tabs: readonly DurationTab[];
}) {
  const { largeType, tablet } = layout;
  return (
    <View accessibilityRole="tablist" style={styles.track} testID="plan-duration-tabs">
      {tabs.map((tab) => {
        const isSelected = tab.key === selected;
        return (
          <Pressable
            accessibilityLabel={tab.label}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            // The track is 48 tall and so is what a finger reaches.
            hitSlop={{ bottom: 4, top: 4 }}
            key={tab.key}
            onPress={() => onSelect(tab.key)}
            style={[
              styles.segment,
              tablet && styles.segmentTablet,
              // Larger words share the track by their own width, so none is cut at 320 pt.
              largeType && styles.segmentLargeType,
              isSelected && styles.segmentSelected,
            ]}
            testID={`plan-tab-${tab.key}`}
          >
            <Text
              maxFontSizeMultiplier={figureScale}
              numberOfLines={1}
              tone={isSelected ? "button" : "ink"}
              variant={tablet ? "duracion-17" : "duracion-15"}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * A Plan's layer (follow-up 357): its badge, its classes and the price on one
 * line, the recommendation and the price per class on the next, and an arrow.
 * With large type each of them takes a line of its own.
 */
export function PlanLayer({
  layout,
  onPress,
  plan,
  tone,
}: {
  layout: PlanLayout;
  onPress: () => void;
  plan: PlanDto;
  tone: LayerTone;
}) {
  const { compact, largeType, narrow, tablet } = layout;
  const badge = plan.badge?.trim() ? plan.badge.trim() : null;
  const terms = planCardTerms(plan);
  const deep = tone === "deep";
  const words = deep ? "button" : "ink";
  const small = tablet ? "capa-16" : "capa-14";
  // Under 375 pt the arrow ends the price's line; elsewhere it stands beside both.
  const arrowInLine = compact && !largeType;
  const arrow = <Chevron size={tablet ? 20 : 18} tone={deep ? "onDark" : "primary"} />;

  const classes = (
    <Text
      maxFontSizeMultiplier={figureScale}
      numberOfLines={1}
      style={styles.whole}
      tone={words}
      variant={tablet ? "clases-42" : narrow ? "clases-31" : "clases-34"}
    >
      {planCardTitle(plan)}
    </Text>
  );
  const price = (faded: boolean) => (
    <View style={[styles.price, !largeType && styles.priceAtEnd, faded && pressedWords]}>
      {plan.listPriceCentavos === undefined ? null : (
        <Text strike tone={words} variant={small}>
          {formatBolivianos(plan.listPriceCentavos)}
        </Text>
      )}
      <Text
        maxFontSizeMultiplier={figureScale}
        tone={words}
        variant={tablet ? "precio-29" : "precio-24"}
      >
        {formatBolivianos(plan.priceCentavos)}
      </Text>
    </View>
  );
  const recommended =
    terms === null ? null : (
      <Text style={styles.shrink} tone={words} variant={small}>
        {terms}
      </Text>
    );
  const perClass = (
    <Text style={styles.whole} tone={words} variant={small}>
      {pricePerClass(plan)}
    </Text>
  );
  const room = compact && !largeType ? undefined : tablet ? styles.roomTablet : styles.room;

  return (
    <TappableLayer
      accessibilityLabel={describePlanCardLabel(plan)}
      layout={layout}
      onPress={onPress}
      testID={`plan-card-${plan.id}`}
      tone={tone}
    >
      {(pressed) => {
        // The arrow does not fade: where it shares a line, the words fade one by one.
        const inLine = arrowInLine && pressed;
        return (
          <>
            <View
              style={[
                { gap: tablet ? 5 : largeType ? 4 : 3 },
                !arrowInLine && pressed && pressedWords,
              ]}
            >
              {badge === null ? null : (
                <View style={inLine && pressedWords}>
                  <Text
                    testID={`plan-badge-${plan.id}`}
                    tone={deep ? "button" : "onRose"}
                    variant={tablet ? "capa-16-600" : "capa-14-600"}
                  >
                    {badge}
                  </Text>
                </View>
              )}
              {largeType ? (
                <View style={[styles.stack, room]}>
                  {classes}
                  <View style={styles.priceRow}>{price(false)}</View>
                  {perClass}
                  {recommended}
                </View>
              ) : (
                <>
                  <View style={[styles.line, room]}>
                    {inLine ? <View style={[styles.whole, pressedWords]}>{classes}</View> : classes}
                    {price(inLine)}
                    {arrowInLine ? (
                      <View
                        style={[
                          styles.lineArrow,
                          { marginLeft: narrow ? -4 : -2 },
                          pressed && pressedArrow,
                        ]}
                      >
                        {arrow}
                      </View>
                    ) : null}
                  </View>
                  <View style={[styles.line, room, inLine && pressedWords]}>
                    {recommended ?? <View />}
                    {perClass}
                  </View>
                </>
              )}
            </View>
            {arrowInLine ? null : (
              <View style={[arrowPlace(layout), pressed && pressedArrow]}>{arrow}</View>
            )}
          </>
        );
      }}
    </TappableLayer>
  );
}

const styles = StyleSheet.create({
  // The arrow's middle, 42 and 52 under the layer's top, beside both lines.
  lastArrow: { bottom: undefined, top: 33 },
  lastArrowTablet: { bottom: undefined, top: 42 },
  line: { alignItems: "baseline", flexDirection: "row", gap: 8, justifyContent: "space-between" },
  lineArrow: { alignSelf: "center", marginRight: -4 },
  price: {
    alignItems: "baseline",
    columnGap: 7,
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
  },
  priceAtEnd: { justifyContent: "flex-end" },
  priceRow: { flexDirection: "row" },
  // The arrow's room at the end of the lines.
  room: { marginRight: 24 },
  roomTablet: { marginRight: 16 },
  segment: {
    alignItems: "center",
    borderRadius: radii.pill,
    flexBasis: 0,
    flexGrow: 1,
    justifyContent: "center",
    minHeight: 40,
  },
  segmentLargeType: { flexBasis: "auto" },
  segmentSelected: { backgroundColor: colors.primary },
  segmentTablet: { minHeight: 46 },
  shrink: { flexShrink: 1 },
  stack: { alignItems: "flex-start", gap: 4 },
  track: {
    backgroundColor: colors.card,
    borderRadius: radii.pill,
    flexDirection: "row",
    // 4 pt wider than the words on each side, so the chosen pill lines up with them.
    marginHorizontal: -4,
    padding: 4,
  },
  whole: { flexShrink: 0 },
});
