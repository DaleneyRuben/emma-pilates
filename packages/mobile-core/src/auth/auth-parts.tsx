import type { PropsWithChildren } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Glyph } from "../ui/glyph";
import { OutlinedButton } from "../ui/outlined-button";
import { Text } from "../ui/text";
import { colors, radii, rosa, spacing } from "../ui/tokens";
import { formatCountdown } from "./countdown";

/** S01/S18 suggest the studio's own domain to the team (MOB-036). */
/** The email example, given under the field (FormB, FIX-089). */
export const emailHint = (teamAccess: boolean) =>
  `Ej.: ${teamAccess ? "tu@emmapilates.bo" : "tu@correo.com"}`;

/**
 * A form-level failure above the fields: never says which field failed. White
 * on the 50 ground; «sheet» fills it rosa 50 on the white access sheet
 * (C01e, C01w3, E-A02, E-A06e, E-A15c).
 */
export function FormAlert({
  children,
  surface = "ground",
}: PropsWithChildren<{ surface?: "ground" | "sheet" }>) {
  return (
    <View
      accessibilityRole="alert"
      accessible
      style={[styles.alert, surface === "sheet" && styles.alertOnSheet]}
      testID="form-alert"
    >
      <Glyph
        color={colors.destructivo}
        name="alert"
        size={18}
        strokeWidth={1.7}
        testID="form-alert-icon"
      />
      <Text style={styles.alertText} tone="destructivo" variant="cuerpo">
        {children}
      </Text>
    </View>
  );
}

/** A neutral server wait with its remaining time, as the throttled frames draw it. */
export function WaitNotice({
  message,
  remainingSeconds,
  surface = "screen",
  waitLabel,
}: {
  message: string;
  remainingSeconds: number;
  /**
   * «screen» (default) a white box on the 50 ground (C20l, C01b2g, C01m4);
   * «sheet» the 50 fill on the white sign-in sheet (C01t); «card» a white box
   * ruled in 400 on a pending card's tint, as S06 draws it; «ground» a white
   * box ruled in rosa 200 on the team's recovery screen (E-A04b).
   */
  surface?: "card" | "ground" | "screen" | "sheet";
  /** The start of the countdown line, such as «Podrás intentarlo en». */
  waitLabel: string;
}) {
  return (
    <View
      style={[
        styles.notice,
        surface === "sheet" && styles.noticeOnSheet,
        surface === "card" && styles.noticeOnCard,
        surface === "ground" && styles.noticeOnGround,
      ]}
      testID="wait-notice"
    >
      <Glyph
        color={colors.destructivo}
        name="clock"
        size={18}
        strokeWidth={1.4}
        style={styles.clock}
        testID="wait-notice-clock"
      />
      <View style={styles.noticeBody}>
        <Text accessibilityRole="alert" tone="destructivo" variant="cuerpo">
          {message}
        </Text>
        {/* The time is the sentence's key datum: in weight, the rest regular. */}
        <Text variant="cuerpo">
          {`${waitLabel} `}
          <Text variant="titulo-fila">{formatCountdown(remainingSeconds)}</Text>.
        </Text>
      </View>
    </View>
  );
}

/** An outlined action under the primary one, such as «Reenviar correo» (C01c, C01x). */
export function SecondaryButton({
  busy = false,
  disabled = false,
  label,
  onPress,
  tone = "neutral",
}: {
  busy?: boolean;
  disabled?: boolean;
  label: string;
  onPress: () => void;
  /** «error» draws the Destructivo outline (C01x «Sí, cancelar registro», decision 10). */
  tone?: "error" | "neutral";
}) {
  return (
    <OutlinedButton
      busy={busy}
      disabled={disabled}
      label={label}
      onPress={onPress}
      tone={tone === "error" ? "error" : "primary"}
    />
  );
}

/** A discreet action in the muted tone, such as «Cancelar registro». */
export function QuietButton({
  disabled = false,
  label,
  onPress,
}: {
  disabled?: boolean;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={spacing.sm}
      onPress={onPress}
      style={styles.quiet}
    >
      <Text variant="enlace">{label}</Text>
    </Pressable>
  );
}

/** The quiet line under a form that switches mode, such as «¿No tienes una cuenta? Regístrate». */
export function FooterPrompt({
  action,
  onPress,
  prompt,
  tall = false,
}: {
  action: string;
  onPress: () => void;
  prompt: string;
  /** Under a form's button the line is a plain 44 pt row on the ground (C01b). */
  tall?: boolean;
}) {
  return (
    <View style={styles.footer}>
      <View style={[styles.footerLine, tall && styles.footerTall]} testID="footer-prompt-line">
        <Text variant="cuerpo">{prompt}</Text>
        <Pressable
          accessibilityLabel={action}
          accessibilityRole="button"
          hitSlop={spacing.md}
          onPress={onPress}
        >
          <Text variant="enlace-cuerpo">{action}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  clock: { marginTop: 1 },
  footerTall: { minHeight: 44 },
  quiet: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: spacing.sm,
  },
  footer: {
    alignItems: "center",
  },
  footerLine: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.smd,
    justifyContent: "center",
    minHeight: 24,
  },
  // Redesign audit (row 10): white, ruled and said in destructivo like the form summary.
  alert: {
    alignItems: "flex-start",
    backgroundColor: colors.card,
    borderColor: colors.destructivo,
    borderRadius: radii.cell,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.smLg,
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.md,
  },
  alertOnSheet: { backgroundColor: colors.errorSurface },
  alertText: { flex: 1 },
  // C20l, C01b2g: the wait on a white aviso over the 50 ground, its time in weight.
  notice: {
    alignItems: "flex-start",
    backgroundColor: colors.card,
    borderColor: colors.borderSoft,
    borderRadius: radii.cell,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.smLg,
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.md,
  },
  noticeOnSheet: { backgroundColor: colors.surface },
  noticeOnCard: {
    backgroundColor: colors.card,
    borderColor: colors.borderStrong,
    gap: 10,
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.md,
  },
  noticeOnGround: {
    backgroundColor: colors.card,
    borderColor: rosa[200],
    borderRadius: radii.cell,
    borderWidth: 1,
    gap: spacing.smLg,
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.md,
  },
  noticeBody: {
    flex: 1,
    gap: 2,
  },
});
