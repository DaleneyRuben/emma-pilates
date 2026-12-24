import type { ReactNode } from "react";
import { Image, StyleSheet, View } from "react-native";

import { Glyph, type GlyphName } from "./glyph";
import { illustrationAspect } from "./illustrations";
import { OutlinedButton } from "./outlined-button";
import { PrimaryButton } from "./primary-button";
import { TextButton } from "./text-button";
import { Text } from "./text";
import { colors, shadows, spacing, surfaces } from "./tokens";

type Action = { label: string; onPress: () => void; testID?: string };

export type StateScreenProps = {
  /** Extra content under the note, such as a details group or a custom action. */
  children?: ReactNode;
  /** A result's disc: 56 pt (kit `resultado` on most boards) or 64 pt. */
  discSize?: 56 | 64;
  /** With `ground`, no side inset: its button is as wide as the cards (344s). */
  flush?: boolean;
  icon?: GlyphName;
  /** The error kit's alert is 30 pt with a 1.7 stroke; other glyphs are 28 pt. */
  iconSize?: 28 | 30;
  /**
   * An empty state's pilates drawing (rule 24), in a 148 pt white disc in
   * place of the glyph. The board of each screen names the figure.
   */
  illustration?: number;
  /** The drawing's disc: 148 pt, or the boards' smaller 104 and 112 pt figures. */
  figureSize?: 104 | 112 | 148;
  /**
   * `centred` (the default) fills the space under the header and keeps the
   * block at its top; `middle` fills it too and holds the block in its
   * middle (C02z «Algo salió mal»); `ground` and `inList` place it in the
   * flow of a list. `card` draws the block between lines, or without them around a button (344u);
   * `result` is the kit's `resultado` card with a rosa 100 disc; `prompt` is
   * a tablet panel's «nothing chosen» block (in the panel's card) with a
   * rosa 50 disc and a `titulo-fila` title.
   */
  layout?: "card" | "centred" | "ground" | "inList" | "middle" | "prompt" | "result";
  /** One note; keep it to two lines of copy. */
  note?: string;
  /** The glyph of a failure that stands alone (C02z2 draws it red). */
  iconTone?: "destructivo" | "ink";
  /** A retry notice in an error state is red (design principles §7b). */
  noteTone?: "destructivo" | "ink";
  /** The one step of a state whose board draws it in outline (C03s), as wide as the content. */
  outlinedAction?: Action;
  primaryAction?: Action;
  testID?: string;
  /** The prefix of the disc and glyph ids, `state-screen` unless told otherwise. */
  testIDPrefix?: string;
  textAction?: Action;
  /** With `result`, the tighter card E-D15 draws: 22/18 padding, gap 8. */
  tightResult?: boolean;
  /** A short serif title in `titulo-bloque`; a sentence goes in `note`. */
  title: string;
  /** «Algo salió mal» is red whole (C02z, C02z2). */
  titleTone?: "destructivo" | "ink";
  /** Kept for callers: every glyph is plain since FIX-089. */
  plainIcon?: boolean;
  /** Kept for callers: an error is said in words, never in colour (FIX-089). */
  tone?: "brand" | "error";
};

/**
 * An empty, pending, success, or error state (redesign, rules 23–25): the
 * glyph on a white disc (or an empty state's drawing), the title in
 * `titulo-bloque` and the note in `cuerpo`, centred on the ground.
 */
