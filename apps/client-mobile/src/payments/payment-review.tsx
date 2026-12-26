import {
  BandScrollView,
  brand,
  illustrations,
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
 * «Tu pago está en revisión» (follow-ups 361, 373 and 380, C11, 11T): the ring as
 * a clock, or the woman of the logo on a tablet, over the layer with what the client paid and «Listo».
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
  return (
    <Screen decoration="none" edges={[]} style={styles.screen}>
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
          <Text style={[styles.centred, { marginTop: layout.lineTop }]} variant="cuerpo">
            {`Suele tomar unos minutos${between}en horario de atención.`}
          </Text>
        </View>
        <View style={{ flexGrow: 1, minHeight: layout.gap }} />
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          pointerEvents="none"
          style={{ height: layout.figureRoom }}
        >
          <Image
            source={wide ? illustrations.paymentReviewWide : illustrations.ringClock}
            style={[styles.figure, layout.figure]}
            testID="review-figure"
          />
        </View>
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
                <Text variant="cuerpo">Plan</Text>
                <Text style={styles.value} variant="valor">
                  {planName}
                </Text>
              </View>
              <View style={styles.row}>
                <Text variant="cuerpo">Monto</Text>
                <Text style={styles.value} variant="valor">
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
  figure: { position: "absolute" },
  layer: { backgroundColor: brand.tint, paddingHorizontal: spacing.lg },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
    minHeight: 46,
    paddingVertical: 6,
  },
  screen: { padding: 0 },
  value: { flexShrink: 1, textAlign: "right" },
});
