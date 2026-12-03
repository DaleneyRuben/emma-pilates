import {
  useGetPaymentReview,
  formatMoney,
  formatListDate,
  formatDateTime,
} from "@pilates/api-contracts";
import {
  Bone,
  BrandToast,
  ClientFace,
  colors,
  EmphasisCard,
  FormField,
  FormScrollView,
  FullScreenImage,
  boliviaCivilDate,
  LoadingState,
  NoticeRow,
  OutlinedButton,
  PrimaryButton,
  QueryFailure,
  radii,
  Screen,
  spacing,
  surfaces,
  useInDetailPanel,
  Text,
  TextButton,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useMemo, useState } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";

import { bodyScroll, CardLabel, RowCard } from "../ui/card-pieces";
import { BackBar } from "../ui/back-bar";
import { PersonRow } from "../ui/person-row";
import { PlainRow, PlainRowGroup } from "../ui/plain-rows";

import { useStaffFetcher } from "../staff-fetcher";
import { createAdministratorApi } from "./administrator-api";
import { describeSale } from "./administrator-format";
import { PaymentBreakdown } from "./payment-breakdown";
import type { PaymentsNotice } from "./pending-payments-screen";

type ReviewNavigation = {
  goBack: () => void;
  navigate: (screen: "Payments", params: { notice: PaymentsNotice }) => void;
};

const stateLabels = {
  pending: "Pendiente",
  confirmed: "Confirmado",
  rejected: "Rechazado",
  voided: "Anulado",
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
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [decided, setDecided] = useState<PaymentsNotice | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  const header = <BackBar onBack={() => navigation.goBack()} title="Revisar pago" />;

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
  const trimmedReason = reason.trim();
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
      if (inPanel) {
        setDecided(notice);
        setSubmitting(false);
      } else navigation.navigate("Payments", { notice });
    } catch {
      setFailure("No pudimos registrar la decisión. Inténtalo de nuevo.");
      setSubmitting(false);
    }
  };

  const receiptView =
    receiptUri === null ? (
      receipt.isError ? (
        <QueryFailure
          label="No pudimos mostrar el comprobante."
          onRetry={() => void receipt.refetch()}
        />
      ) : payment.receipt ? (
        // E-D04d: the receipt's place in rosa 200 over the loading line.
        <View
          accessibilityLabel="Cargando el comprobante"
          accessibilityRole="progressbar"
          style={styles.receiptLoading}
        >
          <Bone height={120} radius={radii.cell} testID="receipt-bone" width="100%" />
          <Text variant="secundario">Cargando el comprobante…</Text>
        </View>
      ) : (
        <Text variant="secundario">Todavía no hay comprobante.</Text>
      )
    ) : (
      <Pressable
        accessibilityLabel="Ampliar comprobante"
        accessibilityRole="imagebutton"
        onPress={() => setEnlarged(true)}
      >
        <Image
          accessibilityLabel="Comprobante de transferencia"
          resizeMode="contain"
          source={{ uri: receiptUri }}
          style={[styles.receipt, { aspectRatio: receiptRatio }]}
        />
      </Pressable>
    );
  const failureRow =
    failure === null ? null : (
      <View accessibilityLabel={failure} accessibilityRole="alert">
        {/* E-D04f: the ruled kit aviso. */}
        <NoticeRow bordered message={failure} testID="review-failure-notice" />
      </View>
    );

  // S12 «Rechazar» (E-D05): who, the reason she will read, and what happens.
  if (payment.state === "pending" && rejecting) {
    return (
      <Screen style={styles.screen}>
        {header}
        <View style={bodyScroll.clip}>
          <FormScrollView contentContainerStyle={bodyScroll.content}>
            <RowCard>
              <PersonRow
                amount={formatMoney(payment.amountDueCentavos)}
                detail={describeSale(payment)}
                face={
                  <ClientFace
                    fetcher={fetcher}
                    name={payment.clientName}
                    photo={payment.clientPhoto}
                    size={36}
                  />
                }
                name={payment.clientName}
              />
            </RowCard>
            <View style={styles.formCard}>
              <FormField
                label="Motivo del rechazo"
                multiline
                onChangeText={setReason}
                hint="Ej.: El monto no coincide con la transferencia recibida."
                style={styles.reasonInput}
                testID="review-reject-reason"
                value={reason}
              />
              <Text variant="secundario">
                La clienta verá este mensaje para corregir y volver a enviar.
              </Text>
            </View>
            {/* Board E-D05 (audit E21): the notice keeps its rosa 200 rule. */}
            <NoticeRow
              bordered
              message="El plan no se activa hasta que envíe un comprobante válido."
              testID="review-reject-notice"
            />
            {/* Redesign (rule 27): the actions end the content. */}
            <View style={bodyScroll.end}>
              {failureRow}
              <PrimaryButton
                busy={submitting}
                disabled={trimmedReason === ""}
                label="Confirmar rechazo"
                onPress={() =>
                  void decide(() => api.rejectPayment(payment.id, trimmedReason), "Pago rechazado")
                }
                testID="review-reject-confirm"
                tone="error"
              />
              <TextButton label="Volver" onPress={() => setRejecting(false)} />
            </View>
          </FormScrollView>
        </View>
      </Screen>
    );
  }

  const pending = payment.state === "pending";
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
              {/* Board E-D04 (audit E20): the state on a white capsule, ruled on a white card. */}
              <View
                style={[styles.statePill, inPanel && styles.statePillOnCard]}
                testID="review-state"
              >
                <Text variant="pastilla">{stateLabels[payment.state]}</Text>
              </View>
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
                onPress={() => void decide(() => api.confirmPayment(payment.id), confirmedNotice)}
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
      {decided === null ? null : <BrandToast onClose={() => navigation.goBack()} title={decided} />}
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
  statePill: {
    backgroundColor: colors.card,
    borderRadius: radii.pill,
    justifyContent: "center",
    minHeight: 24,
    paddingHorizontal: spacing.sm,
  },
  // On the white card a rosa 200 rule draws the capsule (small text never sits on 100).
  statePillOnCard: { borderColor: colors.borderSoft, borderWidth: 1 },
  formCard: { ...surfaces.card, gap: spacing.smLg, padding: spacing.lg },
  heroLabel: { flex: 1 },
  heroTop: { alignItems: "center", flexDirection: "row", gap: spacing.md },
  invoiceNote: { textAlign: "center" },
  reasonInput: { minHeight: 96, textAlignVertical: "top" },
  receiptLoading: { gap: spacing.sm },
  receipt: { borderRadius: radii.inset, width: "100%" },
  receiptCard: { ...surfaces.card, gap: spacing.smLg, padding: spacing.lg },
  receiptLabel: { flex: 1 },
  receiptTop: { alignItems: "center", flexDirection: "row", gap: spacing.md },
  screen: { paddingHorizontal: spacing.lg },
});
