import type { AdminExpenseDto } from "@pilates/api-contracts";
import { useState } from "react";
import { Button } from "../../components/ui/button";
import { ConfirmDialog } from "../../components/ui/confirm-dialog";
import { InlineError } from "../../components/ui/inline-error";
import { Textarea } from "../../components/ui/textarea";
import { formatBolivianos } from "../../lib/money";
import { backOfficeProblem } from "../back-office-problems";
import { useExpenseVoid } from "./expense-queries";

// Finding 104 (owner, 2026-11-18): «Eliminar gasto» voids the Expense; it
// counts for nothing and nothing is deleted. Since FIX-091 it leaves the list
// for the month's «Ver gastos eliminados» (W11).
export function ExpenseVoidAction({
  branchId,
  expense,
  onDone,
}: {
  branchId: string;
  expense: AdminExpenseDto;
  onDone: (notice: string) => void;
}) {
  const voidExpense = useExpenseVoid(branchId);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [failure, setFailure] = useState<string | null>(null);

  const confirm = async () => {
    setFailure(null);
    const written = reason.trim();
    try {
      await voidExpense.mutateAsync({
        expenseId: expense.id,
        input: written === "" ? {} : { reason: written },
      });
      setOpen(false);
      onDone(
        `Eliminamos el gasto de ${formatBolivianos(expense.amountCentavos)} en ${expense.expenseCategoryName}.`,
      );
    } catch (error) {
      setFailure(backOfficeProblem(error).message);
    }
  };

  return (
    <>
      <Button
        variant="destructive"
        onClick={() => {
          setFailure(null);
          setReason("");
          setOpen(true);
        }}
      >
        Eliminar gasto
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="¿Eliminar este gasto?"
        confirmLabel="Eliminar"
        busy={voidExpense.isPending}
        onConfirm={() => void confirm()}
      >
        <p>
          Deja de contar en los totales y en Informes › Dinero. Sale de la lista
          y queda en «Ver gastos eliminados» del mes, con quién y cuándo, y ya
          no se puede editar.
        </p>
        <label className="flex flex-col gap-1.5 text-texto">
          <span className="tipo-compacto-500 text-texto">
            Motivo (opcional)
          </span>
          <Textarea
            aria-label="Motivo (opcional)"
            value={reason}
            maxLength={300}
            onChange={(event) => setReason(event.target.value)}
          />
        </label>
        {failure === null ? null : <InlineError>{failure}</InlineError>}
      </ConfirmDialog>
    </>
  );
}
