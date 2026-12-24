import {
  BandScrollView,
  brand,
  illustrations,
  PrimaryButton,
  Screen,
  Text,
  TextButton,
  useWideScreen,
} from "@pilates/mobile-core";
import { Image, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { formatCivilDate } from "../home/home-format";
import { PinkCircle } from "../ui/drawn-top";
import { LayerFade } from "../ui/layer-fade";
import { paidDots, paidLayout, type PaidLayout } from "./paid-layout";

/** The circle, the dots and the figure with her leg up. */
function PaidDrawing({ layout }: { layout: PaidLayout }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
    >
      <PinkCircle {...layout.circle} testID="paid-circle" />
      {paidDots(layout).map(({ fill, left, size, top }) => (
        <View
          key={`${left} ${top}`}
          style={[
            styles.placed,
            {
              backgroundColor: fill,
              borderRadius: size / 2,
              height: size,
              left,
              top,
              width: size,
            },
          ]}
          testID="paid-dot"
        />
      ))}
      <Image
        source={illustrations.leg}
        style={[styles.placed, layout.figure]}
        testID="paid-figure"
      />
    </View>
  );
}

/**
 * «¡Pago confirmado!» (follow-up 360, C11b, 11Tb): she celebrates over the
 * app's own ground, and the plan and what comes next stand in two layers at
 * the foot; on a lying tablet, beside her. What does not fit scrolls whole.
 */
export function PaymentPaidScreen({
  endsOn,
  lines,
  onBook,
  onHome,
  planName,
}: {
  /** The Plan's end, when it is known. */
  endsOn?: string;
  /** Whether the Plan is active, or when it starts and from when she can book. */
  lines: readonly string[];
  /** None while there is no class she can book: only «Listo». */
  onBook: (() => void) | undefined;
  onHome: () => void;
  planName: string;
}) {
  const { fontScale, height, width } = useWindowDimensions();
  const { bottom, top } = useSafeAreaInsets();
  const wide = useWideScreen();
  const layout = paidLayout({ fontScale, height, insetTop: top, width }, wide);
  const { big, overlap, planPadding, radius, side } = layout;
  const padding = { paddingHorizontal: layout.margin };
  const round = { borderTopLeftRadius: radius, borderTopRightRadius: radius };
  return (
    <Screen branch={layout.branch} decoration="rama" edges={[]} style={styles.screen}>
      <BandScrollView contentContainerStyle={styles.content} testID="payment-status">
        <PaidDrawing layout={layout} />
        <View style={[styles.page, side !== undefined && { marginLeft: side }]} testID="paid-page">
          <View
            style={[
              styles.words,
              side === undefined
                ? [
                    padding,
                    { paddingTop: layout.figure.top + layout.figure.height + layout.titleGap },
                  ]
                : styles.sideWords,
            ]}
          >
            <Text
              accessibilityLabel="¡Pago confirmado!"
              accessibilityRole="header"
              maxFontSizeMultiplier={1.1}
              style={styles.centred}
              variant={layout.title}
            >
              {layout.twoLineTitle ? "¡Pago\nconfirmado!" : "¡Pago confirmado!"}
            </Text>
            <View style={[styles.lines, big && styles.bigLines]}>
              {lines.map((line) => (
                <Text key={line} style={styles.centred} variant={big ? "cuerpo-19" : "cuerpo-17"}>
                  {line}
                </Text>
              ))}
            </View>
          </View>
          <View
            style={[
              styles.plan,
              padding,
              round,
              { paddingBottom: overlap + planPadding, paddingTop: planPadding },
            ]}
            testID="paid-plan"
          >
            <Text maxFontSizeMultiplier={1.25} style={styles.centred} variant={layout.plan}>
              {planName}
            </Text>
            {endsOn === undefined ? null : (
              <Text style={styles.centred} variant={big ? "capa-18" : "capa-16"}>
                {`Vence: ${formatCivilDate(endsOn)}`}
              </Text>
            )}
          </View>
          <View
            style={[
              padding,
              {
                marginTop: -overlap,
                paddingBottom: Math.max(bottom, big ? 34 : 14),
                paddingTop: layout.actionsPadding,
              },
            ]}
          >
            <LayerFade fade={56} radius={radius} testID="paid-fade" />
            <View style={styles.actions}>
              {onBook === undefined ? (
                <PrimaryButton
                  label="Listo"
                  onPress={onHome}
                  size="stage"
                  testID="payment-status-home"
                />
              ) : (
                <>
                  <PrimaryButton label="Reservar una clase" onPress={onBook} size="stage" />
                  <TextButton
                    label="Ir al inicio"
                    onPress={onHome}
                    size="large"
                    style={styles.home}
                    testID="payment-status-home"
                  />
                </>
              )}
            </View>
          </View>
        </View>
      </BandScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { alignSelf: "center", maxWidth: 460, width: "100%" },
  bigLines: { marginTop: 14 },
  centred: { textAlign: "center" },
  content: { flexGrow: 1 },
  home: { alignSelf: "center", justifyContent: "center", minHeight: 46 },
  lines: { gap: 2, marginTop: 10 },
  page: { flexGrow: 1 },
  placed: { position: "absolute" },
  plan: { backgroundColor: brand.tint, gap: 6 },
  screen: { padding: 0 },
  sideWords: { justifyContent: "flex-end", paddingBottom: 64, paddingHorizontal: 32 },
  words: { flexGrow: 1, paddingBottom: 20 },
});
