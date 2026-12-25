import {
  formatDateTime,
  formatListDate,
  formatMoney,
  type PaymentReviewDto,
  useGetPaymentReview,
} from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  BrandToast,
  DetailPanelContext,
  EmphasisCard,
  LoadingState,
  NoticeRow,
  OutlinedButton,
  PrimaryButton,
  QueryFailure,
  ScreenHeader,
  spacing,
  StatePill,
  surfaces,
  Text,
  useInDetailPanel,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { firstName } from "../notifications/review-notices";
import { useStaffFetcher } from "../staff-fetcher";
import { ActionBlock, RowCard } from "../ui/card-pieces";
import { ClippedFormScrollView } from "../ui/foot-column";
import { PlainRow } from "../ui/plain-rows";
import { usePreviousScreenLabel } from "../ui/previous-screen-label";
import { AdministratorApiError, createAdministratorApi } from "./administrator-api";
import { describeSale } from "./administrator-format";
import type { PaymentsNotice } from "./pending-payments-screen";
import { PaymentBreakdown } from "./payment-breakdown";
import type { QueueDecision } from "./payment-queue";
import { PaymentReceiptCard, usePaymentReceipt } from "./payment-receipt-card";
import { decisionRows } from "./review-decision-rows";
import { ReviewColumn } from "./review-pieces";
import { ReviewObserveSheet } from "./review-observe-sheet";
import { ReviewRejectStep } from "./review-reject-step";

export type PaymentDecided = {
  decision: QueueDecision;
  /** The Inicio toast when the queue held only this payment (E-D01b/c). */
  notice: PaymentsNotice;
  payment: PaymentReviewDto;
};

/** The refusals of a decision somebody else took first; repeating it can never work. */
const decidedCodes = new Set([
  "payment_already_observed",
  "payment_confirmation_conflict",
  "payment_not_observable",
  "regularization_not_pending",
]);
const decidedMeanwhile = (code: string | null) => code !== null && decidedCodes.has(code);

/** The title while the payment loads, and the queue's word for it. */
export const reviewLoadingTitle = "Confirmar pago";

/**
 * One payment of Confirmar pago (E-D04, D06*): the header with its place in
 * the queue, the amount, the receipt right under it, the folded breakdown,
 * the facts, and «Confirmar pago» / «Rechazar» in the pinned «pie de acción»
 * (decision 5.5); «Rechazar» turns it into E-D05. A decided payment is
 * read-only, «Pago de Valeria»; a confirmed Plan transfer offers
 * «El dinero no llegó» (E-D06c/d).
 */
