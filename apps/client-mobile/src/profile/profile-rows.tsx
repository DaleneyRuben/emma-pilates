import {
  Chevron,
  colors,
  Glyph,
  type GlyphName,
  spacing,
  StatePill,
  type StatePillTone,
  surfaces,
  Text,
  RowLines,
} from "@pilates/mobile-core";
import { type ReactNode } from "react";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";

/**
 * One Perfil row (C18, Rosa Emma): the line glyph on a 40 pt 100 disc, the
 * label in `titulo-fila`, an optional value in `pastilla` (a state on a 50
 * pill, or a count in words) and the chevron.
 */
export function ProfileRow({
  chevron = true,
  detail,
  icon,
  label,
  onPress,
  pill = false,
  pillTone = "outline",
  value,
}: {
  chevron?: boolean;
  /** A `secundario` line under the label, such as «Cómo llegar, WhatsApp y reglas» (M4). */
  detail?: string;
  icon: GlyphName;
  label: string;
  onPress: () => void;
  /** The value is a state, such as «Activo», drawn as a label. */
  pill?: boolean;
  /** «3 sin leer» asks for attention: the solid label (redesign C18). */
  pillTone?: StatePillTone;
  value?: string;
}) {
  const { fontScale, width } = useWindowDimensions();
  // On the narrowest phone with large type the value goes under the label, whose word would break.
  const under = value !== undefined && width / fontScale < 280;
  const state =
    value === undefined ? null : pill ? (
      // Audit row 23: the label centred in the row, not at its first line.
      <StatePill
        style={under ? styles.underPill : styles.endPill}
        testID="profile-row-pill"
        tone={pillTone}
      >
        {value}
      </StatePill>
    ) : (
      <Text variant="pastilla">{value}</Text>
    );
  return (
    <Pressable
      accessibilityLabel={[label, detail, value].filter(Boolean).join(", ")}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.disc} testID="profile-row-disc">
        <Glyph color={colors.text} name={icon} size={20} strokeWidth={1.7} />
      </View>
      {/* Follow-up 293: a row is its label alone, with no line under it. */}
      {detail === undefined && !under ? (
        <Text style={styles.label} variant="titulo-fila">
          {label}
        </Text>
      ) : (
        <View style={styles.labels}>
          <Text variant="titulo-fila">{label}</Text>
          {detail === undefined ? null : <Text variant="secundario">{detail}</Text>}
          {under ? state : null}
        </View>
      )}
      {under ? null : state}
      {chevron ? <Chevron flush size={16} /> : null}
    </Pressable>
  );
}

/** A Perfil section's rows, a soft line between them. */
export function ProfileRowCard({
  children,
  closed = false,
}: {
  children: ReactNode;
  /** C18p3: «Plan actual» alone, as the closed card her plan would fill. */
  closed?: boolean;
}) {
  return (
    <View style={closed ? styles.closed : styles.card}>
      <RowLines inset={40 + spacing.smLg} testID="profile-row-divider">
        {children}
      </RowLines>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { ...surfaces.card, overflow: "hidden" },
  closed: { ...surfaces.outlined, justifyContent: "center", minHeight: 64, paddingHorizontal: 14 },
  // Redesign (kit `menu`): the icon on a 40 pt 100 disc.
  disc: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  endPill: { alignSelf: "center" },
  label: { flex: 1 },
  labels: { flex: 1, gap: 1 },
  pressed: { backgroundColor: colors.rowHover },
  // Audit CH-13 (C18 fila): gap 10, padding 6/0 (344u) added to 48 pt, 60 in all.
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.smLg,
    minHeight: 60,
    paddingVertical: spacing.smd,
  },
  underPill: { alignSelf: "flex-start" },
});
