import { type PaymentReviewDto, formatMoney } from "@pilates/api-contracts";
import {
  ClientFace,
  FormField,
  FormScrollView,
  NoticeRow,
  PrimaryButton,
  spacing,
  surfaces,
  Text,
  TextButton,
} from "@pilates/mobile-core";
import { type ReactNode, useState } from "react";
import { StyleSheet, View } from "react-native";

import { bodyScroll, RowCard } from "../ui/card-pieces";
import { PersonRow } from "../ui/person-row";
import { describeSale } from "./administrator-format";

/**
 * S12 «Rechazar» (E-D05): who, the reason she will read, and what happens.
 * A Regularization's receipt (follow-up 331) is refused the same way; her
 * Plan stays on hold.
 */
export function ReviewRejectStep({
  failureRow,
  fetcher,
  onBack,
  onReject,
  payment,
  submitting,
}: {
  failureRow: ReactNode;
  fetcher: typeof globalThis.fetch;
  onBack: () => void;
  onReject: (reason: string) => void;
  payment: PaymentReviewDto;
  submitting: boolean;
}) {
  const [reason, setReason] = useState("");
  const trimmed = reason.trim();
  return (
    <View style={bodyScroll.clip}>
      <FormScrollView contentContainerStyle={bodyScroll.content}>
        <RowCard>
          <PersonRow
            amount={formatMoney(payment.amountDueCentavos)}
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
        <View style={styles.formCard}>
          <FormField
            label="Motivo del rechazo"
            multiline
            onChangeText={setReason}
            hint="Ej.: El monto no coincide con la transferencia recibida."
            style={styles.reasonInput}
            testID="review-reject-reason"
            value={reason}
          />
          <Text variant="secundario">
            La clienta verá este mensaje para corregir y volver a enviar.
          </Text>
        </View>
        {/* Board E-D05 (audit E21): the notice keeps its rosa 200 rule. */}
        <NoticeRow
          bordered
          message={
            payment.regularizationPending === true
              ? "El plan sigue en pausa hasta que envíe un comprobante válido."
              : "El plan no se activa hasta que envíe un comprobante válido."
          }
          testID="review-reject-notice"
        />
        {/* Redesign (rule 27): the actions end the content. */}
        <View style={bodyScroll.end}>
          {failureRow}
          <PrimaryButton
            busy={submitting}
            disabled={trimmed === ""}
            label="Confirmar rechazo"
            onPress={() => onReject(trimmed)}
            testID="review-reject-confirm"
            tone="error"
          />
          <TextButton label="Volver" onPress={onBack} />
        </View>
      </FormScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  formCard: { ...surfaces.card, gap: spacing.smLg, padding: spacing.lg },
  reasonInput: { minHeight: 96, textAlignVertical: "top" },
});
