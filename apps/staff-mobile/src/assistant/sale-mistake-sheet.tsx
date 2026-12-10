import { getReadSaleMistakeReportQueryKey, type SaleMistakeDto } from "@pilates/api-contracts";
import {
  FormField,
  FormSheet,
  NoticeRow,
  PrimaryButton,
  SheetHeading,
  spacing,
  Text,
} from "@pilates/mobile-core";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";
import { createAssistantApi } from "./assistant-api";

/** The reason's limit (backend `ReportSaleMistakeDto`, 1–500). */
export const saleMistakeMaxLength = 500;

/**
 * E-P08 «¿Te equivocaste en esta venta?»: what happened, required, and
 * «Avisar a administración»; a centred 540 sheet on a tablet (E-P08T). A
 * failed send keeps the sheet open with a red notice. Once sent the read of
 * the report holds it, so the sale result swaps its row for «Avisaste a
 * administración…» (E-P08a). Shared by the sale result and her ficha's
 * «Ventas» (E-C15).
 */
export function SaleMistakeSheet({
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
  const queryClient = useQueryClient();
  const [reason, setReason] = useState("");
  const trimmed = reason.trim();
  const report = useMutation({
    mutationFn: () => createAssistantApi(fetcher).reportSaleMistake(paymentId, trimmed),
    onSuccess: (sent) => {
      queryClient.setQueryData(getReadSaleMistakeReportQueryKey(paymentId), {
        data: { report: sent },
        headers: new Headers(),
        status: 200,
      });
      onReported(sent);
    },
  });

  return (
    <FormSheet locked={report.isPending} onClose={onClose} testID="sale-mistake-sheet" visible>
      <View style={styles.heading}>
        <SheetHeading>¿Te equivocaste en esta venta?</SheetHeading>
        <Text variant="cuerpo">Administración la revisa y la anula si hace falta.</Text>
      </View>
      <FormField
        label="¿Qué pasó?"
        maxLength={saleMistakeMaxLength}
        multiline
        onChangeText={setReason}
        style={styles.field}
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
          onPress={() => report.mutate()}
          testID="sale-mistake-send"
        />
      </View>
    </FormSheet>
  );
}

const styles = StyleSheet.create({
  actions: { gap: spacing.sm, marginTop: spacing.xs },
  field: { minHeight: 96, textAlignVertical: "top" },
  heading: { gap: spacing.xs },
});
