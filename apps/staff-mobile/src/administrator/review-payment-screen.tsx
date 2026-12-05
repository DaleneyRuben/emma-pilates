import {
  useGetPaymentReview,
  formatMoney,
  formatListDate,
  formatDateTime,
} from "@pilates/api-contracts";
import {
  BrandToast,
  colors,
  EmphasisCard,
  FormScrollView,
  FullScreenImage,
  boliviaCivilDate,
  LoadingState,
  NoticeRow,
  OutlinedButton,
  PrimaryButton,
  QueryFailure,
  RemoteImageFrame,
  radii,
  Screen,
  spacing,
  StatePill,
  surfaces,
  useInDetailPanel,
  Text,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { bodyScroll, CardLabel } from "../ui/card-pieces";
import { BackBar } from "../ui/back-bar";
import { PlainRow, PlainRowGroup } from "../ui/plain-rows";

import { useStaffFetcher } from "../staff-fetcher";
import { createAdministratorApi } from "./administrator-api";
import { describeSale } from "./administrator-format";
import { PaymentBreakdown } from "./payment-breakdown";
import { decisionRows } from "./review-decision-rows";
import { ReviewObserveSheet } from "./review-observe-sheet";
import { ReviewRejectStep } from "./review-reject-step";
import type { PaymentsNotice } from "./pending-payments-screen";

type ReviewNavigation = {
  goBack: () => void;
  navigate: (screen: "Payments", params: { notice: PaymentsNotice }) => void;
};

const stateLabels = {
  pending: "Pendiente",
  confirmed: "Confirmado",
  rejected: "Rechazado",
  voided: "Anulada",
} as const;

export function ReviewPaymentScreen({ route }: { route: { params: { paymentId: string } } }) {
  const navigation = useNavigation<ReviewNavigation>();
  const inPanel = useInDetailPanel();
  const fetcher = useStaffFetcher();
  const queryClient = useQueryClient();
  const api = useMemo(() => createAdministratorApi(fetcher), [fetcher]);
  const review = useGetPaymentReview(route.params.paymentId, {
    fetcher,
    query: { refetchOnMount: "always" },
  });
  const receiptUrl = review.data?.status === 200 ? (review.data.data.receiptUrl ?? null) : null;
  const receipt = useQuery({
    queryKey: ["payment-receipt", route.params.paymentId, receiptUrl],
    queryFn: async () => {
      const loaded = await api.loadReceipt(receiptUrl ?? "");
      if (loaded === null) {
        throw new Error("The receipt could not be loaded");
      }
      return loaded;
    },
    enabled: receiptUrl !== null,
  });
  const receiptUri = receipt.data?.uri ?? null;
  const receiptRatio = receipt.data?.aspectRatio ?? 1;
  const [enlarged, setEnlarged] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [observing, setObserving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [decided, setDecided] = useState<PaymentsNotice | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  // Follow-up 331 S5: a voided sale's review is titled for what it is.
  const voided = review.data?.status === 200 && review.data.data.state === "voided";
  const header = (
    <BackBar onBack={() => navigation.goBack()} title={voided ? "Pago anulado" : "Revisar pago"} />
  );

  if (review.isPending) {
    return (
      <Screen style={styles.screen}>
        {header}
        <LoadingState label="Cargando pago" />
      </Screen>
    );
  }
  if (review.isError || review.data.status !== 200) {
    return (
      <Screen style={styles.screen}>
        {header}
        <QueryFailure label="No pudimos cargar el pago." onRetry={() => void review.refetch()} />
      </Screen>
    );
  }

  const payment = review.data.data;
  // FIX-044: whether she asked for an invoice, and in whose name (n.º 24).
  const invoiceData = payment.invoiceData ?? null;
  // FIX-052 (n.º 47): a Plan that starts later, above all her next Plan
  // queued after the current one, says when, like S10's «Empieza» (FIX-050).
  // A rejected or voided sale never starts, and an Evaluation is no Plan.
  const startsLater =
    (payment.state === "pending" || payment.state === "confirmed") &&
    payment.kind !== "evaluation" &&
    payment.startsOn !== undefined &&
    payment.startsOn > boliviaCivilDate(new Date())
      ? formatListDate(payment.startsOn)
      : null;
  const nextPlan = startsLater !== null && payment.nextPlan === true;
  const confirmedNotice: PaymentsNotice =
    startsLater === null
      ? "Pago confirmado"
      : nextPlan
        ? `Plan siguiente programado desde el ${startsLater}`
        : `Plan programado desde el ${startsLater}`;

  const decide = async (decision: () => Promise<unknown>, notice: PaymentsNotice) => {
    setSubmitting(true);
    setFailure(null);
    try {
      await decision();
      await queryClient.invalidateQueries();
      // Review of #437: beside Pagos pendientes the decision stays on the list,
      // its notice on the panel until closed; on a phone it returns to Hoy.
      // Follow-up 331: observing stays on this review, now «En pausa».
      if (inPanel || notice === "Pago observado") {
        setDecided(notice);
        setSubmitting(false);
      } else navigation.navigate("Payments", { notice });
    } catch {
      setFailure("No pudimos registrar la decisión. Inténtalo de nuevo.");
      setSubmitting(false);
    }
  };

  const receiptView = receipt.isError ? (
    <QueryFailure
      label="No pudimos mostrar el comprobante."
      onRetry={() => void receipt.refetch()}
    />
  ) : payment.receipt ? (
    // Follow-up 325: the receipt's 320 pt box from the first frame, the
    // skeleton in it until the photo fades in.
    <Pressable
      accessibilityLabel="Ampliar comprobante"
      accessibilityRole="imagebutton"
      disabled={receiptUri === null}
      onPress={() => setEnlarged(true)}
    >
      <RemoteImageFrame
        accessibilityLabel="Comprobante de transferencia"
        failureLabel="No pudimos mostrar el comprobante."
        height={320}
        onRetry={() => void receipt.refetch()}
        style={styles.receipt}
        testID="receipt-frame"
        uri={receiptUri}
      />
    </Pressable>
  ) : (
    <Text variant="secundario">Todavía no hay comprobante.</Text>
  );
  const failureRow =
    failure === null ? null : (
      <View accessibilityLabel={failure} accessibilityRole="alert">
        {/* E-D04f: the ruled kit aviso. */}
        <NoticeRow bordered message={failure} testID="review-failure-notice" />
      </View>
    );

  // Follow-up 331 S4: a Regularization's receipt is decided like a pending
  // transfer, on its own routes; approving lifts the hold.
  const regularizing = payment.regularizationPending === true;
  if ((payment.state === "pending" || regularizing) && rejecting) {
    return (
      <Screen style={styles.screen}>
        {header}
        <ReviewRejectStep
          failureRow={failureRow}
          fetcher={fetcher}
          onBack={() => setRejecting(false)}
          onReject={(reason) =>
            void decide(
              () =>
                regularizing
                  ? api.rejectRegularization(payment.id, reason)
                  : api.rejectPayment(payment.id, reason),
              "Pago rechazado",
            )
          }
          payment={payment}
          submitting={submitting}
        />
      </Screen>
    );
  }

  const pending = payment.state === "pending" || regularizing;
  // Follow-up 331 S1: a confirmed Plan transfer whose money did not arrive.
  const observable =
    payment.state === "confirmed" &&
    payment.method === "transfer" &&
    payment.kind !== "evaluation" &&
    payment.subscriptionId != null &&
    payment.paused !== true;
  const heroTone = inPanel ? "ink" : "onDark";
  return (
    <Screen style={styles.screen}>
      {header}
      <View style={bodyScroll.clip}>
        <FormScrollView contentContainerStyle={bodyScroll.content}>
          {/* E-D04: the amount is the screen's one 600 hero, its state at the eyebrow's end;
              beside Pagos pendientes, whose total is the hero, it is a white card (D02T, rule 19). */}
          <AmountHero inPanel={inPanel}>
            <View style={styles.heroTop}>
              <Text style={styles.heroLabel} tone={heroTone} variant="etiqueta">
                Monto a verificar
              </Text>
              {/* Board E-D04 (audits E20, SC-07): the state on the white label, ruled on a white card. */}
              <StatePill
                style={inPanel && styles.statePillOnCard}
                testID="review-state"
                tone="white"
              >
                {payment.paused === true ? "En pausa" : stateLabels[payment.state]}
              </StatePill>
            </View>
            <Text tone={heroTone} variant="cifra-grande">
              {formatMoney(payment.amountDueCentavos)}
            </Text>
            <Text
              tone={heroTone}
              variant="cuerpo"
            >{`${payment.clientName} · ${describeSale(payment)}`}</Text>
          </AmountHero>
          <PaymentBreakdown payment={payment} />
          {/* Board E-D04 (audit E20): the facts as rows with their icon on a rosa 100 disc. */}
          <PlainRowGroup testID="review-facts">
            <PlainRow icon="money" label="Transferencia" />
            <PlainRow icon="clock" label={`Enviado el ${formatDateTime(payment.submittedAt)}`} />
            {decisionRows(payment)}
            {startsLater === null ? null : nextPlan ? (
              <PlainRow
                icon="calendar"
                label="Plan siguiente"
                value={`Empieza el ${startsLater}`}
              />
            ) : (
              <PlainRow icon="calendar" label="Empieza" value={startsLater} />
            )}
            {invoiceData === null ? (
              <PlainRow icon="document" label="Sin factura" value="No la pidió" />
            ) : (
              <PlainRow
                detail={`NIT ${invoiceData.taxId} · ${invoiceData.name}`}
                icon="document"
                label="Factura"
              />
            )}
          </PlainRowGroup>
          <View style={styles.receiptCard}>
            <View style={styles.receiptTop}>
              <View style={styles.receiptLabel}>
                <CardLabel>Comprobante</CardLabel>
              </View>
              {receiptUri === null ? null : (
                <Pressable
                  accessibilityLabel="Ampliar"
                  accessibilityRole="button"
                  hitSlop={spacing.md}
                  onPress={() => setEnlarged(true)}
                >
                  <Text variant="enlace">Ampliar</Text>
                </Pressable>
              )}
            </View>
            {receiptView}
          </View>
          {pending ? (
            <View style={bodyScroll.end}>
              {failureRow}
              {invoiceData === null ? null : (
                <Text style={styles.invoiceNote} variant="secundario">
                  Podrás subir la factura cuando confirmes el pago.
                </Text>
              )}
              <PrimaryButton
                busy={submitting}
                disabled={receiptUri === null}
                label="Confirmar pago"
                onPress={() =>
                  void decide(
                    () =>
                      regularizing
                        ? api.approveRegularization(payment.id)
                        : api.confirmPayment(payment.id),
                    regularizing ? "Pago confirmado" : confirmedNotice,
                  )
                }
                testID="review-confirm"
              />
              {/* Decision 10: a destructive action is an outline in Destructivo. */}
              <OutlinedButton
                label="Rechazar"
                onPress={() => setRejecting(true)}
                testID="review-reject"
                tone="error"
              />
            </View>
          ) : observable ? (
            <View style={bodyScroll.end}>
              {failureRow}
              <OutlinedButton
                label="Observar pago"
                onPress={() => setObserving(true)}
                testID="review-observe"
              />
              <Text style={styles.invoiceNote} variant="secundario">
                Si el dinero no llegó, el plan queda en pausa hasta que la clienta lo regularice.
              </Text>
            </View>
          ) : null}
        </FormScrollView>
      </View>
      <FullScreenImage
        aspectRatio={receiptRatio}
        label="Comprobante ampliado"
        onClose={() => setEnlarged(false)}
        uri={receiptUri}
        visible={enlarged}
      />
      <ReviewObserveSheet
        busy={submitting}
        clientName={payment.clientName}
        onDismiss={() => setObserving(false)}
        onObserve={(reason) =>
          void decide(async () => {
            await api.observePayment(payment.id, reason);
            setObserving(false);
          }, "Pago observado")
        }
        visible={observing}
      />
      {decided === null ? null : (
        <BrandToast
          onClose={() => (decided === "Pago observado" ? setDecided(null) : navigation.goBack())}
          title={decided}
        />
      )}
    </Screen>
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
  amountCard: { ...surfaces.card, gap: spacing.smd, padding: spacing.xlSm },
  // On the white card a rosa 200 rule draws the label (small text never sits on 100).
  statePillOnCard: { borderColor: colors.borderSoft, borderWidth: 1 },
  formCard: { ...surfaces.card, gap: spacing.smLg, padding: spacing.lg },
  heroLabel: { flex: 1 },
  heroTop: { alignItems: "center", flexDirection: "row", gap: spacing.md },
  invoiceNote: { textAlign: "center" },
  reasonInput: { minHeight: 96, textAlignVertical: "top" },
  // Follow-up 325 (E-D04): the receipt's 320 pt box, crema with a rosa 200 rule.
  receipt: {
    backgroundColor: colors.surface,
    borderColor: colors.borderSoft,
    borderRadius: radii.cell,
    borderWidth: 1,
  },
  receiptCard: { ...surfaces.card, gap: spacing.smLg, padding: spacing.lg },
  receiptLabel: { flex: 1 },
  receiptTop: { alignItems: "center", flexDirection: "row", gap: spacing.md },
  screen: { paddingHorizontal: spacing.lg },
});
