import type { PendingExpenseDto } from "@pilates/api-contracts";
import { Button } from "../../components/ui/button";
import { ConfirmDialog } from "../../components/ui/confirm-dialog";
import { TextLink } from "../../components/ui/text-link";
import { formatBolivianos } from "../../lib/money";
import { monthNameOf, pendingName, theExpense } from "./expense-words";

const another = "No, es otro gasto";

/** Each one by its name and month, and its amount where two read alike. */
const optionNames = (offers: readonly PendingExpenseDto[]): string[] => {
  const names = offers.map(
    (offer) => `${pendingName(offer, offers)} de ${monthNameOf(offer.month)}`,
  );
  return names.map((name, index) =>
    names.indexOf(name) === names.lastIndexOf(name)
      ? name
      : `${name} · ${formatBolivianos(offers[index]?.expectedCentavos ?? 0)}`,
  );
};

/**
 * «¿Es el alquiler de noviembre?» (owner, 2026-12-23): a new Expense in the
 * category of a repeated one still to pay may be that payment, so it counts
 * once. Closing the question records nothing.
 */
export function WhichExpenseDialog({
  offers,
  busy,
  onAnswer,
  onClose,
}: {
  /** Empty while nothing is asked. */
  offers: readonly PendingExpenseDto[];
  busy: boolean;
  /** The one it pays, or null for another expense. */
  onAnswer: (offer: PendingExpenseDto | null) => void;
  onClose: () => void;
}) {
  const first = offers[0];
  if (first === undefined) return null;
  const only = offers.length === 1;
  const names = optionNames(offers);
  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={
        only
          ? `¿Es ${theExpense(first.expenseCategoryName)} de ${monthNameOf(first.month)}?`
          : "¿Es uno de estos pagos?"
      }
      confirmLabel="Sí, es ese"
      onConfirm={() => onAnswer(first)}
      blockedAction={
        only ? (
          <>
            <Button busy={busy} onClick={() => onAnswer(first)}>
              Sí, es ese
            </Button>
            <Button
              variant="neutral"
              disabled={busy}
              onClick={() => onAnswer(null)}
            >
              {another}
            </Button>
          </>
        ) : (
          <>
            {offers.map((offer, index) => (
              <Button
                key={`${offer.recurringExpenseId}:${offer.month}`}
                variant="neutral"
                disabled={busy}
                onClick={() => onAnswer(offer)}
              >
                {names[index]}
              </Button>
            ))}
            <span className="flex justify-center md:basis-full md:justify-start">
              <TextLink disabled={busy} onClick={() => onAnswer(null)}>
                {another}
              </TextLink>
            </span>
          </>
        )
      }
    >
      <p>
        {only
          ? `Está por pagar, con ${formatBolivianos(first.expectedCentavos)}. Si es ese, lo contamos una sola vez.`
          : `${offers.length === 2 ? "Los dos" : "Todos"} están por pagar. Si es uno, lo contamos una sola vez.`}
      </p>
    </ConfirmDialog>
  );
}