export function PaymentReview({
  eyebrow,
  notice = null,
  onDecided,
  paymentId,
}: {
  eyebrow?: string;
  /** The last decision's brief notice, under the header (E-D39). */
  notice?: ReactNode;
  onDecided: (decided: PaymentDecided) => void | Promise<void>;
  paymentId: string;
}) {
  const navigation = useNavigation<{ goBack: () => void }>();
  const inPanel = useInDetailPanel();
  const back = usePreviousScreenLabel();
  const fetcher = useStaffFetcher();
  const queryClient = useQueryClient();
  const api = useMemo(() => createAdministratorApi(fetcher), [fetcher]);
  const review = useGetPaymentReview(paymentId, { fetcher, query: { refetchOnMount: "always" } });
  const loaded = review.data?.status === 200 ? review.data.data : null;
  const receipt = usePaymentReceipt(api, paymentId, loaded?.receiptUrl ?? null);
  const [rejecting, setRejecting] = useState(false);
  const [observing, setObserving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [observed, setObserved] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const regularizing = loaded?.regularizationPending === true;
  const pending = loaded !== null && (loaded.state === "pending" || regularizing);
  const name = loaded === null ? "" : firstName(loaded.clientName) || loaded.clientName;
  const title =
    loaded === null
      ? reviewLoadingTitle
      : !pending
        ? `Pago de ${name}`
        : rejecting
          ? `Rechazar pago de ${name}`
          : `Confirmar pago de ${name}`;
  const header = (
    <>
      {/* Beside the list, «Rechazar» still goes back to the review; the review itself does not. */}
      <DetailPanelContext.Provider value={inPanel && !rejecting}>
        <ScreenHeader
          backLabel={inPanel ? undefined : back}
          eyebrow={pending && !rejecting ? eyebrow : undefined}
          eyebrowTag
          onBack={rejecting ? () => setRejecting(false) : () => navigation.goBack()}
          testID="back-bar-block"
          title={title}
        />
      </DetailPanelContext.Provider>
      {notice}
    </>
  );

  if (review.isPending) {
    return (
      <>
        {header}
        <LoadingState label="Cargando pago" />
      </>
    );
  }
  if (loaded === null) {
    return (
      <>
        {header}
        <QueryFailure label="No pudimos cargar el pago." onRetry={() => void review.refetch()} />
      </>
    );
  }
  const payment = loaded;

  /** Somebody else decided it first: the payment as it stands now, with nothing to repeat. */
  const showDecidedMeanwhile = async () => {
    const latest = await review.refetch();
    const now = latest.data?.status === 200 ? latest.data.data : undefined;
    if (
      now === undefined ||
      (now.state === payment.state &&
        now.regularizationPending === payment.regularizationPending &&
        now.paused === payment.paused)
    ) {
      return;
    }
    setFailure(null);
    setRejecting(false);
    setObserving(false);
    await queryClient.invalidateQueries();
  };

  const decide = async (
    action: () => Promise<unknown>,
    after: (() => void | Promise<void>) | null,
  ) => {
    setSubmitting(true);
    setFailure(null);
    try {
      await action();
      await queryClient.invalidateQueries();
      await after?.();
    } catch (error) {
      setFailure("No pudimos registrar la decisión. Inténtalo de nuevo.");
      if (error instanceof AdministratorApiError && decidedMeanwhile(error.code)) {
        await showDecidedMeanwhile();
      }
    }
    setSubmitting(false);
  };
  const failureRow =
    failure === null ? null : (
      <View accessibilityLabel={failure} accessibilityRole="alert">
        {/* E-D04f: the ruled kit aviso. */}
        <NoticeRow bordered danger message={failure} testID="review-failure-notice" />
      </View>
    );

  if (pending && rejecting) {
    return (
      <>
        {header}
        <ReviewColumn>
          <ReviewRejectStep
            failureRow={failureRow}
            fetcher={fetcher}
            onReject={(reason) =>
              void decide(
                () =>
                  regularizing
                    ? api.rejectRegularization(payment.id, reason)
                    : api.rejectPayment(payment.id, reason),
                () => onDecided({ decision: "rejected", notice: "Pago rechazado", payment }),
              )
            }
            payment={payment}
            submitting={submitting}
          />
        </ReviewColumn>
      </>
    );
  }

  const confirm = () =>
    void decide(
      () => (regularizing ? api.approveRegularization(payment.id) : api.confirmPayment(payment.id)),
      () =>
        onDecided({
          decision: "confirmed",
          notice: regularizing ? "Pago confirmado" : confirmedNotice(payment),
          payment,
        }),
    );
  // Follow-up 331 S1: a confirmed Plan transfer whose money did not arrive.
  const observable =
    payment.state === "confirmed" &&
    payment.method === "transfer" &&
    payment.kind !== "evaluation" &&
    payment.subscriptionId != null &&
    payment.paused !== true;
  const actions = pending ? (
    // Decision 5.5: pinned at the foot on a phone; beside the list the
    // floating bar would cover a pinned panel, so it ends the content.
    <ActionBlock pinned={!inPanel} testID="review-actions">
      <View style={[styles.actions, !inPanel && styles.actionsColumn]}>
        {failureRow}
        <PrimaryButton
          busy={submitting}
          disabled={receipt.data === undefined}
          label="Confirmar pago"
          onPress={confirm}
          testID="review-confirm"
        />
        {/* Decision 10: a destructive action is an outline in Destructivo. */}
        <OutlinedButton
          disabled={submitting}
          label="Rechazar"
          onPress={() => setRejecting(true)}
          testID="review-reject"
          tone="error"
        />
      </View>
    </ActionBlock>
  ) : null;

  return (
    <>
      {header}
      <ReviewColumn>
        <ClippedFormScrollView foot={pending && !inPanel ? "pinned" : "clip"}>
          <PaymentFacts inPanel={inPanel} payment={payment} pending={pending} />
          <PaymentReceiptCard
            clientName={payment.clientName}
            hasReceipt={payment.receipt != null}
            joined={inPanel}
            receipt={receipt}
          />
          {/* E-D04e: a failed receipt has no closing line to share (344u). */}
          <PaymentBreakdown joined={!receipt.isError} payment={payment} />
          <FactRows
            joined={!receipt.isError || (payment.discountCentavos ?? 0) > 0}
            payment={payment}
          />
          {observable ? (
            <ActionBlock>
              {observing ? null : failureRow}
              <OutlinedButton
                label="El dinero no llegó"
                onPress={() => setObserving(true)}
                testID="review-observe"
              />
            </ActionBlock>
          ) : null}
          {inPanel ? actions : null}
        </ClippedFormScrollView>
      </ReviewColumn>
      {inPanel ? null : actions}
      <ReviewObserveSheet
        busy={submitting}
        clientName={payment.clientName}
        failureRow={failureRow}
        onDismiss={() => {
          setObserving(false);
          setFailure(null);
        }}
        onObserve={(reason) =>
          void decide(
            () => api.observePayment(payment.id, reason),
            () => {
              setObserving(false);
              setObserved(true);
            },
          )
        }
        visible={observing}
      />
      {observed ? (
        <BrandToast
          onClose={() => setObserved(false)}
          testID="review-observed-toast"
          title="Esperando nuevo comprobante"
        />
      ) : null}
    </>
  );
}

/** FIX-052 (n.º 47): a Plan that starts later, above all her next Plan, says when. */
function laterStart(payment: PaymentReviewDto): string | null {
  return (payment.state === "pending" || payment.state === "confirmed") &&
    payment.kind !== "evaluation" &&
    payment.startsOn !== undefined &&
    payment.startsOn > boliviaCivilDate(new Date())
    ? formatListDate(payment.startsOn)
    : null;
}

function confirmedNotice(payment: PaymentReviewDto): PaymentsNotice {
  const startsLater = laterStart(payment);
  if (startsLater === null) return "Pago confirmado";
  return payment.nextPlan === true
    ? `Próximo plan programado desde el ${startsLater}`
    : `Plan programado desde el ${startsLater}`;
}

/**
 * E-D04 «Monto a verificar» while it waits, «Monto pagado» once decided
 * (E-D06), no state pill but «Anulado» (E-D06b) and «Esperando nuevo
 * comprobante» (decision 5.3). Beside Pagos, whose total is the hero, it is a
 * block between lines (D02T, rule 19).
 */
function PaymentFacts({
  inPanel,
  payment,
  pending,
}: {
  inPanel: boolean;
  payment: PaymentReviewDto;
  pending: boolean;
}) {
  const tone = inPanel ? "ink" : "onRose";
  const tag =
    payment.state === "voided"
      ? "Anulado"
      : payment.paused === true && !pending
        ? "Esperando nuevo comprobante"
        : null;
  return (
    <AmountHero inPanel={inPanel}>
      <View style={styles.heroTop} testID="review-hero-top">
        <Text style={styles.heroLabel} tone={tone} variant="etiqueta">
          {pending ? "Monto a verificar" : "Monto pagado"}
        </Text>
        {tag === null ? null : (
          <StatePill testID="review-state" tone={inPanel ? "soft" : "onRose"}>
            {tag}
          </StatePill>
        )}
      </View>
      <Text tone={tone} variant="cifra-grande">
        {formatMoney(payment.amountDueCentavos)}
      </Text>
      <Text tone={tone} variant="cuerpo">{`${payment.clientName} · ${describeSale(payment)}`}</Text>
    </AmountHero>
  );
}

/** Board E-D04 (audit E20): the facts as rows with their icon on a rosa 100 disc. */
function FactRows({ joined, payment }: { joined: boolean; payment: PaymentReviewDto }) {
  // FIX-044: whether she asked for an invoice, and in whose name (n.º 24).
  const invoice = payment.invoiceData ?? null;
  const startsLater = laterStart(payment);
  return (
    <RowCard joined={joined} testID="review-facts">
      <PlainRow icon="money" label="Transferencia" />
      <PlainRow icon="clock" label={`Enviado el ${formatDateTime(payment.submittedAt)}`} />
      {decisionRows(payment)}
      {startsLater === null ? null : payment.nextPlan === true ? (
        <PlainRow icon="calendar" label="Próximo plan" value={`Empieza el ${startsLater}`} />
      ) : (
        <PlainRow icon="calendar" label="Empieza" value={startsLater} />
      )}
      {invoice === null ? (
        <PlainRow icon="document" label="Sin factura" value="No la pidió" />
      ) : (
        <PlainRow
          detail={`NIT ${invoice.taxId} · ${invoice.name}`}
          detailWhole
          icon="document"
          label="Factura"
        />
      )}
    </RowCard>
  );
}

function AmountHero({ children, inPanel }: { children: ReactNode; inPanel: boolean }) {
  if (!inPanel) return <EmphasisCard>{children}</EmphasisCard>;
  return (
    <View style={styles.amountCard} testID="review-amount-card">
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { gap: spacing.md },
  // E-D05T: a tablet's 560 column; a phone is narrower than it.
  actionsColumn: { alignSelf: "center", gap: spacing.sm, maxWidth: 560, width: "100%" },
  amountCard: { ...surfaces.card, gap: spacing.smd, paddingVertical: spacing.xlSm },
  heroLabel: { flexShrink: 0 },
  // «Esperando nuevo comprobante» does not fit beside the label on a phone: it goes under it.
  heroTop: {
    alignItems: "center",
    columnGap: spacing.md,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: spacing.xs,
  },
});