export function StateScreen({
  children,
  discSize = 64,
  figureSize = 148,
  flush = false,
  icon,
  iconSize = 28,
  iconTone = "ink",
  illustration,
  layout = "centred",
  note,
  noteTone = "ink",
  outlinedAction,
  primaryAction,
  testID,
  testIDPrefix = "state-screen",
  textAction,
  tightResult = false,
  title,
  titleTone = "ink",
}: StateScreenProps) {
  const fills = layout === "centred" || layout === "middle";
  const hasButton = primaryAction !== undefined || outlinedAction !== undefined;
  const hasActions = hasButton || textAction !== undefined;
  const wrapped = layout === "card" || fills;
  const block = (
    <View
      style={[
        styles.block,
        layout === "inList" && styles.inList,
        flush && styles.flush,
        layout === "result" && styles.result,
        layout === "result" && tightResult && styles.resultTight,
        layout === "prompt" && styles.prompt,
        // Its button is as wide as the screen's content (344u).
        hasButton && styles.flush,
        primaryAction !== undefined &&
          (layout === "prompt" || layout === "result") &&
          styles.controls,
      ]}
      testID={wrapped ? undefined : testID}
    >
      {illustration === undefined ? null : (
        <View
          style={[figureStyle(figureSize), styles.drawing]}
          testID={`${testIDPrefix}-illustration`}
        >
          <Image
            source={illustration}
            style={figureImageStyle(figureSize)}
            testID={`${testIDPrefix}-figure`}
          />
        </View>
      )}
      {icon === undefined || illustration !== undefined ? null : (
        <View style={discStyle(layout, discSize)} testID={`${testIDPrefix}-disc`}>
          <Glyph
            color={iconTone === "destructivo" ? colors.destructivo : colors.text}
            name={icon}
            size={iconSize}
            strokeWidth={iconSize === 30 ? 1.7 : 1.6}
            testID={`${testIDPrefix}-icon-${icon}`}
          />
        </View>
      )}
      <Text
        accessibilityRole="header"
        style={styles.centredText}
        tone={titleTone}
        variant={layout === "prompt" ? "titulo-fila" : "titulo-bloque"}
      >
        {title}
      </Text>
      {note === undefined ? null : (
        <Text style={styles.centredText} tone={noteTone} variant="cuerpo">
          {note}
        </Text>
      )}
      {children}
      {hasActions ? (
        <View style={styles.actions} testID={`${testIDPrefix}-actions`}>
          {primaryAction === undefined ? null : <PrimaryButton {...primaryAction} />}
          {outlinedAction === undefined ? null : <OutlinedButton {...outlinedAction} />}
          {textAction === undefined ? null : <TextButton {...textAction} />}
        </View>
      ) : null}
    </View>
  );
  if (layout === "card") {
    return (
      <View style={primaryAction === undefined ? styles.card : surfaces.controls} testID={testID}>
        {block}
      </View>
    );
  }
  if (!fills) return block;
  // The full-screen state keeps its card at the top of the space it fills,
  // or in its middle.
  return (
    <View style={[styles.centred, layout === "middle" && styles.middle]} testID={testID}>
      {block}
    </View>
  );
}

function discStyle(layout: StateScreenProps["layout"], size: 56 | 64) {
  const look =
    layout === "result" ? styles.resultDisc : layout === "prompt" ? styles.promptDisc : styles.disc;
  return [styles.discBox, look, { borderRadius: size / 2, height: size, width: size }];
}

function figureStyle(size: 104 | 112 | 148) {
  return [styles.figure, { borderRadius: size / 2, height: size, width: size }];
}

// The drawing is a little wider than its disc (150 in 148, 108 in 104, 116 in
// 112). The side stretch's file carries its own margin, so it shows whole
// (item 5b); any other drawing is contained in the same box.
function figureImageStyle(size: 104 | 112 | 148) {
  const width = size === 148 ? 150 : size + 4;
  return [styles.figureImage, { height: Math.round(width / illustrationAspect.sideInDisc), width }];
}

// Redesign (kit `states.cjs`): the state stands on the ground, centred, with
// its glyph on a white disc (or a drawing for an empty state), a serif title,
// one sentence in `cuerpo` and the next step under it.
const styles = StyleSheet.create({
  actions: { alignSelf: "stretch", gap: spacing.xs, marginTop: spacing.sm },
  block: {
    alignItems: "center",
    gap: spacing.smLg,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xl,
  },
  // Kit `tarjeta` around the empty block (S21, board E-I04).
  card: { ...surfaces.card, paddingBottom: spacing.sm },
  centred: { flex: 1 },
  controls: { ...surfaces.controls, borderBottomWidth: 0, borderTopWidth: 0, paddingBottom: 0 },
  centredText: { textAlign: "center" },
  disc: { ...shadows.card, backgroundColor: colors.card },
  discBox: { alignItems: "center", justifyContent: "center" },
  figure: {
    ...shadows.card,
    alignItems: "center",
    backgroundColor: colors.card,
    justifyContent: "center",
    overflow: "hidden",
  },
  figureImage: { resizeMode: "contain" },
  // C05b: 16 from the drawing to the title, 10 of them the block's gap.
  drawing: { marginBottom: spacing.smd },
  flush: { alignSelf: "stretch", paddingHorizontal: 0 },
  inList: { alignSelf: "stretch" },
  // A tablet panel's «nothing chosen» prompt (03Tc, 17Tn, E-C01T, audit row
  // 32): gap 12, 28 over and under.
  prompt: {
    ...surfaces.card,
    alignSelf: "stretch",
    gap: spacing.md,
    paddingHorizontal: 0,
    paddingVertical: spacing.xlLg + 2,
  },
  promptDisc: {
    backgroundColor: colors.background,
    borderColor: colors.borderSoft,
    borderWidth: 1,
  },
  // Kit `resultado` (C24b, C25b, E-P06): 24 over and 20 under, gap 10.
  result: {
    ...surfaces.card,
    alignSelf: "stretch",
    paddingBottom: spacing.xlSm,
    paddingHorizontal: 0,
    paddingTop: spacing.xl,
  },
  resultDisc: { backgroundColor: colors.secondaryTint },
  resultTight: { gap: spacing.sm, paddingBottom: 22, paddingTop: 22 },
  middle: { justifyContent: "center" },
});
