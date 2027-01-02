import type { UnfinishedPurchaseDto } from "@pilates/api-contracts";
import { ConfirmationSheet, NoticeRow, Text } from "@pilates/mobile-core";
import { useState } from "react";

import { AssistantApiError, type AssistantApi } from "./assistant-api";

export const closeFailedLine = "No pudimos cerrar la compra. Inténtalo de nuevo.";

type Step =
  | { kind: "asking"; purchase: UnfinishedPurchaseDto; failed: boolean }
  | { kind: "sent"; name: string }
  | null;

/**
 * Closing the purchase a Client left open in her app. It reads the purchase
 * again before asking, as she may have uploaded the photo since; and her
 * receipt may arrive while the question is read: then nothing closes and the
 * Administrator reviews the Payment.
 */
export function useClosePurchase(
  api: Pick<AssistantApi, "closeOpenPurchase" | "findOpenPurchase">,
  events: {
    onClosed: (purchase: UnfinishedPurchaseDto) => void;
    /** It ended by itself meanwhile. */
    onGone: () => void;
    onSent?: () => void;
  },
) {
  const [step, setStep] = useState<Step>(null);
  const [busy, setBusy] = useState(false);
  const [unread, setUnread] = useState(false);

  return {
    ask: async (clientId: string) => {
      setBusy(true);
      setUnread(false);
      try {
        const purchase = await api.findOpenPurchase(clientId);
        if (purchase === null) events.onGone();
        else setStep({ failed: false, kind: "asking", purchase });
        return true;
      } catch {
        setUnread(true);
        return false;
      } finally {
        setBusy(false);
      }
    },
    busy,
    close: async (purchase: UnfinishedPurchaseDto) => {
      setBusy(true);
      setStep({ failed: false, kind: "asking", purchase });
      try {
        await api.closeOpenPurchase(purchase.purchaseIntentId);
        setStep(null);
        events.onClosed(purchase);
      } catch (error) {
        const sent =
          error instanceof AssistantApiError && error.code === "purchase_intent_not_open";
        setStep(
          sent ? { kind: "sent", name: purchase.name } : { failed: true, kind: "asking", purchase },
        );
        if (sent) events.onSent?.();
      } finally {
        setBusy(false);
      }
    },
    dismiss: () => setStep(null),
    /** Its reading failed: nothing was asked. */
    forget: () => setUnread(false),
    step,
    unread,
  };
}

export type ClosingPurchase = ReturnType<typeof useClosePurchase>;

const firstNameOf = (name: string) => name.trim().split(/\s+/)[0] ?? name;

/** The question of `useClosePurchase`, and «… ya envió su comprobante». */
export function ClosePurchaseQuestion({
  atTheDesk = false,
  closing,
  onSent,
  reviewsPayments = false,
}: {
  /** In «Registrar pago»: she is charged right here. */
  atTheDesk?: boolean;
  closing: ClosingPurchase;
  /** The action under «… ya envió su comprobante». */
  onSent: () => void;
  /** The Administrator sees the bank account and reviews the Payment herself. */
  reviewsPayments?: boolean;
}) {
  const { step } = closing;
  if (step === null) return null;
  if (step.kind === "sent") {
    return (
      <ConfirmationSheet
        confirmLabel={reviewsPayments ? "Ver pagos" : "Entendido"}
        onConfirm={onSent}
        onDismiss={atTheDesk ? onSent : closing.dismiss}
        testID="close-purchase-sheet"
        title={`${firstNameOf(step.name)} ya envió su comprobante`}
        tone="primary"
        visible
      >
        <Text variant="cuerpo">
          {`Esta compra ya no se puede cerrar. ${
            reviewsPayments ? "Revisa el pago en Pagos." : "Administración revisará el pago."
          }`}
        </Text>
      </ConfirmationSheet>
    );
  }
  const { failed, purchase } = step;
  return (
    <ConfirmationSheet
      busy={closing.busy}
      confirmLabel="Sí, cerrar compra"
      onConfirm={() => void closing.close(purchase)}
      onDismiss={closing.dismiss}
      testID="close-purchase-sheet"
      title={`¿Cerrar la compra de ${atTheDesk ? firstNameOf(purchase.name) : purchase.name}?`}
      visible
    >
      <Text variant="cuerpo">
        {[
          `Podrás cobrarle ${atTheDesk ? "aquí" : "en el estudio"}, o podrá elegir otro plan en su app.`,
          ...(purchase.holdsFounderPlace ? ["Su lugar de fundadora queda libre."] : []),
          "Esto no se puede deshacer.",
        ].join(" ")}
      </Text>
      {purchase.hasReceipt ? (
        <NoticeRow
          bordered
          icon="info"
          message={`Subió una foto: puede que ya haya pagado. ${
            reviewsPayments
              ? "Mira la cuenta del banco antes de cerrar."
              : "Consulta con administración antes de cerrar."
          }`}
        />
      ) : null}
      {failed ? <NoticeRow bordered danger message={closeFailedLine} /> : null}
    </ConfirmationSheet>
  );
}
