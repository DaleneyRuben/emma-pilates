import { Facts } from "../../components/ui/facts";
import { zodResolver } from "@hookform/resolvers/zod";
import type { PendingExpenseDto } from "@pilates/api-contracts";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { useIdempotencyKey } from "../../api/idempotency-key";
import { Form } from "../../components/form/form";
import { FormErrorSummary } from "../../components/form/form-error-summary";
import { bolivianosText } from "../../components/form/money-field";
import {
  SidePanelBody,
  SidePanelFooter,
} from "../../components/panel/side-panel";
import { Button } from "../../components/ui/button";
import { ConfirmDialog } from "../../components/ui/confirm-dialog";
import { InlineError } from "../../components/ui/inline-error";
import { TextLink } from "../../components/ui/text-link";
import { addMonths, boliviaMonth, boliviaToday } from "../../lib/bolivia-time";
import { monthName } from "../../lib/bolivia-time";
import { formatBolivianos, parseBolivianos } from "../../lib/money";
import type { Branch } from "../../shell/branch/branch-context";
import { backOfficeProblem } from "../back-office-problems";
import { amountAndDateSchema } from "./amount-and-date";
import { AmountAndDateFields } from "./amount-and-date-fields";
import { useExpenseChange } from "./expense-queries";
import { monthNameOf, theExpense } from "./expense-words";
import { useRepeatedExpenseEnd } from "./repeated-expense-queries";

const paymentSchema = z.object(amountAndDateSchema);
type PaymentInput = z.input<typeof paymentSchema>;
type PaymentOutput = z.output<typeof paymentSchema>;

/**
 * «Registrar pago» (owner, 2026-12-23): one month of a repeated expense, with
 * what it last cost already there. The month is the one it is still to pay,
 * whatever the date; the category and the detail are its own.
 */
export function ExpensePaymentForm({
  branch,
  pending,
  name,
  onDone,
  onSavedOn,
}: {
  branch: Branch;
  pending: PendingExpenseDto;
  name: string;
  onDone: (notice?: string) => void;
  onSavedOn: (month: string) => void;
}) {
  const change = useExpenseChange(branch.id);
  const end = useRepeatedExpenseEnd(branch.id);
  const keyFor = useIdempotencyKey();
  const [asking, setAsking] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [endFailure, setEndFailure] = useState<string | null>(null);
  const form = useForm<PaymentInput, unknown, PaymentOutput>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      amountCentavos: bolivianosText(pending.expectedCentavos),
      date: boliviaToday(),
    },
  });
  const month = pending.month.slice(0, 7);
  const typed = parseBolivianos(
    useWatch({ control: form.control, name: "amountCentavos" }),
  );
  const line = [
    ...(month > boliviaMonth() ? [`Cuenta en ${monthName(month)}.`] : []),
    ...(pending.previousMonth === null
      ? []
      : [
          `En ${monthNameOf(pending.previousMonth)} fueron ${formatBolivianos(pending.expectedCentavos)}.`,
        ]),
    ...(typed === null || typed === 0 || typed === pending.expectedCentavos
      ? []
      : [
          `Desde ${monthName(addMonths(month, 1))} contamos ${formatBolivianos(typed)}.`,
        ]),
  ].join(" ");

  const submit = form.handleSubmit(async (values) => {
    setFailure(null);
    const record = {
      branchId: branch.id,
      expenseCategoryId: pending.expenseCategoryId,
      amountCentavos: values.amountCentavos,
      incurredOn: values.date,
      ...(pending.detail === null ? {} : { detail: pending.detail }),
      pays: { recurringExpenseId: pending.recurringExpenseId, month },
    };
    try {
      await change.mutateAsync({
        kind: "record",
        input: record,
        idempotencyKey: keyFor(record),
      });
      onSavedOn(month);
      onDone(
        `Gasto de ${formatBolivianos(values.amountCentavos)} en ${pending.expenseCategoryName} registrado en ${branch.name}.`,
      );
    } catch (error) {
      const problem = backOfficeProblem(error);
      if (problem.field === "date") {
        form.setError("date", { message: problem.message });
      } else {
        setFailure(problem.message);
      }
    }
  });

  const stop = async () => {
    setEndFailure(null);
    try {
      await end.mutateAsync(pending);
      setAsking(false);
      onDone();
    } catch (error) {
      setEndFailure(backOfficeProblem(error).message);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={submit} noValidate className="flex flex-1 flex-col">
        <SidePanelBody>
          <FormErrorSummary />
          <p className="tipo-secundario text-texto">
            <Facts>
              {name} de {monthName(month)} · Sucursal {branch.name}
            </Facts>
          </p>
          <AmountAndDateFields />
          {line === "" ? null : (
            <p className="tipo-secundario text-texto tabular">{line}</p>
          )}
          {failure === null ? null : <InlineError>{failure}</InlineError>}
        </SidePanelBody>
        <SidePanelFooter>
          <Button type="submit" busy={change.isPending}>
            Guardar
          </Button>
          <TextLink
            className="self-center"
            onClick={() => {
              setEndFailure(null);
              setAsking(true);
            }}
          >
            Ya no se repite
          </TextLink>
          <ConfirmDialog
            open={asking}
            onOpenChange={setAsking}
            title={`¿${capitalized(theExpense(name))} ya no se repite?`}
            confirmLabel="Sí, ya no se repite"
            busy={end.isPending}
            onConfirm={() => void stop()}
          >
            <p>
              Deja de contar desde {monthName(month)}. Lo que ya pagaste queda
              igual.
            </p>
            {endFailure === null ? null : (
              <InlineError>{endFailure}</InlineError>
            )}
          </ConfirmDialog>
        </SidePanelFooter>
      </form>
    </Form>
  );
}

const capitalized = (text: string) =>
  `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
