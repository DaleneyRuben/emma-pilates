import { type PaymentReviewDto, formatMoney } from "@pilates/api-contracts";
import {
  Chip,
  ClientFace,
  colors,
  fieldTextProps,
  radii,
  spacing,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { type ReactNode, useRef, useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";
import { RejectButton } from "./reject-button";

import { ActionBlock, RowCard } from "../ui/card-pieces";
import { ClippedFormScrollView } from "../ui/foot-column";
import { PersonRow } from "../ui/person-row";
import { describeSale } from "./administrator-format";
import { rejectMessage, rejectReasons, type RejectReason } from "./reject-reasons";
import { reasonMaxLength } from "./review-pieces";

/**
 * «Rechazar pago de Fabiola» (E-D05, E-D05a, decision 5.6): who, then the
 * reason as chips, each filling in the message she reads, which stays
 * editable. A Regularization's receipt (follow-up 331) is refused the same
 * way. The way back is the header's; the one action is the outline
 * Destructivo «Confirmar rechazo».
 */
export function ReviewRejectStep({
  failureRow,
  fetcher,
  onReject,
  payment,
  submitting,
}: {
  failureRow: ReactNode;
  fetcher: typeof globalThis.fetch;
  onReject: (reason: string) => void;
  payment: PaymentReviewDto;
  submitting: boolean;
}) {
  const [reason, setReason] = useState<RejectReason | null>(null);
  const [message, setMessage] = useState("");
  const actions = useRef<View>(null);
  const trimmed = message.trim();
  const amount = formatMoney(payment.amountDueCentavos);
  const choose = (option: RejectReason) => {
    setReason(option);
    setMessage(
      rejectMessage(option, amount, payment.kind === "evaluation" ? "evaluation" : "plan"),
    );
  };
  const field = fieldTextProps(message);
  return (
    <ClippedFormScrollView revealAboveKeyboard={actions} testID="review-reject">
      <RowCard>
        <PersonRow
          amount={amount}
          detail={describeSale(payment)}
          face={
            <ClientFace
              fetcher={fetcher}
              name={payment.clientName}
              photo={payment.clientPhoto}
              size={40}
            />
          }
          name={payment.clientName}
        />
      </RowCard>
      <View style={styles.card} testID="review-reject-options">
        <Text variant="compacto-600">Motivo del rechazo</Text>
        <View
          accessibilityLabel="Motivo del rechazo"
          accessibilityRole="radiogroup"
          style={styles.chips}
        >
          {rejectReasons.map((option) => (
            <Chip
              key={option}
              label={option}
              onPress={() => choose(option)}
              role="radio"
              selected={reason === option}
            />
          ))}
        </View>
        <TextInput
          accessibilityLabel="Mensaje para la clienta"
          maxFontSizeMultiplier={field.maxFontSizeMultiplier}
          maxLength={reasonMaxLength}
          multiline
          onChangeText={setMessage}
          placeholderTextColor={field.placeholderTextColor}
          style={[styles.message, trimmed !== "" && styles.messageFilled, field.style]}
          testID="review-reject-reason"
          value={message}
        />
        <Text variant="secundario">La clienta verá este mensaje.</Text>
      </View>
      <ActionBlock ref={actions} testID="review-reject-actions">
        {failureRow}
        <RejectButton
          busy={submitting}
          label="Confirmar rechazo"
          onPress={() => onReject(trimmed)}
          ready={trimmed !== ""}
          testID="review-reject-confirm"
        />
      </ActionBlock>
    </ClippedFormScrollView>
  );
}

const styles = StyleSheet.create({
  card: { ...surfaces.controls, gap: spacing.smLg },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  // E-D05: the message box, 112 high; an ink border, 2 pt once it holds a message.
  message: {
    backgroundColor: colors.card,
    borderColor: colors.text,
    borderRadius: radii.inset,
    borderWidth: 1,
    minHeight: 112,
    padding: spacing.mdLg,
    textAlignVertical: "top",
  },
  messageFilled: { borderWidth: 2 },
});
