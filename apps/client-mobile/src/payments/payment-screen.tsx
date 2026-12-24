import {
  formatDeadline,
  getGetCurrentPaymentQueryKey,
  getGetCurrentPurchaseIntentQueryKey,
  type PurchaseIntentDto,
  submitPurchaseIntentTransfer,
  useGetCurrentPayment,
} from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  colors,
  FormScrollView,
  NoticeRow,
  OutlinedButton,
  PrimaryButton,
  QueryFailure,
  Screen,
  ScreenTopBar,
  SectionTitle,
  spacing,
  surfaces,
  TabletColumn,
  TabletColumns,
  useIsOnline,
  usePushNotifications,
  type InvoiceData,
} from "@pilates/mobile-core";
import { useFocusEffect, useIsFocused, useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";
import { useCallback, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import { problemCode } from "../booking/booking-rejection-copy";
import { useBackLabel } from "../ui/back-label";
import { useClientFetcher } from "../client-fetcher";
import { formatCivilDate } from "../home/home-format";
import { ChangePlanSheet, useChangePlan } from "./change-plan";
import { useKeptReceipt } from "./kept-receipt";
import { useOpenPurchase } from "./open-purchase";
import { paymentStandingOf } from "./payment-standing";
import { PurchaseEnded } from "./purchase-ended";
import { uploadReceipt } from "./receipt-upload";
import { InvoiceDataSheet } from "./invoice-data-sheet";
import { InvoiceRow } from "./invoice-row";
import { PaymentLoading } from "./payment-loading";
import { ReceiptFullScreen } from "./receipt-full-screen";
import { usePaymentInvoice } from "./use-payment-invoice";
import { ReceiptRow } from "./receipt-row";
import { TransferAmountHero } from "./transfer-amount-hero";
import { TransferQrCard } from "./transfer-qr-card";
import { useReceiptAttachment } from "./use-receipt-attachment";

/** Another receipt after a rejection keeps that payment's invoice (follow-up 294 §3). */
export type PaymentParams = { purchaseIntentId?: string; invoice?: InvoiceData | null };

type PaymentNavigation = {
  goBack: () => void;
  navigate: {
    (screen: "PaymentStatus"): void;
    (screen: "ProfileTab", params: { screen: "Studio"; initial: false }): void;
  };
  popTo: (screen: "Plans", params?: { purchaseClosed: true }) => void;
  replace: (screen: "PaymentStatus") => void;
};

// C11n (walkthrough n.º 9): the result needs the permission; the booking
// offer's sheet and thirty-day rule, with its own title. Round 2 (OQ-6 a):
// the one client text under it, never a sentence of its own.
export const paymentPermissionCopy = {
  reason: "Te avisamos antes de cada clase y de novedades de tu plan.",
  title: "Te avisamos cuando aprobemos tu pago",
};

export function PaymentScreen({ route }: { route?: { params?: PaymentParams } } = {}) {
  const navigation = useNavigation<PaymentNavigation>();
  const fetcher = useClientFetcher();
  const { offerPermission: offerPushPermission } = usePushNotifications();
  const queryClient = useQueryClient();
  const { over, purchase, query: intent } = useOpenPurchase(fetcher);
  const payment = useGetCurrentPayment({ fetcher, query: { refetchOnMount: "always" } });
  const online = useIsOnline();
  const focused = useIsFocused();
  // Follow-up 294 §3: her saved data and setting, or the rejected payment's
  // choice when she sends another receipt.
  const invoice = usePaymentInvoice(route?.params?.invoice);
  const [invoiceSheet, setInvoiceSheet] = useState(false);
  const [viewing, setViewing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Sent or closed by her, the purchase is over and the API no longer finds
  // it: the screen keeps drawing it until the next one covers it.
  const [finished, setFinished] = useState<{
    photo: string | null;
    purchase: PurchaseIntentDto;
  } | null>(null);
  const current = finished?.purchase ?? purchase;
  const intentId = current?.id ?? "";
  const kept = useKeptReceipt(current?.id);
  // Walkthrough n.º 7 (C10u): the picked photo and how far its upload got.
  const { attach, receipt, remove, rowState, uploading } = useReceiptAttachment({
    onError: setError,
    onStart: () => setError(null),
    upload: async (picked, onProgress) => {
      const keep = kept.start();
      const attached = await uploadReceipt(picked, intentId, fetcher, undefined, onProgress);
      await keep(picked.uri);
      return attached;
    },
  });
  // The photo she chose before leaving this screen, or closing the app.
  const photo = finished === null ? (receipt?.localUri ?? kept.uri) : finished.photo;
  const receiptRow =
    rowState.status === "empty" && photo !== null
      ? ({ localUri: photo, status: "ready" } as const)
      : rowState;
  const change = useChangePlan();
  // Back on it after the result: there is nothing left to send here.
  useFocusEffect(useCallback(() => setFinished(null), []));
  const lastPayment = payment.data?.status === 200 ? payment.data.data : undefined;
  const standing = paymentStandingOf(lastPayment);
  const purchaseId = route?.params?.purchaseIntentId;
  // Its receipt was already sent, from here or from an old notice.
  const alreadySent =
    current === null &&
    over &&
    (standing.kind === "in_review" ||
      (purchaseId !== undefined && lastPayment?.purchaseIntentId === purchaseId));
  useEffect(() => {
    if (alreadySent && focused) navigation.replace("PaymentStatus");
  }, [alreadySent, focused, navigation]);
  const shownError =
    error ?? (invoice.saveFailed ? "No pudimos guardar tus datos. Inténtalo de nuevo." : null);

  const backLabel = useBackLabel();
  const header = (
    <>
      <ScreenTopBar
        backLabel={backLabel}
        fullBleed
        onBack={() => navigation.goBack()}
        title="Pago por transferencia"
      />
    </>
  );

  if (current === null && (intent.isPending || alreadySent || (over && payment.isLoading))) {
    return (
      <Screen style={styles.screen}>
        {header}
        <PaymentLoading />
      </Screen>
    );
  }
  if (current === null && over) {
    return (
      <Screen style={styles.screen}>
        {header}
        <PurchaseEnded
          onChoose={() => navigation.popTo("Plans")}
          onStudio={() => navigation.navigate("ProfileTab", { screen: "Studio", initial: false })}
        />
      </Screen>
    );
  }
  if (current === null) {
    return (
      <Screen style={styles.screen}>
        {header}
        <QueryFailure
          label="No encontramos un pago pendiente."
          onRetry={() => void intent.refetch()}
        />
      </Screen>
    );
  }

  const submit = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const response = await submitPurchaseIntentTransfer(
        current.id,
        { invoiceData: invoice.payload },
        { headers: { "idempotency-key": randomUUID() } },
        fetcher,
      );
      if (response.status !== 201) {
        const code = problemCode(response.data);
        if (code === "purchase_intent_expired" || code === "purchase_intent_not_open") {
          // Over meanwhile: what the API finds now says what to do.
          await queryClient.invalidateQueries({ queryKey: getGetCurrentPaymentQueryKey() });
          await queryClient.invalidateQueries({ queryKey: getGetCurrentPurchaseIntentQueryKey() });
          return;
        }
        throw new Error("submit_failed");
      }
      setFinished({ photo, purchase: current });
      void kept.forget();
      await queryClient.invalidateQueries({ queryKey: getGetCurrentPaymentQueryKey() });
      navigation.navigate("PaymentStatus");
      offerPushPermission(paymentPermissionCopy);
      void queryClient.invalidateQueries({ queryKey: getGetCurrentPurchaseIntentQueryKey() });
    } catch {
      setError("No pudimos enviar el comprobante. Inténtalo de nuevo.");
    } finally {
      setSubmitting(false);
    }
  };

  const startsLine =
    current.startsOn === undefined
      ? ""
      : current.startsOn === boliviaCivilDate(new Date())
        ? " · empieza hoy"
        : ` · empieza el ${formatCivilDate(current.startsOn)}`;

  return (
    <Screen style={styles.screen}>
      {header}
      <FormScrollView contentContainerStyle={styles.content}>
        <TransferAmountHero
          amountCentavos={current.amountDueCentavos}
          deadline={`Envíalo hasta ${formatDeadline(current.expiresAt)}`}
          line={`Plan ${current.planName}${startsLine}`}
        />
        {/* 10T: the QR beside the receipt and the invoice. */}
        <TabletColumns
          stackGap={spacing.md}
          left={
            <View>
              <SectionTitle gap={spacing.sm}>1 · Paga con el QR del estudio</SectionTitle>
              <TransferQrCard fetcher={fetcher} />
            </View>
          }
          right={
            <View>
              <SectionTitle gap={spacing.sm}>2 · Sube tu comprobante</SectionTitle>
              <View style={styles.group}>
                <ReceiptRow
                  note="Falta enviarlo"
                  onAttach={() => void attach()}
                  onOpen={() => setViewing(true)}
                  onRemove={() => {
                    remove();
                    void kept.forget();
                  }}
                  receipt={receiptRow}
                />
                <View style={styles.hairline} />
                <InvoiceRow
                  invoiceData={invoice.choice.data}
                  onEdit={() => setInvoiceSheet(true)}
                  onToggle={() =>
                    invoice.choice.on
                      ? invoice.turnOff()
                      : invoice.choice.data === null
                        ? setInvoiceSheet(true)
                        : invoice.turnOn()
                  }
                  skipped={invoice.skipped}
                  wantsInvoice={invoice.choice.on}
                />
              </View>
            </View>
          }
        />
        {shownError === null ? null : <NoticeRow danger message={shownError} />}
        {/* Redesign C10 and 10T (rule 27): the button ends the form, in a 480 column.
            Round 2 (C10, C10u): no line around it; off, it is just disabled. */}
        <View style={styles.footer} testID="payment-footer">
          <TabletColumn gap={spacing.smd} width={480}>
            <PrimaryButton
              busy={submitting}
              disabled={photo === null || uploading || invoice.loading}
              label="Enviar comprobante"
              onPress={() => void submit()}
              testID="payment-submit"
            />
            {/* After a rejection she only sends another receipt for the same Plan. */}
            {online && standing.kind !== "rejected" ? (
              <OutlinedButton
                disabled={submitting || uploading}
                label="Elegir otro plan"
                onPress={() => change.ask(current)}
                testID="payment-change-plan"
              />
            ) : null}
          </TabletColumn>
        </View>
      </FormScrollView>
      {/* C10y, C10z: her data for this payment, and for the next ones. */}
      {invoiceSheet ? (
        <InvoiceDataSheet
          confirmLabel="Usar en este pago"
          initial={invoice.prefill}
          initialSwitch
          onConfirm={(data, keep) => {
            if (data !== null) invoice.use(data, keep);
            setInvoiceSheet(false);
          }}
          onDismiss={() => setInvoiceSheet(false)}
          requireData
          switchLabel="Guardar para próximos pagos"
          visible
        />
      ) : null}
      {/* C10v (walkthrough n.º 23): the receipt big, to check before sending. */}
      <ReceiptFullScreen
        onChange={() => void attach()}
        onClose={() => setViewing(false)}
        uri={photo}
        visible={viewing}
      />
      <ChangePlanSheet
        change={change}
        busy={invoice.loading}
        hasPhoto={photo !== null}
        onClosed={() => {
          setFinished({ photo, purchase: current });
          navigation.popTo("Plans", { purchaseClosed: true });
        }}
        onSend={() => {
          change.dismiss();
          void submit();
        }}
        onStatus={() => {
          change.dismiss();
          navigation.replace("PaymentStatus");
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.sm, paddingBottom: spacing.lg },
  group: { ...surfaces.card, overflow: "hidden" },
  hairline: { backgroundColor: colors.hairline, height: 1 },
  // «pie-de-accion»: 2 pt more above the line than the page's gap.
  footer: { marginTop: spacing.xxs },
  screen: { gap: spacing.xs },
});
