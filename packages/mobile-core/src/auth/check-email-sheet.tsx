import { Pressable, StyleSheet, View } from "react-native";

import { Chevron } from "../ui/chevron";
import { FormSheet } from "../ui/form-sheet";
import { Glyph, type GlyphName } from "../ui/glyph";
import { SheetHeading } from "../ui/sheet-header";
import { Text } from "../ui/text";
import { colors, spacing } from "../ui/tokens";
import { SecondaryButton } from "./auth-parts";
import { RowLines } from "../ui/row-lines";
import { formatCountdown } from "./countdown";

export type CheckEmailSheetKind = "cancel" | "options" | null;

function OptionRow({
  disabled = false,
  icon,
  label,
  onPress,
}: {
  disabled?: boolean;
  icon: GlyphName;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.option,
        disabled && styles.waiting,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.optionDisc} testID="check-email-option-disc">
        <Glyph color={colors.text} name={icon} size={18} strokeWidth={1.7} />
      </View>
      <Text style={styles.optionText} variant="titulo-fila">
        {label}
      </Text>
      {disabled ? null : <Chevron flush size={16} />}
    </Pressable>
  );
}

/**
 * «¿No te llegó?» and «¿Cancelar tu registro?» over «Revisa tu correo» (C01o,
 * C01x; follow-up 361): the shared sheet with its X, where to look, and the
 * choices. A resend that must wait counts down on its own row.
 */
export function CheckEmailSheet({
  kind,
  onAskCancel,
  onCancel,
  onClose,
  onCorrect,
  onResend,
  submitting,
  waitMessage,
  waitSeconds,
}: {
  kind: CheckEmailSheetKind;
  onAskCancel: () => void;
  onCancel: () => void;
  onClose: () => void;
  onCorrect: () => void;
  onResend: () => void;
  submitting: boolean;
  /** Why she waits: the server's limit or the phone's own count. */
  waitMessage: string;
  /** What is left before she may ask for another email. */
  waitSeconds: number;
}) {
  const waiting = waitSeconds > 0;
  return (
    <FormSheet locked={submitting} onClose={onClose} visible={kind !== null}>
      {kind === "cancel" ? (
        <>
          <SheetHeading>¿Cancelar tu registro?</SheetHeading>
          <Text variant="cuerpo">
            El enlace deja de funcionar y el correo queda libre para registrarte de nuevo.
          </Text>
          <View style={styles.actions}>
            <SecondaryButton
              busy={submitting}
              label="Sí, cancelar registro"
              onPress={onCancel}
              tone="error"
            />
          </View>
        </>
      ) : (
        <>
          <View style={styles.heading}>
            <SheetHeading>¿No te llegó?</SheetHeading>
            <Text variant="cuerpo">Mira en correo no deseado. El enlace vence en 24 horas.</Text>
          </View>
          {waiting ? (
            <View style={styles.wait} testID="wait-notice">
              <Glyph color={colors.text} name="clock" size={18} strokeWidth={1.7} />
              <Text style={styles.optionText} variant="cuerpo">
                {waitMessage}
              </Text>
            </View>
          ) : null}
          <View style={styles.options} testID="check-email-options">
            <RowLines inset={36 + spacing.md} testID="check-email-options-divider">
              <OptionRow
                disabled={waiting}
                icon="mail"
                label={waiting ? `Reenviar en ${formatCountdown(waitSeconds)}` : "Reenviar correo"}
                onPress={onResend}
              />
              <OptionRow icon="pencil" label="Cambiar correo" onPress={onCorrect} />
              <OptionRow icon="cross" label="Cancelar registro" onPress={onAskCancel} />
            </RowLines>
          </View>
        </>
      )}
    </FormSheet>
  );
}

const styles = StyleSheet.create({
  actions: { marginTop: spacing.md },
  heading: { gap: 6 },
  option: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 64,
    paddingVertical: spacing.md,
  },
  optionDisc: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    borderRadius: 18,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  optionText: { flex: 1 },
  options: { overflow: "hidden" },
  pressed: { backgroundColor: colors.rowHover },
  wait: { flexDirection: "row", gap: 8 },
  waiting: { opacity: 0.45 },
});
