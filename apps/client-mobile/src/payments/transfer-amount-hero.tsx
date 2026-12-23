import {
  illustrationAspect,
  illustrations,
  spacing,
  surfaces,
  Text,
  figureOnRose,
} from "@pilates/mobile-core";
import { Image, StyleSheet, View } from "react-native";

import { formatBolivianos } from "../plans/plan-format";

/** Redesign C10: the amount is the screen's main card, the white plank on the right. */
export function TransferAmountHero({
  amountCentavos,
  line,
}: {
  amountCentavos: number;
  line: string;
}) {
  return (
    <View style={styles.hero} testID="payment-hero">
      <Image
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        resizeMode="contain"
        source={illustrations.plankWhite}
        style={styles.figure}
      />
      <Text tone="onRose" variant="etiqueta">
        Monto exacto a transferir
      </Text>
      <Text tone="onRose" variant="cifra-grande">
        {formatBolivianos(amountCentavos)}
      </Text>
      <Text style={styles.heroLine} tone="onRose" variant="compacto">
        {line}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  figure: {
    bottom: spacing.smLg,
    height: 128 / illustrationAspect.plank,
    ...figureOnRose,
    position: "absolute",
    right: -8,
    width: 128,
  },
  hero: {
    ...surfaces.emphasis,
    gap: spacing.smd,
    overflow: "hidden",
    paddingBottom: spacing.lg,
    paddingHorizontal: spacing.xlSm,
    paddingTop: spacing.lgXl,
  },
  heroLine: { maxWidth: 214 },
});
