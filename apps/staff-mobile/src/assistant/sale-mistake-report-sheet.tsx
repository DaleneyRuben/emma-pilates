import type { SaleMistakeDto } from "@pilates/api-contracts";
import {
  FormField,
  FormSheet,
  NoticeRow,
  PrimaryButton,
  SheetHeading,
  spacing,
  Text,
} from "@pilates/mobile-core";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";
import { createAssistantApi } from "./assistant-api";

/** The reason's limit (backend `ReportSaleMistakeDto`, 1–500). */
export const saleMistakeReasonMaxLength = 500;

/**
 * E-P08 «¿Te equivocaste en esta venta?»: what happened, in her words, then
 * «Avisar a administración». On a tablet the centred 540 sheet (E-P08T). A
 * failed send keeps the sheet open with a red notice. Shared by her ficha's
 * «Ventas» (E-C15) and, later, the sale result (ST-SALE-DONE).
 */
export function SaleMistakeReportSheet({
  onClose,
  onReported,
  paymentId,
}: {
  onClose: () => void;
  onReported: (report: SaleMistakeDto) => void;
  /** The sale to report; null hides the sheet. */
  paymentId: string | null;
}) {
  if (paymentId === null) return null;
  return (
    <SaleMistakeForm
      key={paymentId}
      onClose={onClose}
      onReported={onReported}
      paymentId={paymentId}
    />
  );
}

function SaleMistakeForm({
  onClose,
  onReported,
  paymentId,
}: {
  onClose: () => void;
  onReported: (report: SaleMistakeDto) => void;
  paymentId: string;
}) {
  const fetcher = useStaffFetcher();
  const [reason, setReason] = useState("");
  const report = useMutation({
    mutationFn: (text: string) => createAssistantApi(fetcher).reportSaleMistake(paymentId, text),
    onSuccess: onReported,
  });
  const trimmed = reason.trim();

  return (
    <FormSheet locked={report.isPending} onClose={onClose} testID="sale-mistake-sheet" visible>
      <View style={styles.heading}>
        <SheetHeading>¿Te equivocaste en esta venta?</SheetHeading>
        <Text variant="cuerpo">Administración la revisa y la anula si hace falta.</Text>
      </View>
      <FormField
        label="¿Qué pasó?"
        maxLength={saleMistakeReasonMaxLength}
        multiline
        onChangeText={setReason}
        style={styles.reason}
        testID="sale-mistake-reason"
        value={reason}
      />
      <View style={styles.actions}>
        {report.isError ? (
          <View accessibilityRole="alert">
            <NoticeRow
              bordered
              danger
              message="No pudimos avisar a administración. Inténtalo de nuevo."
              testID="sale-mistake-failed"
            />
          </View>
        ) : null}
        <PrimaryButton
          busy={report.isPending}
          disabled={trimmed === ""}
          disabledReason="Escribe qué pasó"
          label="Avisar a administración"
          onPress={() => {
            if (trimmed !== "") report.mutate(trimmed);
          }}
          testID="sale-mistake-send"
        />
      </View>
    </FormSheet>
  );
}

const styles = StyleSheet.create({
  actions: { gap: spacing.sm, marginTop: spacing.xs },
  heading: { gap: spacing.xs },
  reason: { minHeight: 88, textAlignVertical: "top" },
});
