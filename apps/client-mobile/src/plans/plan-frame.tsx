import {
  BandScrollView,
  illustrations,
  Screen,
  Text,
  PinkCircle,
  PlacedHeader,
} from "@pilates/mobile-core";
import type { ReactNode } from "react";
import { Image, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { comingSoonCircle, planLayout, type PlanLayout } from "./plan-layout";

export function usePlanLayout(): PlanLayout {
  const { fontScale, height, width } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  return planLayout({ fontScale, height, insetTop: top, width });
}

const titles = {
  comingSoon: ["Muy pronto", "abrimos", "Emma Pilates", "Studio"],
  plans: ["Elige", "tu plan"],
} as const;

/** The circle and the friend in cobra, behind the title and the back control. */
function PlanDrawing({ comingSoon, layout }: { comingSoon: boolean; layout: PlanLayout }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
    >
      <PinkCircle
        {...(comingSoon ? comingSoonCircle(layout) : layout.circle)}
        testID="plans-circle"
      />
      <Image
        source={illustrations.friend}
        style={[styles.placed, layout.friend]}
        testID="plans-friend"
      />
    </View>
  );
}

export type PlanFrameProps = {
  backLabel: string | undefined;
  children: ReactNode;
  layout: PlanLayout;
  /** What stands over the screen: a brief notice, a sheet. */
  notice?: ReactNode;
  onBack: () => void;
  title?: keyof typeof titles;
};

/**
 * The «Elige tu plan» page (follow-up 357), loading, failed or loaded: the
 * friend and the title over the app's own ground, and `children` under them,
 * all of it scrolling but the ground. On a tablet held sideways the drawing and the title
 * stay on the left and `children` scroll on a panel of their own.
 */
export function PlanFrame({
  backLabel,
  children,
  layout,
  notice,
  onBack,
  title = "plans",
}: PlanFrameProps) {
  const { bottom } = useSafeAreaInsets();
  const { panelLeft } = layout;
  const beside = panelLeft !== undefined;
  const lines = titles[title];
  const top = (
    <>
      <PlanDrawing comingSoon={title === "comingSoon"} layout={layout} />
      <Text
        accessibilityLabel={lines.join(" ")}
        accessibilityRole="header"
        maxFontSizeMultiplier={1.1}
        style={[styles.placed, { left: layout.titleLeft, top: layout.titleTop }]}
        testID="plans-title"
        variant={layout.titles[title]}
      >
        {lines.join("\n")}
      </Text>
      <PlacedHeader
        backLabel={backLabel}
        onBack={onBack}
        testID="plans-header"
        top={layout.backTop}
      />
    </>
  );
  const content = (
    <View
      // Its room over the drawing never takes a tap from the back control.
      pointerEvents="box-none"
      style={{ paddingBottom: Math.max(bottom, 16), paddingTop: layout.contentTop }}
      testID="plans-content"
    >
      {children}
    </View>
  );
  return (
    <Screen branch={layout.branch} decoration="rama" edges={[]} style={styles.screen}>
      {beside ? top : null}
      {/* One scroll either way: turning the tablet keeps the duration she chose (5-22). */}
      <View
        style={beside ? [styles.panel, { left: panelLeft }] : styles.whole}
        testID={beside ? "plans-panel" : undefined}
      >
        <BandScrollView>
          {beside ? null : top}
          {content}
        </BandScrollView>
      </View>
      {notice}
    </Screen>
  );
}

const styles = StyleSheet.create({
  panel: {
    bottom: 0,
    overflow: "hidden",
    position: "absolute",
    right: 0,
    top: 0,
  },
  placed: { position: "absolute" },
  screen: { padding: 0 },
  whole: { flex: 1 },
});
