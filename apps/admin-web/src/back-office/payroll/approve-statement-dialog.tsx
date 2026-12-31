import type { PayStatementDto } from "@pilates/api-contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useId, useState } from "react";
import { isApiError } from "../../api/problem";
import { SummaryRow, SummaryRows } from "../../components/panel/summary-rows";
import { ConfirmDialog } from "../../components/ui/confirm-dialog";
import { InlineError } from "../../components/ui/inline-error";
import { NeutralNotice } from "../../components/ui/neutral-notice";
import { formatBolivianos } from "../../lib/money";
import { refreshAfterSalaryPayment } from "../back-office-cache";
import {
  attendanceInReviewMessage,
  attendancePendingMessage,
} from "./attendance-pending-message";
import { salaryGone, salaryGoneMessage, totalChanged } from "./total-changed";
import { PayoutQrSlot } from "./payout-qr/payout-qr-slot";
import { formatPayPeriod, type PayPeriodQuery } from "./pay-period-search";
import { SalaryReceiptField, type SalaryReceipt } from "./salary-receipt-field";
import {
  approvePayStatementRequest,
  payStatementsQueryOptions,
} from "./pay-statement-queries";
import { staffPayKeyPrefix } from "./staff-pay/staff-pay-queries";

const lower = (text: string) =>
  text.charAt(0).toLocaleLowerCase("es") + text.slice(1);

// «por septiembre de 2026», «del 01/11/2026 al 17/11/2026», «por el mar 3 nov».
const forPeriod = (periodText: string) => {
  if (periodText.startsWith("Del ")) return lower(periodText);
  // One day starts with its weekday, «lun 23 nov» (3-A6-06).
  if (/^(lun|mar|mié|jue|vie|sáb|dom) \d/.test(periodText)) {
    return `por el ${periodText}`;
  }
  return `por ${lower(periodText)}`;
};

const failures: Record<string, string> = {
  pay_statement_month_open:
    "Todavía no se puede aprobar: el período no terminó. Para pagarle antes a una instructora, elige Otro período hasta ayer y vuelve a calcular.",
  pay_statement_attendance_in_review: attendanceInReviewMessage,
  pay_statement_not_found: salaryGoneMessage,
  salary_receipt_not_ready: "No pudimos usar ese comprobante. Súbelo de nuevo.",
  salary_receipt_required: "Sube el comprobante para aprobar el pago.",
};

const failureOf = (error: unknown, statement: PayStatementDto): string => {
  if (isApiError(error) && error.code === "pay_statement_attendance_pending") {
    return attendancePendingMessage(
      statement.staffMemberName,
      statement.unmarkedEvaluations !== undefined,
    );
  }
  return (
    (isApiError(error) ? failures[error.code] : undefined) ??
    "No pudimos aprobar el pago."
  );
};

const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;

// Finding 105: approving creates the Salary Payment, so it always names the
// amount, the person and the period first. Finding 112: it also carries the
// photo of the transfer, so it waits for one.
export function ApproveStatementDialog({
  statement,
  period,
  open,
  onOpenChange,
  onApproved,
}: {
  statement: PayStatementDto;
  period: PayPeriodQuery;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onApproved: (notice: string) => void;
}) {
  const queryClient = useQueryClient();
  const [receipt, setReceipt] = useState<SalaryReceipt | null>(null);
  const [uploading, setUploading] = useState(false);
  const receiptHintId = useId();
  const total = formatBolivianos(statement.totalCentavos);
  const periodText = formatPayPeriod(
    statement.periodStart,
    statement.periodEnd,
  );
  const approve = useMutation({
    mutationFn: (input: {
      receiptImageAssetId: string;
      expectedTotalCentavos: number;
    }) => approvePayStatementRequest(statement.id, input),
    onSuccess: async () => {
      onOpenChange(false);
      setReceipt(null);
      onApproved(
        `Aprobamos ${total} a ${statement.staffMemberName} con su comprobante. Quedó en Pagados y ${firstName(statement.staffMemberName)} lo verá en su app.`,
      );
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: payStatementsQueryOptions(period).queryKey,
        }),
        // It is in Pagados now, and paid in Personal.
        queryClient.invalidateQueries({ queryKey: staffPayKeyPrefix }),
        refreshAfterSalaryPayment(queryClient),
      ]);
    },
    onError: (error) => {
      if (isApiError(error) && error.code === "salary_receipt_not_ready") {
        setReceipt(null);
      }
      // V03-04: the dialog then shows the new total, and which it was.
      if (totalChanged(error)) {
        void queryClient.invalidateQueries({
          queryKey: payStatementsQueryOptions(period).queryKey,
        });
      }
    },
  });
  const lines = statement.lines.length;
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          // Read again only now: its card, and this dialog, leave the list.
          if (salaryGone(approve.error)) {
            void queryClient.invalidateQueries({
              queryKey: payStatementsQueryOptions(period).queryKey,
            });
            void queryClient.invalidateQueries({ queryKey: staffPayKeyPrefix });
          }
          approve.reset();
          setReceipt(null);
        }
        onOpenChange(next);
      }}
      title={`¿Aprobar ${total} a ${statement.staffMemberName} ${forPeriod(periodText)}?`}
      confirmLabel={`Aprobar ${total}`}
      tone="primary"
      wide
      busy={approve.isPending}
      pending={receipt?.kind !== "uploaded" || uploading}
      confirmDescribedBy={receipt === null ? receiptHintId : undefined}
      onConfirm={() => {
        if (receipt?.kind === "uploaded") {
          approve.mutate({
            receiptImageAssetId: receipt.imageAssetId,
            expectedTotalCentavos: statement.totalCentavos,
          });
        }
      }}
    >
      {/* FIX-072 (follow-up 276): the QR she is paid by, or why there is none. */}
      <PayoutQrSlot
        staffMemberId={statement.staffMemberId}
        staffName={statement.staffMemberName}
      />
      <SummaryRows boxed>
        <SummaryRow label="Período">{periodText}</SummaryRow>
        <SummaryRow label="Líneas">{`${lines} ${lines === 1 ? "línea" : "líneas"}`}</SummaryRow>
        <SummaryRow label="Se registra">
          Pago de sueldo con fecha de hoy
        </SummaryRow>
      </SummaryRows>
      <p className="tipo-secundario">
        Después de aprobarlo ya no cambia aunque vuelvas a calcular.
      </p>
      <SalaryReceiptField
        value={receipt}
        onChange={setReceipt}
        action="aprobar"
        hintId={receiptHintId}
        onUploadingChange={setUploading}
      />
      {approve.isError && totalChanged(approve.error) ? (
        <NeutralNotice icon="info">
          {`El monto cambió: antes era ${formatBolivianos(approve.variables.expectedTotalCentavos)}. Revísalo antes de aprobar.`}
        </NeutralNotice>
      ) : approve.isError ? (
        <InlineError>{failureOf(approve.error, statement)}</InlineError>
      ) : null}
    </ConfirmDialog>
  );
}
