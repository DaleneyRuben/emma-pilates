import { StyleSheet, View } from "react-native";

import { FormSheet } from "../ui/form-sheet";
import { InlineError } from "../ui/inline-error";
import { PhoneField, type PhoneValue } from "../ui/phone-field";
import { PrimaryButton } from "../ui/primary-button";
import { SheetHeading } from "../ui/sheet-header";
import { SheetLeadDisc } from "../ui/sheet-pieces";
import { Text } from "../ui/text";
import { spacing } from "../ui/tokens";

const reason = "El estudio te escribe por WhatsApp si cambia una clase o hay un aviso de tu plan.";

/**
 * Design follow-up 254 § 1 (walkthrough 2 n.º 34): the sheet that asks a
 * Client without a valid mobile for one, over Inicio. «Agrega tu celular»
 * when none is stored, «Revisa tu celular» when the stored one is not valid.
 * Closing it (the X, the scrim, a swipe or back) is `onLater`, the snooze
 * «Ahora no» used to carry (design principles §2; C02h, C02h2, C02h3).
 */
export function PhonePromptSheet({
  busy,
  error,
  failed,
  missing,
  onChange,
  onDismissed,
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
  /** It has left the screen (FormSheet's onDismissed). */
  onDismissed?: () => void;
  onSave: () => void;
  value: PhoneValue;
  visible: boolean;
}) {
  return (
    <FormSheet
      closeTestID="phone-prompt-later"
      locked={busy}
      onClose={onLater}
      onDismissed={onDismissed}
      testID="phone-prompt-sheet"
      visible={visible}
    >
      <SheetLeadDisc icon="phone" testID="phone-prompt-disc" />
      <SheetHeading centred>{missing ? "Agrega tu celular" : "Revisa tu celular"}</SheetHeading>
      {/* C02h2: «Revisa tu celular» says it in the field's error, no paragraph. */}
      {missing ? (
        <Text style={styles.reason} variant="cuerpo">
          {reason}
        </Text>
      ) : null}
      <PhoneField
        error={error ?? undefined}
        onChange={onChange}
        testID="phone-prompt-field"
        value={value}
      />
      {failed ? (
        <InlineError field>No pudimos guardar tu celular. Inténtalo de nuevo.</InlineError>
      ) : null}
      <View style={styles.actions}>
        <PrimaryButton busy={busy} label="Guardar" onPress={onSave} testID="phone-prompt-save" />
      </View>
    </FormSheet>
  );
}

const styles = StyleSheet.create({
  actions: { marginTop: spacing.smd },
  reason: { textAlign: "center" },
});
