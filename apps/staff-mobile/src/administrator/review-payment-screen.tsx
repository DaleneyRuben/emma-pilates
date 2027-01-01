import { type PaymentReviewDto, useListPendingPayments } from "@pilates/api-contracts";
import {
  BrandToast,
  ScreenHeader,
  Screen,
  spacing,
  useInDetailPanel,
  useTransientNotice,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useState } from "react";
import { StyleSheet } from "react-native";

import type { ReviewPaymentParams } from "../navigation/staff-route-params";
import { useStaffFetcher } from "../staff-fetcher";
import { ClippedFormScrollView } from "../ui/foot-column";
import { usePreviousScreenLabel } from "../ui/previous-screen-label";
import { ReviewColumn, useColumnWidth } from "../ui/review-column";
import { PaymentInvoiceStep } from "./payment-invoice-step";
import {
  decidedToast,
  mergeQueue,
  nextInQueue,
  type QueueDecision,
  queueDoneToast,
  queueEyebrow,
} from "./payment-queue";
import { type PaymentDecided, PaymentReview } from "./payment-review";
import type { PaymentsNotice } from "./pending-payments-screen";

type ReviewNavigation = {
  getState: () => { routes: readonly { name: string }[] } | undefined;
  goBack: () => void;
  navigate: {
    (screen: "Payments", params: { notice: PaymentsNotice }): void;
    (screen: "Invoice", params: { paymentId: string }): void;
  };
  popTo: (screen: "PendingPayments", params: { done: string }) => void;
  replace: (screen: "PendingPayments", params: { done: string }) => void;
  setParams: (params: Partial<ReviewPaymentParams>) => void;
};

const briefMilliseconds = 4000;

/**
 * Confirmar pago as a queue (decision 5.1, E-D04, E-D39, E-D39a, E-D40):
 * the pending payments in Pagos' order, «N de M por confirmar». Deciding one
 * opens the next in place with a brief notice; one that asked for an invoice
 * first offers «Subir factura ahora» (E-D40). At the end she lands on Pagos,
 * all clear, or on Inicio when the queue held only that payment (E-D01b/c).
 * Beside Pagos on a tablet, `onQueueMove` / `onQueueEnd` move the panel.
 */
export function ReviewPaymentScreen({
  onQueueEnd,
  onQueueMove,
  revision = 0,
  route,
}: {
  onQueueEnd?: (title: string) => void;
  onQueueMove?: (paymentId: string) => void;
  /** Changes when the same payment is chosen again, to start it over. */
  revision?: number;
  route: { params: ReviewPaymentParams };
}) {
  const navigation = useNavigation<ReviewNavigation>();
  const columnWidth = useColumnWidth();
  const inPanel = useInDetailPanel() && onQueueMove !== undefined;
  const back = usePreviousScreenLabel();
  const fetcher = useStaffFetcher();
  const pending = useListPendingPayments({ fetcher });
  const paymentId = route.params.paymentId;
  const [order, setOrder] = useState<readonly string[]>([]);
  const listed = pending.data?.status === 200 ? pending.data.data.map((item) => item.id) : [];
  const merged = mergeQueue(order, listed);
  // The queue's order follows the list as it loads (React's «adjust state while rendering»).
  if (merged !== order) setOrder(merged);
  const [tally, setTally] = useState<Record<QueueDecision, number>>({ confirmed: 0, rejected: 0 });
  const [invoiceFor, setInvoiceFor] = useState<{
    go: () => void;
    payment: PaymentReviewDto;
  } | null>(null);
  const [brief, setBrief] = useState<string | undefined>();
  const toast = useTransientNotice(brief, briefMilliseconds, () => setBrief(undefined));

  const end = (decided: PaymentDecided, counted: Record<QueueDecision, number>) => {
    const single = counted.confirmed + counted.rejected === 1;
    const title = single
      ? decidedToast(decided.decision, decided.payment.clientName)
      : queueDoneToast(counted);
    if (inPanel) return onQueueEnd?.(title);
    if (single) return navigation.navigate("Payments", { notice: decided.notice });
    const fromPagos = navigation.getState()?.routes.some((r) => r.name === "PendingPayments");
    if (fromPagos === true) navigation.popTo("PendingPayments", { done: title });
    else navigation.replace("PendingPayments", { done: title });
  };

  const onDecided = async (decided: PaymentDecided) => {
    const fresh = await pending.refetch();
    const ids = fresh.data?.status === 200 ? fresh.data.data.map((item) => item.id) : [];
    const queue = mergeQueue(mergeQueue(order, [decided.payment.id]), ids);
    setOrder(queue);
    const counted = { ...tally, [decided.decision]: tally[decided.decision] + 1 };
    setTally(counted);
    const next = nextInQueue(queue, decided.payment.id, ids);
    const go = () => {
      setInvoiceFor(null);
      if (next === null) return end(decided, counted);
      setBrief(decidedToast(decided.decision, decided.payment.clientName));
      if (inPanel) onQueueMove?.(next);
      else navigation.setParams({ paymentId: next });
    };
    if (decided.decision === "confirmed" && decided.payment.invoiceData != null) {
      setInvoiceFor({ go, payment: decided.payment });
    } else go();
  };

  if (invoiceFor !== null) {
    const { go, payment } = invoiceFor;
    return (
      <Screen style={styles.screen}>
        <ScreenHeader
          backLabel={back}
          onBack={go}
          tabletWidth={columnWidth}
          testID="back-bar-block"
        />
        <ReviewColumn>
          <ClippedFormScrollView>
            <PaymentInvoiceStep
              onLater={go}
              onUpload={() => {
                go();
                navigation.navigate("Invoice", { paymentId: payment.id });
              }}
              payment={payment}
            />
          </ClippedFormScrollView>
        </ReviewColumn>
      </Screen>
    );
  }
  const notice =
    toast === null ? null : (
      <BrandToast
        brief
        // E-D39, E-D39T: under the header, so it never covers the actions.
        inline
        testID="review-decided-notice"
        title={toast}
      />
    );
  return (
    <Screen style={styles.screen}>
      <PaymentReview
        eyebrow={queueEyebrow(merged, paymentId)}
        key={`${paymentId}-${revision}`}
        notice={notice}
        onDecided={onDecided}
        paymentId={paymentId}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({ screen: { paddingHorizontal: spacing.lg } });
