import { Chip, FormField, PrimaryButton, spacing, surfaces, Text } from "@pilates/mobile-core";
import { useRef, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { bodyScroll, CardLabel } from "../ui/card-pieces";
import {
  refusalDisabledReason,
  refusalMessageLimit,
  refusalNeedsMessage,
  refusalReasons,
  refusalReasonText,
  spentReason,
  type RefusalReason,
} from "./freeze-refusal";
import { ClippedFormScrollView } from "../ui/foot-column";

/**
 * E9 B (owner 2026-11-19, E-D11): the refusal's reason as chips under
 * «Motivo», an optional message, the block between lines saying she may ask
 * again, then «Rechazar y avisar a <clienta>». This step is the destructive
 * decision's confirmation (FIX-089), so it carries no «No se puede deshacer.»
 * (OQ-24 a). The way back is the header's.
 */
export function RefuseFreezeStep({
  busy,
  error,
  firstName,
  header,
  onRefuse,
}: {
  busy: boolean;
  error: ReactNode;
  firstName: string;
  header: ReactNode;
  onRefuse: (refusalReason: string) => void;
}) {
  const [reason, setReason] = useState<RefusalReason | null>(null);
  const [message, setMessage] = useState("");
  const actions = useRef<View>(null);
  const text = refusalReasonText(reason, message);
  return (
    <>
      {header}
      <ClippedFormScrollView foot="column" revealAboveKeyboard={actions} testID="refuse-freeze">
        <View style={styles.card} testID="refuse-freeze-reasons">
          <CardLabel>Motivo</CardLabel>
          <View accessibilityRole="radiogroup" style={styles.chips}>
            {refusalReasons.map((option) => (
              <Chip
                key={option}
                label={option}
                onPress={() => setReason(option)}
                role="radio"
                selected={reason === option}
              />
            ))}
          </View>
        </View>
        <View style={styles.card}>
          <FormField
            label={`Mensaje para ${firstName}`}
            maxLength={refusalMessageLimit(reason)}
            multiline
            onChangeText={setMessage}
            optional={!refusalNeedsMessage(reason)}
            style={styles.message}
            value={message}
          />
        </View>
        {/* The plan's only one is spent with that reason: nothing to promise. */}
        {reason === spentReason ? null : (
          <View style={styles.notice} testID="refuse-freeze-notice">
            <Text variant="cuerpo">{`${firstName} podrá pedir otra pausa.`}</Text>
          </View>
        )}
        {error}
        {/* Redesign (rule 27): the actions end the content, no footer panel. */}
        <View ref={actions} style={bodyScroll.end} testID="refuse-freeze-actions">
          <PrimaryButton
            busy={busy}
            disabled={text === undefined}
            disabledReason={refusalDisabledReason(reason, message)}
            label={`Rechazar y avisar a ${firstName}`}
            onPress={() => {
              if (text !== undefined) onRefuse(text);
            }}
            tone="error"
          />
        </View>
      </ClippedFormScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  // E-D11, E-D44a.
  message: { minHeight: 112, textAlignVertical: "top" },
  card: { ...surfaces.controls, gap: spacing.smLg },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  notice: {
    ...surfaces.card,
    gap: spacing.xs,
    paddingVertical: spacing.mdLg,
  },
});
