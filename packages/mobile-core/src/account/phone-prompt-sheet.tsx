import { Modal, StyleSheet, View } from "react-native";

import { KeyboardSheetFrame, KeyboardSheetScroll } from "../ui/keyboard-sheet";
import { PhoneField, type PhoneValue } from "../ui/phone-field";
import { PrimaryButton } from "../ui/primary-button";
import { InlineError } from "../ui/inline-error";
import { SheetGrabber, SheetLeadDisc } from "../ui/sheet-pieces";
import { SheetTitle } from "../ui/sheet-title";
import { Text } from "../ui/text";
import { TextButton } from "../ui/text-button";
import { colors, radii, spacing } from "../ui/tokens";

const reason = "El estudio te escribe por WhatsApp si cambia una clase o hay un aviso de tu plan.";

/**
 * Design follow-up 254 § 1 (walkthrough 2 n.º 34): the sheet that asks a
 * Client without a valid mobile for one, over Inicio. «Agrega tu celular»
 * when none is stored, «Revisa tu celular» when the stored one is not valid.
 */
export function PhonePromptSheet({
  busy,
  error,
  failed,
  missing,
  onChange,
  onLater,
  onSave,
  value,
  visible,
}: {
  busy: boolean;
  error: string | null;
  failed: boolean;
  missing: boolean;
  onChange: (next: PhoneValue) => void;
  onLater: () => void;
  onSave: () => void;
  value: PhoneValue;
  visible: boolean;
}) {
  return (
    <Modal animationType="slide" onRequestClose={onLater} transparent visible={visible}>
      <KeyboardSheetFrame>
        <View style={styles.sheet} testID="phone-prompt-sheet">
          <SheetGrabber />
          <KeyboardSheetScroll contentContainerStyle={styles.content}>
            <SheetLeadDisc icon="phone" testID="phone-prompt-disc" />
            <SheetTitle>{missing ? "Agrega tu celular" : "Revisa tu celular"}</SheetTitle>
            <Text variant="cuerpo">
              {missing ? reason : `El número que tenemos no es un celular válido. ${reason}`}
            </Text>
            <PhoneField
              error={error ?? undefined}
              onChange={onChange}
              testID="phone-prompt-field"
              value={value}
            />
            {failed ? (
              <InlineError field>No pudimos guardar tu celular. Inténtalo de nuevo.</InlineError>
            ) : null}
            <PrimaryButton
              busy={busy}
              label="Guardar"
              onPress={onSave}
              testID="phone-prompt-save"
            />
            <TextButton label="Ahora no" onPress={onLater} testID="phone-prompt-later" />
          </KeyboardSheetScroll>
        </View>
      </KeyboardSheetFrame>
    </Modal>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.md },
  sheet: {
    alignSelf: "center",
    // White, never 100: small text sits on it (follow-up 285, audit d1).
    backgroundColor: colors.card,
    borderTopLeftRadius: radii.band,
    borderTopRightRadius: radii.band,
    flexShrink: 1,
    gap: spacing.md,
    maxWidth: 560,
    paddingBottom: spacing.xxl + spacing.xxs,
    paddingHorizontal: spacing.xlSm,
    paddingTop: spacing.smLg,
    width: "100%",
  },
});
