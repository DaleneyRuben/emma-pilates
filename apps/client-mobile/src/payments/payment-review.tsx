import {
  BandScrollView,
  brand,
  illustrations,
  PinkCircle,
  PrimaryButton,
  Screen,
  spacing,
  Text,
  useWideScreen,
} from "@pilates/mobile-core";
import { Image, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { reviewLayout, titleCap } from "./review-layout";

/**
 * «Tu pago está en revisión» (follow-up 361, C11, 11T): the friend stretches
 * on her mat before the circle, whole and centred, over the layer with what
 * she paid and «Listo».
 */
export function PaymentReviewScreen({
  amount,
  onHome,
  planName,
}: {
  amount: string;
  onHome: () => void;
  planName: string;
}) {
  const { fontScale, height, width } = useWindowDimensions();
  const { bottom, top } = useSafeAreaInsets();
  const wide = useWideScreen();
  const layout = reviewLayout(
    { fontScale, height, insetBottom: bottom, insetTop: top, width },
    wide,
  );
  const between = layout.oneRow ? " " : "\n";
  const [above, below] = layout.gaps;
  const label = wide ? "capa-18" : "capa-16";
  const value = wide ? "capa-18-600" : "capa-16-600";
  return (
    <Screen branch={layout.branch} decoration="rama" edges={[]} style={styles.screen}>
      <BandScrollView contentContainerStyle={styles.content} testID="payment-status">
        <View style={{ paddingTop: layout.titleTop }}>
          <Text
            accessibilityLabel="Tu pago está en revisión"
            accessibilityRole="header"
            maxFontSizeMultiplier={titleCap}
            style={styles.centred}
            variant={layout.title}
          >
            {`Tu pago está${between}en revisión`}
          </Text>
          <Text style={[styles.centred, { marginTop: layout.lineTop }]} variant={layout.line}>
            {`Suele tomar unos minutos${between}en horario de atención.`}
          </Text>
        </View>
        <View style={{ flexGrow: above, minHeight: layout.least[0] }} />
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          pointerEvents="none"
          style={{ height: layout.circle.size }}
        >
          <PinkCircle {...layout.circle} testID="review-circle" top={0} />
          <Image
            source={illustrations.friendWhole}
            style={[styles.figure, layout.figure]}
            testID="review-figure"
          />
        </View>
        <View style={{ flexGrow: below, minHeight: layout.least[1] }} />
        <View
          style={[
            styles.layer,
            {
              borderTopLeftRadius: layout.radius,
              borderTopRightRadius: layout.radius,
              paddingBottom: layout.foot,
              paddingTop: layout.padding,
            },
          ]}
          testID="payment-status-facts"
        >
          <View style={[styles.column, { gap: layout.buttonGap }]} testID="review-column">
            <View>
              <View style={styles.row}>
                <Text variant={label}>Plan</Text>
                <Text style={styles.value} variant={value}>
                  {planName}
                </Text>
              </View>
              <View style={[styles.row, styles.ruled]}>
                <Text variant={label}>Monto</Text>
                <Text style={styles.value} variant={value}>
                  {amount}
                </Text>
              </View>
            </View>
            <PrimaryButton
              label="Listo"
              onPress={onHome}
              size={layout.buttonSize}
              testID="payment-status-home"
            />
          </View>
        </View>
      </BandScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  centred: { textAlign: "center" },
  column: { alignSelf: "center", maxWidth: 460, width: "100%" },
  content: { flexGrow: 1 },
  figure: { position: "absolute", transform: [{ scaleX: -1 }] },
  layer: { backgroundColor: brand.tint, paddingHorizontal: spacing.lg },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
    minHeight: 46,
    paddingVertical: 6,
  },
  ruled: { borderTopColor: brand.outline, borderTopWidth: 1 },
  screen: { padding: 0 },
  value: { flexShrink: 1, textAlign: "right" },
});
