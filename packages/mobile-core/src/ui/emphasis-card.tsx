import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { useInDetailPanel } from "./detail-panel-context";
import { Glyph, type GlyphName } from "./glyph";
import { Text } from "./text";
import { colors, radii, spacing, surfaces } from "./tokens";

type Action = {
  /** A line icon before the label, such as «Compartir tu código»'s share (C16, E-F13). */
  icon?: GlyphName;
  label: string;
  onPress: () => void;
  testID?: string;
  /** Fills the card's width at 48 pt, radius 16: C02f's «Reservar mi clase gratis», E-F13. */
  wide?: boolean;
};

export type EmphasisCardProps = {
  /** At most one «On emphasis» white pill button. */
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
  testID?: string;
  /** A white `titulo-bloque` title. */
  title?: string;
  /** Beside its list (a `DetailPanel`), a white card with ink words (D32T). */
  whiteInPanel?: boolean;
};

/**
 * The tone for words a screen puts inside a `whiteInPanel` hero: white on the
 * 600 hero, ink once it is a white card beside its list (rule 19, D32T).
 */
export function useHeroTone(whiteInPanel = true): "ink" | "onDark" {
  const inPanel = useInDetailPanel();
  return whiteInPanel && inPanel ? "ink" : "onDark";
}

/**
 * The screen's one solid 600 hero (Rosa Emma): radius 24, padding 20, white text.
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
  testID,
  title,
  whiteInPanel = false,
}: EmphasisCardProps) {
  const tone = useHeroTone(whiteInPanel);
  return (
    <View style={[styles.card, tone === "ink" && styles.cardInPanel]} testID={testID}>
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
        <Text tone={tone} variant="titulo-bloque">
          {title}
        </Text>
      )}
      {note === undefined ? null : (
        <Text tone={tone} variant="cuerpo">
          {note}
        </Text>
      )}
      {children}
      {action === undefined ? null : <OnEmphasisButton {...action} />}
    </View>
  );
}

/** The white pill action on the hero block, 44 high (follow-up 225 §4), in ink `boton`. */
export function OnEmphasisButton({ icon, label, onPress, testID, wide = false }: Action) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.button, wide && styles.wide, pressed && styles.pressed]}
      testID={testID}
    >
      {icon === undefined ? null : (
        <Glyph color={colors.text} name={icon} size={18} strokeWidth={1.7} />
      )}
      <Text variant="boton">{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: colors.white,
    borderRadius: radii.pill,
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: spacing.xlSm,
  },
  card: { ...surfaces.emphasis, gap: spacing.sm, padding: spacing.xlSm },
  // The hero's gradient is an image over its colour: clear it, or it paints over the white.
  cardInPanel: { ...surfaces.card, experimental_backgroundImage: [] },
  wide: { alignSelf: "stretch", borderRadius: radii.button, minHeight: 48 },
  pressed: { opacity: 0.85 },
});
