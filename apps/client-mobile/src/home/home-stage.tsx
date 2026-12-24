import {
  type GlyphName,
  illustrations,
  NoticeRow,
  PrimaryButton,
  Text,
  TextButton,
} from "@pilates/mobile-core";
import { createContext, type ReactNode, useContext } from "react";
import { Image, StyleSheet, useWindowDimensions, View } from "react-native";

import { PinkArch, PinkCircle } from "../ui/drawn-top";
import { balancedText } from "./balanced-text";
import { type HomeStageLayout, welcomeRatio } from "./home-stage-layout";

/** From this type size on, the solid button keeps its words and drops its icon. */
const iconlessTypeScale = 1.2;

type StageAction = {
  busy?: boolean;
  icon?: GlyphName;
  label: string;
  onPress: () => void;
  testID?: string;
};

/** What every case shares: the measures, and what stands under its button. */
export const HomeStageContext = createContext<{
  layout: HomeStageLayout;
  promotions: ReactNode;
  /** Null for the guest, who has none. */
  shortcuts: ReactNode;
} | null>(null);

/** She stretches over the reformer, or stands inside the guest's arch. */
function StageDrawing({ layout }: { layout: HomeStageLayout }) {
  const { arch, circle, drawingTop, figure, margin, side } = layout;
  const height = (arch ?? figure)!.height;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={
        side === undefined
          ? { height, marginHorizontal: -margin, marginTop: drawingTop }
          : [styles.beside, { height, top: drawingTop }]
      }
    >
      {arch === undefined ? null : (
        <PinkArch {...arch} testID="home-arch">
          <Image
            source={illustrations.welcome}
            style={[styles.welcome, { height: arch.width * welcomeRatio, width: arch.width }]}
            testID="home-figure"
          />
        </PinkArch>
      )}
      {circle === undefined ? null : <PinkCircle {...circle} testID="home-circle" />}
      {figure === undefined ? null : (
        <Image
          source={illustrations.stretch}
          style={[styles.figure, figure]}
          testID="home-figure"
        />
      )}
    </View>
  );
}

/**
 * Inicio while there is nothing to show of a Plan (follow-up 360): one big
 * drawing, what she needs to know in the middle and one solid button; the
 * promotions and the shortcuts follow. On a lying tablet the words stand
 * beside the drawing.
 */
export function HomeStage({
  action,
  error = null,
  eyebrow,
  lines = [],
  second,
  testID,
  title,
  waits,
}: {
  action?: StageAction;
  error?: string | null;
  eyebrow?: string;
  lines?: readonly string[];
  /** A link under the button. */
  second?: Omit<StageAction, "busy" | "icon">;
  testID: string;
  title: string;
  /** In the button's place while there is nothing for her to do. */
  waits?: { icon: GlyphName; message: string; testID?: string };
}) {
  const { fontScale } = useWindowDimensions();
  const stage = useContext(HomeStageContext);
  if (stage === null) return null;
  const { layout, promotions, shortcuts } = stage;
  const { big, column, margin, side } = layout;
  const guest = layout.arch !== undefined;
  const words = (
    <>
      <View style={{ gap: guest ? 6 : 4, marginTop: layout.wordsGap }}>
        {eyebrow === undefined ? null : (
          <Text
            style={styles.centred}
            variant={big ? "capa-18-600" : guest ? "capa-16-600" : "capa-14-600"}
          >
            {eyebrow}
          </Text>
        )}
        <Text
          accessibilityLabel={title}
          accessibilityRole="header"
          maxFontSizeMultiplier={1.25}
          style={styles.centred}
          variant={layout.title}
        >
          {balancedText(title)}
        </Text>
        {lines.map((line) => (
          <Text
            accessibilityLabel={line}
            key={line}
            style={styles.centred}
            variant={big ? "cuerpo-18" : "cuerpo-grande"}
          >
            {balancedText(line)}
          </Text>
        ))}
      </View>
      <View style={{ marginTop: layout.actionsGap }}>
        {action === undefined ? null : (
          <PrimaryButton
            {...action}
            icon={fontScale > iconlessTypeScale ? undefined : action.icon}
            label={action.busy && action.icon !== undefined ? "Preparando…" : action.label}
            size="stage"
            tight
          />
        )}
        {waits === undefined ? null : <NoticeRow {...waits} centred />}
        {error === null ? null : (
          <NoticeRow danger message={error} style={styles.error} testID="home-payment-error" />
        )}
        {second === undefined ? null : (
          <TextButton {...second} size="large" style={styles.second} />
        )}
      </View>
      {promotions === null ? null : <View style={styles.promotions}>{promotions}</View>}
      {shortcuts === null ? null : (
        <View style={{ marginTop: big ? 28 : second === undefined ? 20 : 10 }}>{shortcuts}</View>
      )}
    </>
  );
  if (side !== undefined && column !== undefined) {
    return (
      <View style={[styles.side, side, { marginHorizontal: -margin }]} testID={testID}>
        <StageDrawing layout={layout} />
        <View style={{ marginLeft: column.left, width: column.width }} testID="home-column">
          {words}
        </View>
      </View>
    );
  }
  return (
    <View testID={testID}>
      <StageDrawing layout={layout} />
      <View style={big && styles.column} testID="home-column">
        {words}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  beside: { left: 0, position: "absolute", right: 0 },
  centred: { textAlign: "center" },
  column: { alignSelf: "center", maxWidth: 460, width: "100%" },
  error: { marginTop: 12 },
  figure: { position: "absolute" },
  promotions: { marginTop: 14 },
  second: { alignSelf: "center", justifyContent: "center", marginTop: 2, minHeight: 46 },
  side: { justifyContent: "center" },
  welcome: { bottom: 0, left: 0, position: "absolute" },
});
