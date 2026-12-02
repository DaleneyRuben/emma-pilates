import type { ReactNode } from "react";
import { Image, StyleSheet, View } from "react-native";

import { Glyph, type GlyphName } from "./glyph";
import { PrimaryButton } from "./primary-button";
import { TextButton } from "./text-button";
import { Text } from "./text";
import { colors, shadows, spacing } from "./tokens";

type Action = { label: string; onPress: () => void; testID?: string };

export type StateScreenProps = {
  /** Extra content under the note, such as a details group or a custom action. */
  children?: ReactNode;
  icon?: GlyphName;
  /**
   * An empty state's pilates drawing (rule 24), in a 148 pt white disc in
   * place of the glyph. The board of each screen names the figure.
   */
  illustration?: number;
  /**
   * Every layout draws the white state card (Rosa Emma). `centred` (the
   * default) fills the space under the header and keeps the card at its top;
   * `inList` and `card` place it in the flow of a list.
   */
  layout?: "card" | "centred" | "inList";
  /** One note; keep it to two lines of copy. */
  note?: string;
  primaryAction?: Action;
  testID?: string;
  /** The prefix of the disc and glyph ids, `state-screen` unless told otherwise. */
  testIDPrefix?: string;
  textAction?: Action;
  /** A short title in `titulo-fila`, five words at most and no full stop; a
   * sentence goes in `note` (follow-up 285). */
  title: string;
  /** Kept for callers: every glyph is plain since FIX-089. */
  plainIcon?: boolean;
  /** Kept for callers: an error is said in words, never in colour (FIX-089). */
  tone?: "brand" | "error";
};

/**
 * An empty, pending, success, or error state (follow-up 225 §6): the title in
 * `titulo-fila` and the note in `cuerpo`, centred on the white card
 * (follow-up 285).
 */
export function StateScreen({
  children,
  icon,
  illustration,
  layout = "centred",
  note,
  primaryAction,
  testID,
  testIDPrefix = "state-screen",
  textAction,
  title,
}: StateScreenProps) {
  const hasActions = primaryAction !== undefined || textAction !== undefined;
  const block = (
    <View
      style={[styles.block, layout === "inList" && styles.inList]}
      testID={layout === "centred" ? undefined : testID}
    >
      {illustration === undefined ? null : (
        <View style={styles.figure} testID={`${testIDPrefix}-illustration`}>
          <Image source={illustration} style={styles.figureImage} />
        </View>
      )}
      {icon === undefined || illustration !== undefined ? null : (
        <View style={styles.disc} testID={`${testIDPrefix}-disc`}>
          <Glyph
            color={colors.text}
            name={icon}
            size={28}
            strokeWidth={1.6}
            testID={`${testIDPrefix}-icon-${icon}`}
          />
        </View>
      )}
      <Text accessibilityRole="header" style={styles.centredText} variant="titulo-bloque">
        {title}
      </Text>
      {note === undefined ? null : (
        <Text style={styles.centredText} variant="cuerpo">
          {note}
        </Text>
      )}
      {children}
      {hasActions ? (
        <View style={styles.actions} testID={`${testIDPrefix}-actions`}>
          {primaryAction === undefined ? null : <PrimaryButton {...primaryAction} />}
          {textAction === undefined ? null : <TextButton {...textAction} />}
        </View>
      ) : null}
    </View>
  );
  if (layout !== "centred") return block;
  // The full-screen state keeps its card at the top of the space it fills.
  return (
    <View style={styles.centred} testID={testID}>
      {block}
    </View>
  );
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
  centred: { flex: 1 },
  centredText: { textAlign: "center" },
  disc: {
    ...shadows.card,
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 32,
    height: 64,
    justifyContent: "center",
    width: 64,
  },
  figure: {
    ...shadows.card,
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 74,
    height: 148,
    justifyContent: "center",
    overflow: "hidden",
    width: 148,
  },
  figureImage: { height: 103, resizeMode: "contain", width: 150 },
  inList: { alignSelf: "stretch" },
});
