import { zodResolver } from "@hookform/resolvers/zod";
import type { StaffMemberDto, StaffPayRowDto } from "@pilates/api-contracts";
import { formatListDate } from "@pilates/api-contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useId, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { isApiError } from "../../../api/problem";
import { CivilDateInput } from "../../../components/form/civil-date-input";
import { pastCivilDateField } from "../../../components/form/date-field";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../../../components/form/form";
import {
  bolivianosField,
  bolivianosText,
} from "../../../components/form/money-field";
import {
  SidePanel,
  SidePanelBody,
  SidePanelFooter,
} from "../../../components/panel/side-panel";
import { Button } from "../../../components/ui/button";
import { InlineError } from "../../../components/ui/inline-error";
import { Input } from "../../../components/ui/input";
import { boliviaToday } from "../../../lib/bolivia-time";
import { formatBolivianos, parseBolivianos } from "../../../lib/money";
import { refreshAfterSalaryPayment } from "../../back-office-cache";
import { backOfficeProblem } from "../../back-office-problems";
import { attendancePendingMessage } from "../attendance-pending-message";
import type { DoneNoticeText } from "../pay-done-notice";
import { formatPayPeriod } from "../pay-period-search";
import { PayoutQrSlot } from "../payout-qr/payout-qr-slot";
import {
  SalaryReceiptField,
  type SalaryReceipt,
} from "../salary-receipt-field";
import { OwedBlock } from "./owed-block";
import { calculatedHelp, roleOf } from "./staff-pay-format";
import { payStatementRequest, staffPayKeyPrefix } from "./staff-pay-queries";

const paySchema = z.object({
  amountCentavos: bolivianosField({
    invalid: "Escribe un monto como 450,00.",
    zero: "El monto debe ser mayor a cero.",
  }),
  date: pastCivilDateField("Elige la fecha del pago."),
});
type PayInput = z.input<typeof paySchema>;
type PayOutput = z.output<typeof paySchema>;

const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;

function failureOf(error: unknown, row: StaffPayRowDto): string {
  if (isApiError(error) && error.code === "pay_statement_month_open") {
    return `Todavía no se puede pagar: su sueldo se paga desde el ${formatListDate(row.statement.approvableOn)}.`;
  }
  if (isApiError(error) && error.code === "pay_statement_attendance_pending") {
    return attendancePendingMessage(
      row.statement.staffMemberName,
      row.role === "nutritionist",
    );
  }
  // Review: another Administrator paid her first.
  if (isApiError(error) && error.code === "pay_statement_already_paid") {
    return "Este sueldo ya estaba pagado. Cierra y mira Pagado.";
  }
  return backOfficeProblem(error).message;
}

function PayStaffForm({
  row,
  onPaid,
}: {
  row: StaffPayRowDto;
  onPaid: (notice: DoneNoticeText) => void;
}) {
  const queryClient = useQueryClient();
  const receiptHintId = useId();
  const [receipt, setReceipt] = useState<SalaryReceipt | null>(null);
  const [uploading, setUploading] = useState(false);
  const name = row.statement.staffMemberName;
  const form = useForm<PayInput, unknown, PayOutput>({
    resolver: zodResolver(paySchema),
    defaultValues: {
      amountCentavos: bolivianosText(row.statement.totalCentavos),
      date: boliviaToday(),
    },
  });
  const typed = parseBolivianos(
    useWatch({ control: form.control, name: "amountCentavos" }),
  );
  const pay = useMutation({
    mutationFn: (values: PayOutput & { receiptImageAssetId: string }) =>
      payStatementRequest(row.statement.id, {
        receiptImageAssetId: values.receiptImageAssetId,
        amountCentavos: values.amountCentavos,
        paidOn: values.date,
      }),
    onSuccess: async (_, values) => {
      onPaid({
        text: `Pagaste ${formatBolivianos(values.amountCentavos)} a ${name}. Le avisamos y ya lo ve en Mis pagos.`,
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: staffPayKeyPrefix }),
        refreshAfterSalaryPayment(queryClient),
      ]);
    },
    onError: (error) => {
      const problem = backOfficeProblem(error);
      if (problem.code === "salary_receipt_not_ready") setReceipt(null);
      if (problem.field === "date") {
        form.setError("date", { message: problem.message });
      }
    },
  });
  const submit = form.handleSubmit((values) => {
    if (receipt?.kind !== "uploaded") return;
    pay.mutate({ ...values, receiptImageAssetId: receipt.imageAssetId });
  });

  return (
    <Form {...form}>
      <form onSubmit={submit} noValidate className="flex flex-1 flex-col">
        <SidePanelBody>
          <OwedBlock row={row} />
          <PayoutQrSlot
            compact
            staffMemberId={row.statement.staffMemberId}
            staffName={name}
          />
          <div className="flex flex-col gap-2">
            <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2">
              <FormField
                control={form.control}
                name="amountCentavos"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Monto</FormLabel>
                    <FormControl>
                      <Input inputMode="decimal" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Fecha</FormLabel>
                    <FormControl>
                      <CivilDateInput
                        {...field}
                        max={boliviaToday()}
                        maxReason="La fecha no puede ser posterior a hoy."
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <p className="tipo-secundario text-texto">{calculatedHelp(row)}</p>
          </div>
          <SalaryReceiptField
            value={receipt}
            onChange={setReceipt}
            action="guardar"
            hintId={receiptHintId}
            onUploadingChange={setUploading}
          />
          {pay.isError && backOfficeProblem(pay.error).field !== "date" ? (
            <InlineError>{failureOf(pay.error, row)}</InlineError>
          ) : null}
        </SidePanelBody>
        <SidePanelFooter>
          <Button
            type="submit"
            size="lg"
            busy={pay.isPending}
            disabled={receipt?.kind !== "uploaded" || uploading}
            aria-describedby={receipt === null ? receiptHintId : undefined}
          >
            {typed === null || typed < 1
              ? "Pagar"
              : `Pagar ${formatBolivianos(typed)}`}
          </Button>
          <p className="text-center tipo-secundario text-texto">
            {`${firstName(name)} recibe un aviso y lo ve en Mis pagos.`}
          </p>
        </SidePanelFooter>
      </form>
    </Form>
  );
}

/**
 * Owner, 2026-11-28 (RW-sueldos-personal-nutricionista): «Pagar» pays the
 * person's statement for any Role. Paying approves it with the receipt,
 * the amount and the day chosen; the API tells her (salary_paid).
 */
export function PayStaffPanel({
  row,
  staff,
  onClose,
  onPaid,
}: {
  row: StaffPayRowDto | null;
  staff: StaffMemberDto[] | undefined;
  onClose: () => void;
  onPaid: (notice: DoneNoticeText) => void;
}) {
  return (
    <SidePanel
      open={row !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={row === null ? "" : `Pagar a ${row.statement.staffMemberName}`}
      description={
        row === null
          ? undefined
          : `${roleOf(row, staff)} · ${formatPayPeriod(row.statement.periodStart, row.statement.periodEnd)}`
      }
    >
      {row === null ? null : (
        <PayStaffForm key={row.statement.id} row={row} onPaid={onPaid} />
      )}
    </SidePanel>
  );
}
