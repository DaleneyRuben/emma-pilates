import {
  Bone,
  colors,
  Glyph,
  type GlyphName,
  radii,
  spacing,
  Text,
  useIsTablet,
} from "@pilates/mobile-core";
import { useState } from "react";
import {
  type LayoutChangeEvent,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";

import { unknownFigure } from "../../ui/home-tile";
import { useNarrowPhone } from "../../ui/narrow-phone";

/** What a box says: what waits, that nothing does, or that it could not be read. */
export type BoxState =
  | { kind: "calm"; words: string }
  | { figure: string; kind: "waiting"; sub: string; urgent?: boolean }
  | { kind: "unknown" };

/** The phone's larger letters: a waiting box leaves its icon out. */
const largeLetters = 1.2;

/** The boards' three sizes: a phone of 320, a phone and a tablet (8D). */
export function useBoxSize() {
  const { fontScale } = useWindowDimensions();
  const small = useNarrowPhone();
  const tablet = useIsTablet();
  return { large: fontScale >= largeLetters, small, tablet };
}

/**
 * One box of the Administrator's Inicio (8D, owner, 2026-12-24). What waits
 * leads with its figure over a shadow; what is up to date is low, on the
 * ground, with a fine line. One that could not be read shows a dash, never
 * «Al día». The boxes of a row share one height.
 */
export function HomeBox({
  allCalm = false,
  icon,
  label,
  onPress,
  state,
  testID,
}: {
  /** With all eight up to date they stand a little taller. */
  allCalm?: boolean;
  icon: GlyphName;
  label: string;
  onPress: () => void;
  state: BoxState;
  testID: string;
}) {
  const { large, small, tablet } = useBoxSize();
  const [boxWidth, setBoxWidth] = useState<number>();
  const [figureWidth, setFigureWidth] = useState<number>();
  const [shrunk, setShrunk] = useState<string>();

  if (state.kind !== "waiting") {
    const words = state.kind === "calm" ? state.words : unknownFigure;
    const disc = small ? 30 : large ? 32 : 36;
    return (
      <Pressable
        accessibilityLabel={`${label}, ${words}`}
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [
          styles.box,
          styles.calm,
          (small || large) && styles.calmTight,
          (tablet || allCalm || large) && styles.calmTall,
          pressed && styles.pressed,
        ]}
        testID={testID}
      >
        <Disc icon={icon} size={disc} />
        <View style={styles.calmWords}>
          <Text variant="titulo-fila">{label}</Text>
          <View style={styles.calmState}>
            {state.kind === "calm" ? (
              <Glyph color={colors.text} name="check" size={14} strokeWidth={1.7} />
            ) : null}
            <Text style={styles.calmText} variant="compacto">
              {words}
            </Text>
          </View>
        </View>
      </Pressable>
    );
  }

  const side = tablet ? spacing.lg : small ? 11 : 13;
  const disc = tablet ? 36 : small ? 28 : 32;
  // An amount too long for the box takes the icon's place.
  const fits =
    boxWidth === undefined ||
    figureWidth === undefined ||
    figureWidth + spacing.xs + disc <= boxWidth - side - (tablet ? 14 : 11);
  // STB-034: a figure shrinks only once it fills its box; asked to fit from the
  // start, iOS drew some amounts smaller than the other boxes' figures.
  const room = `${state.figure} ${boxWidth}`;
  const full =
    boxWidth !== undefined && figureWidth !== undefined && figureWidth >= boxWidth - 2 * side - 3;
  if (full && shrunk !== room) setShrunk(room);
  return (
    <Pressable
      accessibilityLabel={`${label}, ${state.figure}, ${state.sub}`}
      accessibilityRole="button"
      onLayout={(event: LayoutChangeEvent) => setBoxWidth(event.nativeEvent.layout.width)}
      onPress={onPress}
      style={({ pressed }) => [
        styles.box,
        styles.waiting,
        { paddingHorizontal: side },
        tablet && styles.waitingTablet,
        pressed && styles.pressed,
      ]}
      testID={testID}
    >
      {large || !fits ? null : (
        <View style={tablet ? styles.cornerTablet : styles.corner}>
          <Disc icon={icon} size={disc} />
        </View>
      )}
      <Text
        adjustsFontSizeToFit={shrunk === room}
        minimumFontScale={0.6}
        numberOfLines={1}
        onLayout={(event) => setFigureWidth(event.nativeEvent.layout.width)}
        style={styles.figure}
        testID={`${testID}-figure`}
        variant={tablet ? "hora-tarjeta" : small ? "cifra" : "cifra"}
      >
        {state.figure}
      </Text>
      <Text style={styles.label} variant="titulo-fila">
        {label}
      </Text>
      <Text
        tone={state.urgent ? "destructivo" : undefined}
        variant={state.urgent ? "boton-chico" : "compacto"}
      >
        {state.sub}
      </Text>
    </Pressable>
  );
}

/** A box's place while Inicio loads. */
export function BoneBox() {
  return (
    <View style={[styles.box, styles.calm, styles.calmTall]} testID="home-box-bone">
      <Bone height={36} radius={18} width={36} />
      <View style={styles.bones}>
        <Bone height={13} width={74} />
        <Bone height={11} width={46} />
      </View>
    </View>
  );
}

function Disc({ icon, size }: { icon: GlyphName; size: number }) {
  return (
    <View
      style={[styles.disc, { borderRadius: size / 2, height: size, width: size }]}
      testID="home-box-disc"
    >
      <Glyph color={colors.text} name={icon} size={18} strokeWidth={1.7} />
    </View>
  );
}

const styles = StyleSheet.create({
  bones: { gap: spacing.sm },
  box: {
    borderColor: colors.borderSoft,
    borderRadius: radii.button,
    borderWidth: 1,
    flex: 1,
    minWidth: 0,
  },
  calm: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.smLg,
    minHeight: 58,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  calmState: { alignItems: "center", flexDirection: "row", gap: spacing.xs },
  calmTall: { minHeight: 72 },
  calmText: { flexShrink: 1 },
  calmTight: { gap: spacing.sm, paddingHorizontal: 9 },
  calmWords: { flex: 1, minWidth: 0 },
  corner: { position: "absolute", right: 11, top: 11 },
  cornerTablet: { position: "absolute", right: spacing.mdLg, top: spacing.mdLg },
  disc: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    justifyContent: "center",
  },
  figure: { alignSelf: "flex-start" },
  label: { marginTop: "auto", paddingTop: spacing.smd },
  pressed: { opacity: 0.85 },
  // The one shadow of the boxes: what waits stands over the ground (8D).
  waiting: {
    backgroundColor: colors.card,
    boxShadow: "0 10px 18px -14px rgba(147,97,93,0.9)",
    minHeight: 96,
    paddingVertical: 11,
  },
  waitingTablet: { minHeight: 112, paddingVertical: 15 },
});
