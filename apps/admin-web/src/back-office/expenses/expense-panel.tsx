import { zodResolver } from "@hookform/resolvers/zod";
import type {
  AdminExpenseDto,
  ExpenseInputDto,
  PendingExpenseDto,
} from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useRequest } from "../../api/use-request";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useIdempotencyKey } from "../../api/idempotency-key";
import { isApiError } from "../../api/problem";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../../components/form/form";
import { FormErrorSummary } from "../../components/form/form-error-summary";
import { bolivianosText } from "../../components/form/money-field";
import {
  SidePanelBody,
  SidePanelFooter,
} from "../../components/panel/side-panel";
import { Button } from "../../components/ui/button";
import { InlineError } from "../../components/ui/inline-error";
import { NeutralNotice } from "../../components/ui/neutral-notice";
import { TextLink } from "../../components/ui/text-link";
import { Input } from "../../components/ui/input";
import { Select } from "../../components/ui/select";
import { formatBolivianos } from "../../lib/money";
import type { Branch } from "../../shell/branch/branch-context";
import { backOfficeProblem } from "../back-office-problems";
import { amountAndDateSchema } from "./amount-and-date";
import { AmountAndDateFields } from "./amount-and-date-fields";
import { CategoryAdder } from "./category-adder";
import { ExpenseVoidAction } from "./expense-void-action";
import {
  expenseCategoriesQueryOptions,
  useExpenseChange,
} from "./expense-queries";
import { pendingExpensesOf } from "./repeated-expense-queries";
import { RepeatsMonthlyField } from "./repeats-monthly-field";
import { WhichExpenseDialog } from "./which-expense-dialog";

const expenseSchema = z.object({
  expenseCategoryId: z.string().min(1, "Elige una categoría."),
  ...amountAndDateSchema,
  // W11 A: what it was, optional.
  detail: z.string().trim().max(120, "Escribe hasta 120 caracteres."),
  repeatsMonthly: z.boolean(),
});
type ExpenseInput = z.input<typeof expenseSchema>;
type ExpenseOutput = z.output<typeof expenseSchema>;

/** A repeated one is in the month it pays, any other in its date's. */
const monthOfExpense = (expense: AdminExpenseDto): string =>
  (expense.recurringMonth ?? expense.incurredOn).slice(0, 7);

/** No answer, or a broken one: the server may have recorded it already. */
const mayBeRecorded = (error: unknown): boolean =>
  !isApiError(error) ||
  error.status === 0 ||
  error.status === 401 ||
  error.status === 429 ||
  error.status >= 500;

