import { createPurchaseIntent, getCurrentPurchaseIntent } from "@pilates/api-contracts";
import { boliviaCivilDate, type InvoiceData } from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";
import { useRef, useState } from "react";

import { problemCode } from "../booking/booking-rejection-copy";
import { useClientFetcher } from "../client-fetcher";
import { rememberOpenPurchase } from "./open-purchase";
import type { PaymentParams } from "./payment-screen";

type ResendNavigation = {
  navigate: {
    (screen: "Payment", params: PaymentParams): void;
    (screen: "Plans", params: { rejectedPlanGone: true }): void;
    (screen: "PlanDetail", params: { planId: string }): void;
  };
};

/**
 * The rejected payment the new one repeats: its Plan, chosen start and
 * invoice (follow-up 294 §3; absent from an API older than 1.3.1).
 */
export type ResendablePayment = {
  planId: string;
  startsOn?: string;
  invoiceData?: InvoiceData | null;
};

// The start the server refuses for a repeat: she picks a new one on the Plan.
const startRefusals = new Set(["start_date_before_booked_class", "start_date_out_of_window"]);

const failure = "No pudimos iniciar un nuevo pago. Inténtalo de nuevo.";

/**
 * «Subir otro comprobante» after a rejection (owner, 2026-11-05: only another
 * receipt for the same Plan). A payment she already started and left open
 * is resumed instead of failing with `purchase_intent_open_exists`.
 * The new payment keeps the rejected one's start date while it is not past
 * (a Plan over a Guest Pass starts after its booked class, FIX-019); when
 * the server refuses that start, the Plan opens so she chooses another.
 */
export function useResendReceipt() {
  const navigation = useNavigation<ResendNavigation>();
  const fetcher = useClientFetcher();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // State updates land after a re-render; a second tap before it must not
  // start a second Purchase Intent.
  const inFlight = useRef(false);

  const resend = async ({ planId, startsOn, invoiceData }: ResendablePayment) => {
    const invoice = invoiceData === undefined ? {} : { invoice: invoiceData };
    if (inFlight.current) return;
    inFlight.current = true;
    setError(null);
    setBusy(true);
    try {
      const keptStart =
        startsOn !== undefined && startsOn >= boliviaCivilDate(new Date()) ? startsOn : undefined;
      const created = await createPurchaseIntent(
        keptStart === undefined ? { planId } : { planId, startsOn: keptStart },
        { headers: { "idempotency-key": randomUUID() } },
        fetcher,
      );
      if (created.status === 201) {
        await rememberOpenPurchase(queryClient, created);
        navigation.navigate("Payment", { purchaseIntentId: created.data.id, ...invoice });
        return;
      }
      const code = problemCode(created.data);
      // The rejected Plan is hidden or no longer sold: she picks another.
      if (code === "plan_not_purchasable") {
        navigation.navigate("Plans", { rejectedPlanGone: true });
        return;
      }
      if (code !== undefined && startRefusals.has(code)) {
        navigation.navigate("PlanDetail", { planId });
        return;
      }
      if (code === "purchase_intent_open_exists") {
        const open = await getCurrentPurchaseIntent(undefined, fetcher);
        if (open.status === 200) {
          await rememberOpenPurchase(queryClient, open);
          navigation.navigate("Payment", { purchaseIntentId: open.data.id, ...invoice });
          return;
        }
      }
      setError(failure);
    } catch {
      setError(failure);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };

  return { busy, error, resend };
}
