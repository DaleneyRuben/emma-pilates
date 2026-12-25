import { useGetReferralCodeAvailability } from "@pilates/api-contracts";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import { FormField } from "../ui/form-field";
import { FormSheet } from "../ui/form-sheet";
import { Glyph } from "../ui/glyph";
import { PrimaryButton } from "../ui/primary-button";
import { SheetHeading } from "../ui/sheet-header";
import { Text } from "../ui/text";
import { TextButton } from "../ui/text-button";
import { colors, spacing } from "../ui/tokens";

// The API's rule (BKM-017): 3 to 20 letters, digits or hyphens.
const codePattern = /^[A-Z0-9][A-Z0-9-]{2,19}$/;
const debounceMilliseconds = 300;

export type CodeStatus =
  "available" | "blocked" | "current" | "failed" | "in_use" | "malformed" | "too_soon";

export const codeStatusText: Record<CodeStatus, string> = {
  available: "Disponible",
  blocked: "Ese código no está permitido",
  current: "Es tu código actual",
  failed: "No pudimos guardar tu código. Intenta de nuevo.",
  in_use: "Ya está en uso",
  malformed: "Usa de 3 a 20 letras, números o guiones",
  too_soon: "Solo puedes cambiarlo una vez cada 30 días",
};

const formatRule = "Usa de 3 a 20 letras, números o guiones.";
const timingRule = "Puedes cambiarlo una vez cada 30 días.";

/**
 * The rule under the field. When the error already says one half, staff
 * drops the line (E-F14e, E-F14f) and the client keeps the other half
 * (C16c4, C16c5).
 */
function codeRule(status: CodeStatus | null, invitees: "amigas" | "clientas"): string | null {
  if (status !== "malformed" && status !== "too_soon") return `${formatRule} ${timingRule}`;
  if (invitees === "clientas") return null;
  return status === "malformed" ? timingRule : formatRule;
}

/** What stops working and what stays, per app (C16e, E-F14b). */
const keptLine = {
  amigas: "Tus invitadas siguen contando.",
  clientas: "Tus clientas registradas siguen contigo.",
} as const;

/** Upper case, no accents, no spaces or symbols: what the code would be stored as. */
export const normalizeCode = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "");

type ReferralCodeSheetProps = {
  code: string;
  /** Who registers with the code (E45): «amigas» by default, «clientas» on the staff app;
   * it picks the confirmation's second sentence. */
  invitees?: "amigas" | "clientas";
  fetcher: typeof fetch;
  onChangeCode: (code: string) => void;
  onDismiss: () => void;
  onSave: () => void;
  /** The server refused the last save («Ya está en uso» meanwhile). */
  refusal: CodeStatus | null;
  /** C16e / S23c inside the same sheet: iOS drops a second Modal presented
   * while the first is still closing, so the confirmation never opens its own. */
  confirmation: Confirmation | null;
  visible: boolean;
};

type Confirmation = {
  busy: boolean;
  current: string;
  onBack: () => void;
  onConfirm: () => void;
};

/** C16c / S23b: the bottom sheet that checks the new code while she types. */
export function ReferralCodeSheet({
  code,
  invitees = "amigas",
  confirmation,
  fetcher,
  onChangeCode,
  onDismiss,
  onSave,
  refusal,
  visible,
}: ReferralCodeSheetProps) {
  const [checked, setChecked] = useState(code);
  useEffect(() => {
    const timer = setTimeout(() => setChecked(code), debounceMilliseconds);
    return () => clearTimeout(timer);
  }, [code]);

  const wellFormed = codePattern.test(checked);
  const availability = useGetReferralCodeAvailability(
    { code: checked },
    // No cached «Disponible»: only a fresh answer enables «Guardar código».
    { fetcher, query: { enabled: visible && wellFormed, gcTime: 0, staleTime: 0 } },
  );
  const answer =
    availability.data?.status === 200 && availability.data.data.code === checked
      ? availability.data.data.status
      : null;

  let status: CodeStatus | null = null;
  if (checked === code) {
    if (refusal !== null) status = refusal;
    else if (checked.length > 0 && !wellFormed) status = "malformed";
    else status = answer;
  }
  // Audit 2-179: a check that never came back says so, instead of a silent grey button.
  const checkFailed =
    status === null &&
    checked === code &&
    wellFormed &&
    !availability.isFetching &&
    // With the phone offline the check waits, paused, without failing.
    (availability.fetchStatus === "paused" ||
      availability.isError ||
      (availability.data !== undefined && availability.data.status !== 200));
  const rule = codeRule(status, invitees);

  // C16e / S23c inside the same sheet: iOS drops a second Modal presented
  // while the first is still closing. The X, the scrim and back leave the
  // confirmation for the form, and the form for the profile.
  return (
    <FormSheet
      locked={confirmation?.busy === true}
      onClose={confirmation === null ? onDismiss : confirmation.onBack}
      testID={confirmation === null ? "referral-code-sheet" : "referral-code-confirm-sheet"}
      visible={visible}
    >
      {confirmation === null ? (
        <>
          <SheetHeading>Editar tu código</SheetHeading>
          <View style={styles.field}>
            <FormField
              autoCapitalize="characters"
              autoComplete="off"
              autoCorrect={false}
              // 1-91 (C16c2–C16c6, C16d, follow-up 335): the field and its error in red.
              error={
                checkFailed
                  ? "Revisa tu conexión e inténtalo de nuevo."
                  : status === null || status === "available"
                    ? undefined
                    : codeStatusText[status]
              }
              label="Tu nuevo código"
              maxLength={20}
              returnKeyType="done"
              onChangeText={(text) => onChangeCode(normalizeCode(text))}
              testID="referral-code-input"
              value={code}
            />
            {status === "available" ? <AvailableLine /> : null}
            {checkFailed ? (
              <TextButton label="Reintentar" onPress={() => void availability.refetch()} />
            ) : null}
          </View>
          {rule === null ? null : (
            <Text style={styles.note} variant="secundario">
              {rule}
            </Text>
          )}
          <View style={styles.actions}>
            <PrimaryButton
              disabled={status !== "available" && status !== "failed"}
              label="Guardar código"
              onPress={onSave}
            />
          </View>
        </>
      ) : (
        <>
          <SheetHeading>{`¿Cambiar tu código a ${code}?`}</SheetHeading>
          <Text variant="cuerpo">
            {`${confirmation.current} dejará de funcionar. ${keptLine[invitees]}`}
          </Text>
          <View style={styles.actions}>
            <PrimaryButton
              busy={confirmation.busy}
              label="Cambiar código"
              onPress={confirmation.onConfirm}
            />
          </View>
        </>
      )}
    </FormSheet>
  );
}

function AvailableLine() {
  return (
    <View accessibilityLiveRegion="polite" style={styles.status}>
      <Glyph color={colors.successText} name="check" size={16} strokeWidth={1.8} />
      <Text variant="secundario">{codeStatusText.available}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { marginTop: spacing.md },
  field: { gap: spacing.sm },
  note: { textAlign: "center" },
  status: { alignItems: "center", flexDirection: "row", gap: spacing.xs },
});
