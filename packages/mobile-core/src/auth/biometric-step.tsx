import { useEffect, useEffectEvent, useRef, useState } from "react";
import { BackHandler, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Defs, LinearGradient, Stop } from "react-native-svg";

import { Glyph } from "../ui/glyph";
import { PrimaryButton } from "../ui/primary-button";
import { BandScrollView, Screen } from "../ui/screen";
import { tabletMinimumWidth } from "../ui/tablet-layout";
import { Text } from "../ui/text";
import { TextButton } from "../ui/text-button";
import { brand, spacing } from "../ui/tokens";
import { biometricCopy } from "./biometric-copy";
import { useMobileIdentity } from "./identity-provider";

/** The circle's foot, between Rosa empolvado's tint and the ground. */
const circleFoot = "#F3EAE4";

/** The boards' sizes: the circle, the space under it, the title and the page's foot. */
function stepLayout(width: number, height: number) {
  if (width >= tabletMinimumWidth) {
    return width > height
      ? ({ circle: 200, foot: 28, gap: 40, title: "momento-tableta" } as const)
      : ({ circle: 280, foot: 44, gap: 72, title: "momento-tableta" } as const);
  }
  return width < 360
    ? ({ circle: 132, foot: 20, gap: 32, title: "titulo-pagina" } as const)
    : ({ circle: 200, foot: 20, gap: 66, title: "momento" } as const);
}

/**
 * Follow-up 377 (C01q, C02k, E-A11a, E-A11b): Face ID or the fingerprint,
 * offered on a screen of its own between the password and the app. iOS asks
 * «Save Password?» without telling the app, so nothing of the app stands
 * behind this screen for that question to cover.
 */
export function BiometricStep() {
  const { biometrics } = useMobileIdentity();
  const [busy, setBusy] = useState(false);
  const enabling = useRef(false);
  const { height, width } = useWindowDimensions();
  const { bottom, top } = useSafeAreaInsets();
  const copy = biometricCopy();
  const layout = stepLayout(width, height);

  const enable = async () => {
    // A second quick tap comes before the button is drawn busy.
    if (enabling.current) return;
    enabling.current = true;
    setBusy(true);
    await biometrics.enable();
  };
  // Android's back answers «Ahora no», and never while the prompt is open.
  const goBack = useEffectEvent(() => {
    if (!enabling.current) void biometrics.dismissOffer();
    return true;
  });
  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => goBack());
    return () => subscription.remove();
  }, []);

  return (
    <Screen decoration="none" edges={[]} style={styles.screen} testID="biometric-step">
      <BandScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(bottom, layout.foot) + 6, paddingTop: top },
        ]}
      >
        <View style={styles.above} />
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[styles.circle, { height: layout.circle, width: layout.circle }]}
          testID="biometric-step-circle"
        >
          <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 100">
            <Defs>
              <LinearGradient id="step" x1="0" x2="0" y1="0" y2="1">
                <Stop offset="0" stopColor={brand.tint} />
                <Stop offset="1" stopColor={circleFoot} />
              </LinearGradient>
            </Defs>
            <Circle cx={50} cy={50} fill="url(#step)" r={50} />
          </Svg>
          <Glyph
            color={brand.rosaProfundo}
            name={copy.glyph}
            size={Math.round(layout.circle * (copy.glyph === "faceId" ? 0.52 : 0.48))}
            strokeWidth={1.3}
          />
        </View>
        <Text
          accessibilityLabel={copy.offerTitle.join(" ")}
          accessibilityRole="header"
          style={[styles.centred, { marginTop: layout.gap }]}
          variant={layout.title}
        >
          {copy.offerTitle.join("\n")}
        </Text>
        <Text
          accessibilityLabel={copy.offerNote.join(" ")}
          style={[styles.centred, styles.note]}
          variant="cuerpo"
        >
          {copy.offerNote.join("\n")}
        </Text>
        <View style={styles.below} />
        <View style={styles.actions}>
          <PrimaryButton
            busy={busy}
            icon={copy.glyph}
            label={copy.offerAction}
            largeIcon
            onPress={() => void enable()}
            size="large"
            testID="biometric-step-enable"
          />
          <TextButton
            disabled={busy}
            keepsInk
            label="Ahora no"
            onPress={() => void biometrics.dismissOffer()}
            size="large"
            style={styles.later}
            testID="biometric-step-later"
            tone="plomo"
          />
        </View>
      </BandScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  above: { flexGrow: 5 },
  actions: {
    alignSelf: "center",
    gap: spacing.sm,
    maxWidth: 460 + 2 * spacing.lg,
    paddingHorizontal: spacing.lg,
    width: "100%",
  },
  below: { flexGrow: 8, minHeight: spacing.xl },
  centred: { textAlign: "center" },
  circle: { alignItems: "center", justifyContent: "center" },
  content: { alignItems: "center", flexGrow: 1 },
  later: { alignSelf: "center" },
  note: { marginHorizontal: spacing.lg, marginTop: spacing.lg },
  screen: { padding: 0 },
});
