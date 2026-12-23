import {
  getGetCurrentPaymentQueryKey,
  getGetCurrentPurchaseIntentQueryKey,
  type PurchaseIntentDto,
  submitPurchaseIntentTransfer,
  useGetCurrentPurchaseIntent,
} from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  colors,
  FormScrollView,
  NoticeRow,
  PrimaryButton,
  QueryFailure,
  Screen,
  ScreenTopBar,
  SectionTitle,
  spacing,
  surfaces,
  TabletColumn,
  TabletColumns,
  usePushNotifications,
  type InvoiceData,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { useBackLabel } from "../ui/back-label";
import { useClientFetcher } from "../client-fetcher";
import { formatCivilDate } from "../home/home-format";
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
  navigate: (screen: "PaymentStatus") => void;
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
  const intent = useGetCurrentPurchaseIntent({
    fetcher,
    query: { refetchOnMount: "always" },
  });
  // Follow-up 294 §3: her saved data and setting, or the rejected payment's
  // choice when she sends another receipt.
  const invoice = usePaymentInvoice(route?.params?.invoice);
  const [invoiceSheet, setInvoiceSheet] = useState(false);
  const [viewing, setViewing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Sent, her purchase is over and the API no longer finds it: the screen
  // keeps drawing it until the result covers it.
  const [sent, setSent] = useState<PurchaseIntentDto | null>(null);
  const intentId = intent.data?.status === 200 ? intent.data.data.id : "";
  // Walkthrough n.º 7 (C10u): the picked photo and how far its upload got.
  const { attach, receipt, remove, rowState, uploading } = useReceiptAttachment({
    onError: setError,
    onStart: () => setError(null),
    upload: (picked, onProgress) => uploadReceipt(picked, intentId, fetcher, undefined, onProgress),
  });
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

  const current = sent ?? (intent.data?.status === 200 ? intent.data.data : null);

  if (current === null && intent.isPending) {
    return (
      <Screen style={styles.screen}>
        {header}
        <PaymentLoading />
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
      if (response.status !== 201) throw new Error("submit_failed");
      setSent(current);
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
          line={`Plan ${current.planName}${startsLine}`}
        />
        {/* 10T: the QR beside the receipt and the invoice. */}
        <TabletColumns
          left={
            <View>
              <SectionTitle>1 · Paga con el QR del estudio</SectionTitle>
              <TransferQrCard fetcher={fetcher} />
            </View>
          }
          right={
            <View>
              <SectionTitle>2 · Sube tu comprobante</SectionTitle>
              <View style={styles.group}>
                <ReceiptRow
                  onAttach={() => void attach()}
                  onOpen={() => setViewing(true)}
                  onRemove={remove}
                  receipt={rowState}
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
              disabled={receipt === null || uploading || invoice.loading}
              label="Enviar comprobante"
              onPress={() => void submit()}
              testID="payment-submit"
            />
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
        uri={receipt?.localUri ?? null}
        visible={viewing}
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
  screen: { gap: spacing.lg },
});
