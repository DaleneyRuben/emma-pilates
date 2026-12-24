import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { useInDetailPanel } from "./detail-panel-context";
import type { GlyphName } from "./glyph";
import { PrimaryButton } from "./primary-button";
import { Text } from "./text";
import { spacing, surfaces } from "./tokens";

type Action = {
  /** A line icon before the label, such as «Compartir tu código»'s share (C16, E-F13). */
  icon?: GlyphName;
  label: string;
  onPress: () => void;
  testID?: string;
  /** Ignored since 1.7.0: the action under the card is always the full-width solid button. */
  wide?: boolean;
};

export type EmphasisCardProps = {
  /** At most one action: the solid button under the card (344p #3). */
  action?: Action;
  /** Custom content between the note and the action: a big number, a progress bar. */
  children?: ReactNode;
  /** The uppercase `etiqueta` on top, in white. */
  eyebrow?: string;
  /** A row above everything, such as «Te invitó Lucía» with her initials (C02f). */
  lead?: ReactNode;
  /** One line of white `cuerpo`. */
  note?: string;
  /** A short fact such as «15 % de descuento», white `pastilla` (no pill, FIX-089). */
  pill?: string;
  /** A board's own padding, such as 20/20/8 in «Por confirmar» (E-D01). */
  style?: StyleProp<ViewStyle>;
  testID?: string;
  /** The title at 26. */
  title?: string;
  /** Beside its list (a `DetailPanel`), a white card with ink words (D32T). */
  whiteInPanel?: boolean;
};

/**
 * The tone for words a screen puts inside a `whiteInPanel` hero: white on the
 * 600 hero, ink once it is a white card beside its list (rule 19, D32T).
 */
export function useHeroTone(whiteInPanel = true): "ink" | "onRose" {
  const inPanel = useInDetailPanel();
  return whiteInPanel && inPanel ? "ink" : "onRose";
}

/**
 * The screen's one solid 600 hero (Rosa Emma): radius 24, padding 18/20/20, white text.
 * With `whiteInPanel`, beside a list that already has the hero it is a white
 * card with ink words (rule 19; board D32T draws it so, D16T and M06T do not).
 */
export function EmphasisCard({
  action,
  children,
  eyebrow,
  lead,
  note,
  pill,
  style,
  testID,
  title,
  whiteInPanel = false,
}: EmphasisCardProps) {
  const tone = useHeroTone(whiteInPanel);
  const card = (
    <View style={[styles.card, tone === "ink" && styles.cardInPanel, style]} testID={testID}>
      {lead}
      {eyebrow === undefined ? null : (
        <Text tone={tone} variant="etiqueta">
          {eyebrow}
        </Text>
      )}
      {pill === undefined ? null : (
        <View>
          <Text tone={tone} variant="pastilla">
            {pill}
          </Text>
        </View>
      )}
      {title === undefined ? null : (
        <Text tone={tone} variant="titulo-seccion">
          {title}
        </Text>
      )}
      {note === undefined ? null : (
        <Text tone={tone} variant="cuerpo">
          {note}
        </Text>
      )}
      {children}
    </View>
  );
  if (action === undefined) return card;
  // 344p #3: a rose card holds information only; its action is the solid button 12 under it.
  return (
    <View style={styles.withAction}>
      {card}
      <OnEmphasisButton {...action} />
    </View>
  );
}

/**
 * A rose card's action (1.7.0, 344p #3): the app's solid primary button, placed under the card
 * by its screen, never inside it.
 */
export function OnEmphasisButton({ icon, label, onPress, testID }: Action) {
  return <PrimaryButton icon={icon} label={label} onPress={onPress} testID={testID} />;
}

const styles = StyleSheet.create({
  // E-R03, E-H13: 18 over, 20 at the sides and under, 6 between lines.
  card: {
    ...surfaces.emphasis,
    gap: spacing.smd,
    paddingBottom: spacing.xlSm,
    paddingHorizontal: spacing.xlSm,
    paddingTop: spacing.lgXl,
  },
  // The hero's gradient is an image over its colour: clear it, or it paints over the white.
  cardInPanel: { ...surfaces.card, paddingHorizontal: 0, experimental_backgroundImage: [] },
  withAction: { gap: spacing.md },
});
