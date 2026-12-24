import {
  useWideScreen,
  colors,
  Glyph,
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
  deadline,
  line,
}: {
  amountCentavos: number;
  /** «Envíalo hasta mañana a las 18:20» (I2-pago). */
  deadline?: string;
  line: string;
}) {
  const wide = useWideScreen();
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
      <Text style={[styles.heroLine, wide && styles.heroLineWide]} tone="onRose" variant="compacto">
        {line}
      </Text>
      {deadline === undefined ? null : (
        <View style={styles.deadline}>
          <Glyph color={colors.onEmphasis} name="clock" size={16} strokeWidth={1.7} />
          <Text style={styles.deadlineText} tone="onRose" variant="compacto-600">
            {deadline}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  deadline: { alignItems: "center", flexDirection: "row", gap: spacing.xs },
  deadlineText: { flexShrink: 1 },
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
  heroLineWide: { maxWidth: 420 },
});
