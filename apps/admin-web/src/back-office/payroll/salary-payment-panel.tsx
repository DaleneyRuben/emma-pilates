import { zodResolver } from "@hookform/resolvers/zod";
import type { AdminSalaryPaymentDto } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { useIdempotencyKey } from "../../api/idempotency-key";
import { CivilDateInput } from "../../components/form/civil-date-input";
import { boliviaToday } from "../../lib/bolivia-time";
import { pastCivilDateField } from "../../components/form/date-field";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../../components/form/form";
import { FormErrorSummary } from "../../components/form/form-error-summary";
import {
  bolivianosField,
  bolivianosText,
} from "../../components/form/money-field";
import {
  SidePanelBody,
  SidePanelFooter,
} from "../../components/panel/side-panel";
import { Button } from "../../components/ui/button";
import { InlineError } from "../../components/ui/inline-error";
import { Input } from "../../components/ui/input";
import { NeutralNotice } from "../../components/ui/neutral-notice";
import { Select } from "../../components/ui/select";
import { TextLink } from "../../components/ui/text-link";
import { formatBolivianos } from "../../lib/money";
import { backOfficeProblem } from "../back-office-problems";
import { staffOptionLabel } from "./payroll-format";
import { PayoutQrSlot } from "./payout-qr/payout-qr-slot";
import { SalaryReceiptField, type SalaryReceipt } from "./salary-receipt-field";
import { payFailure } from "./staff-pay/pay-failure";
import {
  payrollStaffQueryOptions,
  useSalaryPaymentChange,
} from "./payroll-queries";
import { totalChanged } from "./total-changed";
import { useWhatIsPaid } from "./what-is-paid";

const salarySchema = z.object({
  staffMemberId: z.string().min(1, "Elige a quién le pagaste."),
  amountCentavos: bolivianosField({
    invalid: "Escribe un monto como 3.500,00.",
    zero: "El monto debe ser mayor a cero.",
  }),
  date: pastCivilDateField("Elige la fecha del pago."),
});
type SalaryInput = z.input<typeof salarySchema>;
type SalaryOutput = z.output<typeof salarySchema>;

