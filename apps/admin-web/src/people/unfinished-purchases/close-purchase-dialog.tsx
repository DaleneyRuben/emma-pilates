import type { UnfinishedPurchaseDto } from "@pilates/api-contracts";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useAdminRole } from "../../session/admin-role";
import { isApiError } from "../../api/problem";
import { Button } from "../../components/ui/button";
import { ConfirmDialog } from "../../components/ui/confirm-dialog";
import { InlineError } from "../../components/ui/inline-error";
import { NeutralNotice } from "../../components/ui/neutral-notice";
import { firstNameOf } from "../clients/health-pause/health-pause-copy";
import { useCloseUnfinishedPurchase } from "./unfinished-purchase-queries";

/**
 * Asks before closing a purchase. The receipt may arrive while she reads:
 * then there is nothing to close, and the Payment is reviewed instead.
 */
export function ClosePurchaseDialog({
  purchase,
  refreshing,
  onDismiss,
  onClosed,
}: {
  purchase: UnfinishedPurchaseDto;
  /** Its row is being read again: she may have uploaded the photo. */
  refreshing: boolean;
  onDismiss: () => void;
  onClosed: (name: string) => void;
}) {
  const reviewsPayments = useAdminRole() === "administrator";
  const close = useCloseUnfinishedPurchase();
  const [outcome, setOutcome] = useState<"sent" | "failed" | null>(null);
  const sent = outcome === "sent";

  const confirm = async () => {
    setOutcome(null);
    try {
      await close.mutateAsync(purchase.purchaseIntentId);
      onClosed(purchase.name);
    } catch (error) {
      setOutcome(
        isApiError(error) && error.code === "purchase_intent_not_open"
          ? "sent"
          : "failed",
      );
    }
  };

  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => {
        if (!open) onDismiss();
      }}
      title={
        sent
          ? `${firstNameOf(purchase.name)} ya envió su comprobante`
          : `¿Cerrar la compra de ${purchase.name}?`
      }
      confirmLabel="Cerrar compra"
      busy={close.isPending || refreshing}
      blockedAction={
        !sent ? undefined : reviewsPayments ? (
          <Button asChild>
            <Link to="/dinero/pagos">Ver pagos</Link>
          </Button>
        ) : (
          <Button onClick={onDismiss}>Entendido</Button>
        )
      }
      onConfirm={() => void confirm()}
    >
      {sent ? (
        <p>
          {`Esta compra ya no se puede cerrar. ${
            reviewsPayments
              ? "Revisa el pago en Pagos."
              : "Administración revisará el pago."
          }`}
        </p>
      ) : (
        <>
          <p>
            {[
              "Podrás cobrarle en el estudio, o podrá elegir otro plan en su app.",
              ...(purchase.holdsFounderPlace
                ? ["Su lugar de fundadora queda libre."]
                : []),
              "Esto no se puede deshacer.",
            ].join(" ")}
          </p>
          {purchase.hasReceipt ? (
            <NeutralNotice icon="info" still>
              {`Subió una foto: puede que ya haya pagado. ${
                reviewsPayments
                  ? "Mira la cuenta del banco antes de cerrar."
                  : "Consulta con administración antes de cerrar."
              }`}
            </NeutralNotice>
          ) : null}
        </>
      )}
      {outcome === "failed" ? (
        <InlineError>
          No pudimos cerrar la compra. Inténtalo de nuevo.
        </InlineError>
      ) : null}
    </ConfirmDialog>
  );
}
