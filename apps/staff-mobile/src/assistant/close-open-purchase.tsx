import type { UnfinishedPurchaseDto } from "@pilates/api-contracts";
import { ConfirmationSheet, NoticeRow, OutlinedButton, Text } from "@pilates/mobile-core";
import { useState } from "react";

import { AssistantApiError, type AssistantApi } from "./assistant-api";

const failedLine = "No pudimos cerrar la compra. Inténtalo de nuevo.";

type Step =
  { kind: "asking"; purchase: UnfinishedPurchaseDto; failed: boolean } | { kind: "sent" } | null;

/**
 * «Cerrar su compra»: the purchase a Client left open in her app stops
 * reception from charging. The receipt may arrive while reception reads the
 * question; then nothing closes and the Administrator reviews the Payment.
 */
export function CloseOpenPurchase({
  api,
  clientId,
  clientName,
  onClosed,
  onGone,
  onSent,
}: {
  api: Pick<AssistantApi, "closeOpenPurchase" | "findOpenPurchase">;
  clientId: string;
  clientName: string;
  onClosed: () => void;
  /** It ended by itself meanwhile: she may be charged. */
  onGone: () => void;
  /** Her receipt is in review: she may not. */
  onSent: () => void;
}) {
  const [step, setStep] = useState<Step>(null);
  const [busy, setBusy] = useState(false);
  const [unread, setUnread] = useState(false);
  const firstName = clientName.trim().split(/\s+/)[0] ?? clientName;
  const asking = step?.kind === "asking" ? step : null;

  const ask = async () => {
    setBusy(true);
    setUnread(false);
    try {
      const purchase = await api.findOpenPurchase(clientId);
      if (purchase === null) onGone();
      else setStep({ failed: false, kind: "asking", purchase });
    } catch {
      setUnread(true);
    } finally {
      setBusy(false);
    }
  };

  const close = async (purchase: UnfinishedPurchaseDto) => {
    setBusy(true);
    setStep({ failed: false, kind: "asking", purchase });
    try {
      await api.closeOpenPurchase(purchase.purchaseIntentId);
      setStep(null);
      onClosed();
    } catch (error) {
      const sent = error instanceof AssistantApiError && error.code === "purchase_intent_not_open";
      setStep(sent ? { kind: "sent" } : { failed: true, kind: "asking", purchase });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {unread ? <NoticeRow bordered danger message={failedLine} /> : null}
      <OutlinedButton
        busy={busy && asking === null}
        label="Cerrar su compra"
        onPress={() => void ask()}
        testID="close-purchase"
      />
      {step === null ? null : (
        <ConfirmationSheet
          busy={busy}
          confirmLabel={asking === null ? "Entendido" : "Cerrar compra"}
          onConfirm={() => (asking === null ? onSent() : void close(asking.purchase))}
          onDismiss={() => (asking === null ? onSent() : setStep(null))}
          testID="close-purchase-sheet"
          title={
            asking === null
              ? `${firstName} ya envió su comprobante`
              : `¿Cerrar la compra de ${firstName}?`
          }
          tone={asking === null ? "primary" : "destructive"}
          visible
        >
          {asking === null ? (
            <Text variant="cuerpo">
              Esta compra ya no se puede cerrar. Administración revisará el pago.
            </Text>
          ) : (
            <>
              <Text variant="cuerpo">
                {[
                  "Podrás cobrarle aquí, o podrá elegir otro plan en su app.",
                  ...(asking.purchase.holdsFounderPlace
                    ? ["Su lugar de fundadora queda libre."]
                    : []),
                  "Esto no se puede deshacer.",
                ].join(" ")}
              </Text>
              {asking.purchase.hasReceipt ? (
                <NoticeRow
                  bordered
                  icon="info"
                  message="Subió una foto: puede que ya haya pagado. Consulta con administración antes de cerrar."
                />
              ) : null}
              {asking.failed ? <NoticeRow bordered danger message={failedLine} /> : null}
            </>
          )}
        </ConfirmationSheet>
      )}
    </>
  );
}
