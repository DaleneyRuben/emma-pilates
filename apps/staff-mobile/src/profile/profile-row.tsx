import { Chevron, colors, Glyph, type GlyphName, spacing, Text } from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

/**
 * A Perfil row (S23, walkthrough n.º 16 after the Client's C18): the line
 * glyph on a 40 pt rosa 100 disc (redesign kit `icoDisc`), the label in `titulo-fila`, the unread count in
 * Rosa profundo or a short value, and the chevron.
 */
export function ProfileRow({
  badge = 0,
  detail,
  icon,
  label,
  onPress,
  testID,
  tone = "default",
  value,
  valueTone,
}: {
  badge?: number;
  /** E-F31 «Tiene un problema»: a standing to act on, under the label. */
  detail?: string;
  icon: GlyphName;
  label: string;
  onPress: () => void;
  testID?: string;
  tone?: "default" | "error";
  /** A short value before the chevron, such as the Trainer's code. */
  value?: string;
  /**
   * FIX-072: marks the value as a payout QR's standing, said in the one ink;
   * «muted» is what is missing, in `compacto` (E-M04 «Sin subir»).
   */
  valueTone?: "muted" | "warning" | "error";
}) {
  const error = tone === "error";
  const content = (
    <>
      <View style={styles.disc} testID="profile-row-disc">
        <Glyph color={colors.text} name={icon} size={20} strokeWidth={1.6} />
      </View>
      <View style={styles.label}>
        <Text variant="titulo-fila">{label}</Text>
        {detail === undefined ? null : <Text variant="compacto-600">{detail}</Text>}
      </View>
      {badge > 0 ? (
        <View style={styles.badge} testID="notifications-row-badge">
          <Text allowFontScaling={false} tone="onDark" variant="pastilla">
            {badge > 9 ? "9+" : String(badge)}
          </Text>
        </View>
      ) : null}
      {value === undefined ? null : (
        // E-F01 (audit SE-03): the value, a code or a standing, in `compacto-600`.
        <Text style={styles.value} variant={valueTone === "muted" ? "compacto" : "compacto-600"}>
          {value}
        </Text>
      )}
      {error ? null : <Chevron flush size={16} strokeWidth={1.5} tone="muted" />}
    </>
  );
  return (
    <Pressable
      accessibilityLabel={
        badge > 0
          ? `${label}, ${badge} ${badge === 1 ? "notificación sin leer" : "notificaciones sin leer"}`
          : [label, detail, value].filter(Boolean).join(", ")
      }
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      testID={testID}
    >
      {content}
    </Pressable>
  );
}

ProfileRow.rowLine = 40 + spacing.smLg;

const styles = StyleSheet.create({
  // FIX-089: an unread count is the one badge kept, Rosa profundo with Crema;
  // board E-F01 (audit E29): on the kit's 8 pt rounded square, not a pill.
  badge: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 8,
    height: 24,
    justifyContent: "center",
    minWidth: 24,
    paddingHorizontal: spacing.sm,
  },
  // Walkthrough n.º 16 (E-F01): the 40 pt disc on rosa 100.
  disc: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  // E-F01: the row's label takes the room; its value keeps to 60 percent.
  label: { flex: 1, gap: 1 },
  pressed: { opacity: 0.7 },
  // Audit SE-01 (E-F01 fila): gap 10; flush with the lines (344u).
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.smLg,
    // The boards add the padding to their 48 pt: 58 in all (E-F01, E-F02T).
    minHeight: 58,
    paddingVertical: 5,
  },
  value: { flexShrink: 1, maxWidth: "60%" },
});