// AW14: an Expense of the Branch the top bar names, which it keeps for good
// (BKO-001 D11); its category can be added inline without leaving the form.
export function ExpensePanelForm({
  branch,
  expense,
  onDone,
  onSavedOn,
}: {
  branch: Branch;
  expense: AdminExpenseDto | undefined;
  onDone: (notice?: string) => void;
  /** The month (`YYYY-MM`) the saved Expense is in, so the page shows it. */
  onSavedOn?: (month: string) => void;
}) {
  const categories = useQuery(expenseCategoriesQueryOptions());
  const change = useExpenseChange(branch.id);
  const keyFor = useIdempotencyKey();
  const request = useRequest();
  const [adding, setAdding] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const form = useForm<ExpenseInput, unknown, ExpenseOutput>({
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      expenseCategoryId: expense?.expenseCategoryId ?? "",
      amountCentavos:
        expense === undefined ? "" : bolivianosText(expense.amountCentavos),
      date: expense?.incurredOn ?? "",
      detail: expense?.detail ?? "",
      repeatsMonthly: expense?.repeatsMonthly ?? false,
    },
  });
  // What it could be paying, while the question is open.
  const [asked, setAsked] = useState<{
    record: ExpenseInputDto;
    offers: PendingExpenseDto[];
  } | null>(null);
  // What was typed and the request it became, while its answer is unknown:
  // saving the same again is that request, not a new question.
  const [inDoubt, setInDoubt] = useState<{
    typed: string;
    sent: ExpenseInputDto;
  } | null>(null);
  const nameOf = (expenseCategoryId: string) =>
    categories.data?.find((item) => item.id === expenseCategoryId)?.name ?? "";
  const none = categories.isSuccess && categories.data.length === 0;

  const explain = (error: unknown) => {
    const problem = backOfficeProblem(error);
    if (problem.field === "expenseCategoryId" || problem.field === "date") {
      form.setError(problem.field, { message: problem.message });
    } else {
      setFailure(problem.message);
    }
  };

  const record = async (typed: ExpenseInputDto, input = typed) => {
    const saved = await change
      .mutateAsync({
        kind: "record",
        input,
        idempotencyKey: keyFor(input),
      })
      .catch((error: unknown) => {
        setInDoubt(
          mayBeRecorded(error)
            ? { typed: JSON.stringify(typed), sent: input }
            : null,
        );
        throw error;
      });
    onSavedOn?.(monthOfExpense(saved));
    onDone(
      `Gasto de ${formatBolivianos(input.amountCentavos)} en ${nameOf(input.expenseCategoryId)} registrado en ${branch.name}.`,
    );
  };

  const answer = async (offer: PendingExpenseDto | null) => {
    if (asked === null) return;
    try {
      await record(
        asked.record,
        offer === null
          ? asked.record
          : {
              ...asked.record,
              // The one it pays already repeats.
              repeatsMonthly: undefined,
              pays: {
                recurringExpenseId: offer.recurringExpenseId,
                month: offer.month.slice(0, 7),
              },
            },
      );
    } catch (error) {
      setAsked(null);
      explain(error);
    }
  };

  const submit = form.handleSubmit(async (values) => {
    setFailure(null);
    const input = {
      expenseCategoryId: values.expenseCategoryId,
      amountCentavos: values.amountCentavos,
      incurredOn: values.date,
    };
    const detail = values.detail === "" ? null : values.detail;
    try {
      if (expense === undefined) {
        const typed = {
          branchId: branch.id,
          ...input,
          ...(detail === null ? {} : { detail }),
          ...(values.repeatsMonthly ? { repeatsMonthly: true } : {}),
        };
        if (inDoubt?.typed === JSON.stringify(typed)) {
          await record(typed, inDoubt.sent);
          return;
        }
        const offers = await request(() =>
          pendingExpensesOf(branch.id, input.expenseCategoryId),
        );
        if (offers.length > 0) setAsked({ record: typed, offers });
        else await record(typed);
        return;
      }
      const marked =
        values.repeatsMonthly === (expense.repeatsMonthly ?? false)
          ? {}
          : { repeatsMonthly: values.repeatsMonthly };
      if (
        input.expenseCategoryId === expense.expenseCategoryId &&
        input.amountCentavos === expense.amountCentavos &&
        input.incurredOn === expense.incurredOn &&
        detail === (expense.detail ?? null) &&
        !("repeatsMonthly" in marked)
      ) {
        onDone();
        return;
      }
      const saved = await change.mutateAsync({
        kind: "correct",
        expenseId: expense.id,
        input: { ...input, detail, ...marked },
      });
      onSavedOn?.(monthOfExpense(saved));
      onDone(
        `Guardamos la corrección del gasto de ${nameOf(input.expenseCategoryId)}.`,
      );
    } catch (error) {
      explain(error);
    }
  });

  return (
    <Form {...form}>
      <form onSubmit={submit} noValidate className="flex flex-1 flex-col">
        <SidePanelBody>
          <FormErrorSummary />
          <p className="tipo-secundario text-texto">
            {expense === undefined
              ? `Se registra en la sucursal ${branch.name}.`
              : `Sucursal ${branch.name}: un gasto no cambia de sucursal.`}
          </p>
          {expense === undefined ? (
            <p className="tipo-secundario text-texto">
              Los sueldos van en Sueldos. El impuesto ya se cuenta solo.
            </p>
          ) : null}
          <div className="flex flex-col gap-2">
            <FormField
              control={form.control}
              name="expenseCategoryId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Categoría</FormLabel>
                  {categories.isPending ? (
                    <span role="status" className="flex flex-col gap-1.5">
                      <span className="tipo-compacto text-texto">
                        Cargando categorías…
                      </span>
                      <span
                        aria-hidden="true"
                        className="h-[52px] animate-pulse rounded-control bg-suave"
                      />
                    </span>
                  ) : categories.isError ? (
                    <InlineError>No pudimos cargar las categorías.</InlineError>
                  ) : none ? (
                    <NeutralNotice icon="info" still>
                      Todavía no hay categorías: crea la primera.
                    </NeutralNotice>
                  ) : (
                    <FormControl>
                      <Select {...field}>
                        <option value="">Elige una categoría</option>
                        {categories.data.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name}
                          </option>
                        ))}
                      </Select>
                    </FormControl>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />
            {adding || none ? (
              <CategoryAdder
                autoFocus={adding}
                onAdded={(category) => {
                  setAdding(false);
                  form.setValue("expenseCategoryId", category.id, {
                    shouldValidate: true,
                  });
                }}
              />
            ) : (
              <TextLink
                className="-my-1.5 self-start"
                onClick={() => setAdding(true)}
              >
                Nueva categoría
              </TextLink>
            )}
          </div>
          <FormField
            control={form.control}
            name="detail"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Detalle (opcional)</FormLabel>
                <FormControl>
                  <Input placeholder="Ej.: Productos de limpieza" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <AmountAndDateFields />
          <RepeatsMonthlyField expense={expense} />
          {failure === null ? null : <InlineError>{failure}</InlineError>}
        </SidePanelBody>
        <SidePanelFooter>
          <Button
            type="submit"
            busy={change.isPending || form.formState.isSubmitting}
          >
            Guardar
          </Button>
          {expense === undefined ? null : (
            <ExpenseVoidAction
              branchId={branch.id}
              expense={expense}
              onDone={onDone}
            />
          )}
        </SidePanelFooter>
        <WhichExpenseDialog
          offers={asked?.offers ?? []}
          busy={change.isPending}
          onAnswer={(offer) => void answer(offer)}
          onClose={() => setAsked(null)}
        />
      </form>
    </Form>
  );
}
