import {
  BandScrollView,
  brand,
  PrimaryButton,
  Screen,
  spacing,
  Text,
  TextButton,
} from "@pilates/mobile-core";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

import { useClientFetcher } from "../client-fetcher";
import { balancedText } from "../home/balanced-text";
import { useCancellationWindow, useIsGuest, type WelcomeStep, welcomeSteps } from "./studio-rules";
import { WelcomeDrawing } from "./welcome-drawings";
import { type WelcomeLayout, welcomeLayout } from "./welcome-layout";

/** The road between the steps, a shade over their discs (6C). */
const roadColor = "#E6D1CC";
/** The ground that parts a disc from the road. */
const ring = 6;

const titleLines = {
  2: ["Bienvenida a Emma", "Pilates Studio"],
  3: ["Bienvenida", "a Emma", "Pilates Studio"],
} as const;
const title = titleLines[2].join(" ");

/** The road, its discs and, beside or under each one, what the step asks. */
function WelcomePath({
  layout,
  steps,
  width,
}: {
  layout: WelcomeLayout;
  steps: readonly WelcomeStep[];
  width: number;
}) {
  return (
    <View style={{ height: layout.height }} testID="welcome-path">
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
      >
        <Svg height={layout.height} style={styles.placed} width={width}>
          <Path
            d={layout.path}
            fill="none"
            stroke={roadColor}
            strokeLinecap="round"
            strokeWidth={layout.road}
          />
        </Svg>
        {layout.discs.map(({ left, size, top }, index) => (
          <View
            key={steps[index]?.drawing}
            style={[
              styles.disc,
              {
                borderRadius: size / 2 + ring,
                height: size + ring * 2,
                left: left - ring,
                top: top - ring,
                width: size + ring * 2,
              },
            ]}
          >
            <WelcomeDrawing
              name={steps[index]?.drawing ?? "socks"}
              size={Math.round(size * 0.71)}
            />
          </View>
        ))}
      </View>
      {steps.map((step, index) => {
        const { align, ...place } = layout.texts[index] ?? { align: "left" as const };
        return (
          <View
            accessibilityLabel={`${step.title}. ${step.detail}`}
            accessible
            key={step.drawing}
            style={[styles.step, place]}
            testID="welcome-step"
          >
            <Text style={{ textAlign: align }} variant={layout.step}>
              {balancedText(step.title)}
            </Text>
            <Text style={{ textAlign: align }} variant={layout.detail}>
              {balancedText(step.detail)}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

/** Follow-ups 332 (M0) and 361: the one welcome, the first time a Client signs in. */
export function WelcomeScreen({
  firstName,
  onRules,
  onStart,
}: {
  firstName: string | null;
  onRules: () => void;
  onStart: () => void;
}) {
  const fetcher = useClientFetcher();
  const { fontScale, height, width } = useWindowDimensions();
  const { bottom, top: insetTop } = useSafeAreaInsets();
  const steps = welcomeSteps(useCancellationWindow(fetcher), useIsGuest(fetcher));
  const layout = welcomeLayout({ fontScale, height, insetTop, width }, steps.length);
  const centred = layout.centred ? styles.centred : undefined;
  return (
    <Screen
      branch={layout.branch}
      decoration="rama"
      edges={[]}
      style={styles.screen}
      testID="welcome-screen"
    >
      <BandScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(bottom, layout.footer.bottom), paddingTop: layout.top },
        ]}
      >
        <View style={[styles.greeting, { paddingHorizontal: layout.margin }]}>
          {firstName === null ? null : (
            <Text style={centred ?? styles.name} variant={layout.greeting}>
              {`Hola, ${firstName}`}
            </Text>
          )}
          <Text
            accessibilityLabel={title}
            accessibilityRole="header"
            style={centred}
            variant={layout.title}
          >
            {titleLines[layout.lines === 3 ? 3 : 2].join("\n")}
          </Text>
        </View>
        <WelcomePath layout={layout} steps={steps} width={width} />
        <View style={styles.spacer} />
        <View style={[styles.footer, { maxWidth: layout.footer.width }]}>
          <PrimaryButton label="Empezar" onPress={onStart} testID="welcome-start" />
          <TextButton
            label="Ver cómo funciona el estudio"
            onPress={onRules}
            style={styles.rulesLink}
          />
        </View>
      </BandScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  centred: { textAlign: "center" },
  content: { flexGrow: 1 },
  disc: {
    alignItems: "center",
    backgroundColor: brand.tint,
    borderColor: brand.marfil,
    borderWidth: ring,
    justifyContent: "center",
    position: "absolute",
  },
  footer: {
    alignSelf: "center",
    gap: 6,
    marginTop: spacing.xl,
    paddingHorizontal: spacing.lg,
    width: "100%",
  },
  greeting: { gap: 4 },
  // Clear of the branch.
  name: { marginRight: 46 },
  placed: { left: 0, position: "absolute", top: 0 },
  rulesLink: { alignSelf: "center" },
  screen: { padding: 0 },
  spacer: { flex: 1 },
  step: { gap: 4, justifyContent: "center", position: "absolute" },
});
