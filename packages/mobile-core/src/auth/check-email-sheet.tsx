import { Pressable, StyleSheet, View } from "react-native";

import { Chevron } from "../ui/chevron";
import { FormSheet } from "../ui/form-sheet";
import { Glyph, type GlyphName } from "../ui/glyph";
import { SheetHeading } from "../ui/sheet-header";
import { Text } from "../ui/text";
import { colors, radii, shadows, spacing } from "../ui/tokens";
import { SecondaryButton } from "./auth-parts";

export type CheckEmailSheetKind = "cancel" | "options" | null;

function OptionRow({
  icon,
  label,
  onPress,
}: {
  icon: GlyphName;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.option, pressed && styles.pressed]}
    >
      <View style={styles.optionDisc} testID="check-email-option-disc">
        <Glyph color={colors.text} name={icon} size={20} strokeWidth={1.7} />
      </View>
      <Text style={styles.optionText} variant="titulo-fila">
        {label}
      </Text>
      <Chevron size={16} strokeWidth={1.5} />
    </Pressable>
  );
}

/**
 * «Opciones» and «¿Cancelar tu registro?» over «Revisa tu correo» (C01o,
 * C01x): the shared sheet with its X, a Lora title, and the choices; the
 * options carry no hints and the deadline is one short line (C01o).
 */
export function CheckEmailSheet({
  kind,
  onAskCancel,
  onCancel,
  onClose,
  onCorrect,
  submitting,
}: {
  kind: CheckEmailSheetKind;
  onAskCancel: () => void;
  onCancel: () => void;
  onClose: () => void;
  onCorrect: () => void;
  submitting: boolean;
}) {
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
          <SheetHeading>Opciones</SheetHeading>
          <View style={styles.options} testID="check-email-options">
            <OptionRow icon="mail" label="Cambiar correo" onPress={onCorrect} />
            <View style={styles.hairline} testID="check-email-options-divider" />
            <OptionRow icon="cross" label="Cancelar registro" onPress={onAskCancel} />
          </View>
          <Text variant="secundario">Vence en 24 horas.</Text>
        </>
      )}
    </FormSheet>
  );
}

const styles = StyleSheet.create({
  actions: { marginTop: spacing.md },
  // C01o: the divider inset 12 pt from each side.
  hairline: { backgroundColor: colors.hairline, height: 1, marginHorizontal: spacing.md },
  option: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.smLg,
    minHeight: 48,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.smLg,
  },
  optionDisc: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  optionText: { flex: 1 },
  // The choices sit on white with a 1 pt 100 rule (C01o).
  options: {
    ...shadows.card,
    backgroundColor: colors.card,
    borderColor: colors.hairline,
    borderRadius: radii.card,
    borderWidth: 1,
    overflow: "hidden",
  },
  pressed: { backgroundColor: colors.rowHover },
});