// AW12: only that a payment happened (who, how much, when); how the amount
// was worked out stays outside the system (back-office/CONTEXT.md).
export function SalaryPaymentPanelForm({
  payment,
  onDone,
}: {
  payment: AdminSalaryPaymentDto | undefined;
  onDone: (notice?: string) => void;
}) {
  const staff = useQuery(payrollStaffQueryOptions());
  const change = useSalaryPaymentChange();
  const keyFor = useIdempotencyKey();
  const [failure, setFailure] = useState<string | null>(null);
  // V03-04: the total she saw of a salary that changed before she saved.
  const [changed, setChanged] = useState<{ id: string; from: number }>();
  const receiptHintId = useId();
  const [uploading, setUploading] = useState(false);
  const [receipt, setReceipt] = useState<SalaryReceipt | null>(
    payment?.receiptUrl == null
      ? null
      : { kind: "attached", url: payment.receiptUrl },
  );
  const form = useForm<SalaryInput, unknown, SalaryOutput>({
    resolver: zodResolver(salarySchema),
    defaultValues: {
      staffMemberId: payment?.staffMemberId ?? "",
      amountCentavos:
        payment === undefined ? "" : bolivianosText(payment.amountCentavos),
      date: payment?.paidOn ?? "",
    },
  });

  const chosenId = useWatch({ control: form.control, name: "staffMemberId" });
  const chosen = staff.data?.find((member) => member.id === chosenId);

  const { salary, question, unknown, hold, untouchedTotal } = useWhatIsPaid({
    staffMemberId: payment === undefined ? chosenId : undefined,
    amount: {
      read: () => form.getValues("amountCentavos"),
      write: (text) =>
        form.setValue("amountCentavos", text, {
          shouldValidate: form.formState.isSubmitted,
        }),
    },
  });

  const submit = form.handleSubmit(async (values) => {
    setFailure(null);
    setChanged(undefined);
    const expectedTotalCentavos = untouchedTotal();
    const input = {
      staffMemberId: values.staffMemberId,
      amountCentavos: values.amountCentavos,
      paidOn: values.date,
      ...(receipt?.kind === "uploaded"
        ? { receiptImageAssetId: receipt.imageAssetId }
        : {}),
    };
    const name =
      staff.data?.find((member) => member.id === input.staffMemberId)?.name ??
      payment?.staffMemberName ??
      "";
    try {
      if (payment === undefined) {
        hold();
        await change.mutateAsync(
          salary === undefined || receipt?.kind !== "uploaded"
            ? { kind: "record", input, idempotencyKey: keyFor(input) }
            : {
                kind: "salary",
                statementId: salary.statement.id,
                input: {
                  receiptImageAssetId: receipt.imageAssetId,
                  amountCentavos: input.amountCentavos,
                  paidOn: input.paidOn,
                  ...(expectedTotalCentavos === undefined
                    ? {}
                    : { expectedTotalCentavos }),
                },
              },
        );
        onDone(
          `Pago de ${formatBolivianos(input.amountCentavos)} a ${name} registrado.`,
        );
        return;
      }
      if (
        input.staffMemberId === payment.staffMemberId &&
        input.amountCentavos === payment.amountCentavos &&
        input.paidOn === payment.paidOn &&
        input.receiptImageAssetId === undefined
      ) {
        onDone();
        return;
      }
      await change.mutateAsync({
        kind: "correct",
        salaryPaymentId: payment.id,
        input,
      });
      onDone(`Guardamos la corrección del pago de ${name}.`);
    } catch (error) {
      if (totalChanged(error) && salary !== undefined) {
        setChanged({
          id: salary.statement.id,
          from: input.amountCentavos,
        });
        return;
      }
      const problem = backOfficeProblem(error);
      if (problem.code === "salary_receipt_not_ready") setReceipt(null);
      if (problem.field === "staffMemberId" || problem.field === "date") {
        form.setError(problem.field, { message: problem.message });
      } else {
        setFailure(
          salary === undefined ? problem.message : payFailure(error, salary),
        );
      }
    }
  });

  return (
    <Form {...form}>
      <form onSubmit={submit} noValidate className="flex flex-1 flex-col">
        <SidePanelBody>
          <FormErrorSummary />
          <FormField
            control={form.control}
            name="staffMemberId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Persona</FormLabel>
                {staff.isError ? (
                  <InlineError>
                    <span className="flex items-center gap-2.5">
                      <span className="min-w-0 flex-1">
                        No pudimos cargar al personal
                      </span>
                      <TextLink
                        danger
                        className="-my-3 shrink-0 px-1.5"
                        onClick={() => void staff.refetch()}
                      >
                        Reintentar
                      </TextLink>
                    </span>
                  </InlineError>
                ) : null}
                {staff.isPending ? (
                  <p role="status" className="tipo-secundario text-texto">
                    Cargando al personal…
                  </p>
                ) : null}
                <FormControl>
                  <Select
                    {...field}
                    disabled={!staff.isSuccess}
                    // RW-sueldos-registrar-personas: a still block meanwhile.
                    className={
                      staff.isPending ? "border-suave bg-suave" : undefined
                    }
                  >
                    <option value="">
                      {staff.isPending ? "" : "Elige a una persona"}
                    </option>
                    {(staff.data ?? []).map((member) => (
                      <option key={member.id} value={member.id}>
                        {staffOptionLabel(member)}
                      </option>
                    ))}
                  </Select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          {question}
          {chosen === undefined ? null : (
            <PayoutQrSlot staffMemberId={chosen.id} staffName={chosen.name} />
          )}
          <FormField
            control={form.control}
            name="amountCentavos"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Monto</FormLabel>
                <FormControl>
                  <Input
                    inputMode="decimal"
                    placeholder="Ej.: 3.500,00"
                    {...field}
                  />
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
          <SalaryReceiptField
            value={receipt}
            onChange={setReceipt}
            action="guardar"
            hintId={receiptHintId}
            onUploadingChange={setUploading}
          />
          {changed !== undefined && changed.id === salary?.statement.id ? (
            <NeutralNotice icon="info">
              {`El monto cambió: antes era ${formatBolivianos(changed.from)}. Revísalo antes de guardar.`}
            </NeutralNotice>
          ) : null}
          {failure === null ? null : <InlineError>{failure}</InlineError>}
        </SidePanelBody>
        <SidePanelFooter>
          <Button
            type="submit"
            busy={change.isPending}
            disabled={receipt === null || uploading || unknown}
            aria-describedby={receipt === null ? receiptHintId : undefined}
          >
            Guardar
          </Button>
        </SidePanelFooter>
      </form>
    </Form>
  );
}
