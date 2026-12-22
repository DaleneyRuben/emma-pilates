import { zodResolver } from "@hookform/resolvers/zod";
import type { AdminExpenseDto } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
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
import { NeutralNotice } from "../../components/ui/neutral-notice";
import { TextLink } from "../../components/ui/text-link";
import { Input } from "../../components/ui/input";
import { Select } from "../../components/ui/select";
import { formatBolivianos } from "../../lib/money";
import type { Branch } from "../../shell/branch/branch-context";
import { backOfficeProblem } from "../back-office-problems";
import { CategoryAdder } from "./category-adder";
import { ExpenseVoidAction } from "./expense-void-action";
import {
  expenseCategoriesQueryOptions,
  useExpenseChange,
} from "./expense-queries";

const expenseSchema = z.object({
  expenseCategoryId: z.string().min(1, "Elige una categoría."),
  amountCentavos: bolivianosField({
    invalid: "Escribe un monto como 450,50.",
    zero: "El monto debe ser mayor a cero.",
  }),
  date: pastCivilDateField("Elige la fecha del gasto."),
  // W11 A: what it was, optional.
  detail: z.string().trim().max(120, "Escribe hasta 120 caracteres."),
});
type ExpenseInput = z.input<typeof expenseSchema>;
type ExpenseOutput = z.output<typeof expenseSchema>;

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
  /** The saved Expense's date, so the page can show its month. */
  onSavedOn?: (incurredOn: string) => void;
}) {
  const categories = useQuery(expenseCategoriesQueryOptions());
  const change = useExpenseChange(branch.id);
  const keyFor = useIdempotencyKey();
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
    },
  });
  const none = categories.isSuccess && categories.data.length === 0;

  const submit = form.handleSubmit(async (values) => {
    setFailure(null);
    const input = {
      expenseCategoryId: values.expenseCategoryId,
      amountCentavos: values.amountCentavos,
      incurredOn: values.date,
    };
    const detail = values.detail === "" ? null : values.detail;
    const categoryName =
      categories.data?.find((item) => item.id === input.expenseCategoryId)
        ?.name ?? "";
    try {
      if (expense === undefined) {
        const record = {
          branchId: branch.id,
          ...input,
          ...(detail === null ? {} : { detail }),
        };
        await change.mutateAsync({
          kind: "record",
          input: record,
          idempotencyKey: keyFor(record),
        });
        onSavedOn?.(input.incurredOn);
        onDone(
          `Gasto de ${formatBolivianos(input.amountCentavos)} en ${categoryName} registrado en ${branch.name}.`,
        );
        return;
      }
      if (
        input.expenseCategoryId === expense.expenseCategoryId &&
        input.amountCentavos === expense.amountCentavos &&
        input.incurredOn === expense.incurredOn &&
        detail === (expense.detail ?? null)
      ) {
        onDone();
        return;
      }
      await change.mutateAsync({
        kind: "correct",
        expenseId: expense.id,
        input: { ...input, detail },
      });
      onSavedOn?.(input.incurredOn);
      onDone(`Guardamos la corrección del gasto de ${categoryName}.`);
    } catch (error) {
      const problem = backOfficeProblem(error);
      if (problem.field === "expenseCategoryId" || problem.field === "date") {
        form.setError(problem.field, { message: problem.message });
      } else {
        setFailure(problem.message);
      }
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
                  <Input
                    maxLength={120}
                    placeholder="Ej.: Productos de limpieza"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid gap-3 md:grid-cols-2 md:gap-2.5">
            <FormField
              control={form.control}
              name="amountCentavos"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Monto</FormLabel>
                  <FormControl>
                    <Input
                      inputMode="decimal"
                      placeholder="Ej.: 450,50"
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
          </div>
          {failure === null ? null : <InlineError>{failure}</InlineError>}
        </SidePanelBody>
        <SidePanelFooter>
          <Button type="submit" busy={change.isPending}>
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
      </form>
    </Form>
  );
}
