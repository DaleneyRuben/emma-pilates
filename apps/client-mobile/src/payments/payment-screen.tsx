import {
  getGetCurrentPaymentQueryKey,
  getGetCurrentPurchaseIntentQueryKey,
  submitPurchaseIntentTransfer,
  useGetCurrentPurchaseIntent,
} from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  colors,
  FormScrollView,
  FullScreenImage,
  illustrationAspect,
  illustrations,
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
  Text,
  usePushNotifications,
  type InvoiceData,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";
import { useRef, useState } from "react";
import { Image, Platform, StyleSheet, View } from "react-native";

import { useBackLabel } from "../ui/back-label";
import { useClientFetcher } from "../client-fetcher";
import { formatCivilDate } from "../home/home-format";
import { formatBolivianos } from "../plans/plan-format";
import { pickReceipt, uploadReceipt, type AttachedReceipt } from "./receipt-upload";
import { InvoiceDataSheet } from "./invoice-data-sheet";
import { InvoiceRow } from "./invoice-row";
import { PaymentLoading } from "./payment-loading";
import { usePaymentInvoice } from "./use-payment-invoice";
import { ReceiptRow, receiptStateOf } from "./receipt-row";
import { TransferQrCard } from "./transfer-qr-card";

/** Another receipt after a rejection keeps that payment's invoice (follow-up 294 §3). */
export type PaymentParams = { purchaseIntentId?: string; invoice?: InvoiceData | null };

type PaymentNavigation = {
  goBack: () => void;
  navigate: (screen: "PaymentStatus") => void;
};

// C11n (walkthrough n.º 9): «Te avisaremos apenas esté listo» needs the
// permission; the booking offer's sheet and thirty-day rule, with these words.
const paymentPermissionCopy = {
  reason: "Activa las notificaciones y te escribimos apenas el estudio revise tu comprobante.",
  title: "Te avisamos cuando aprobemos tu pago",
};

const uploadErrorCopy: Record<string, string> = {
  unsupported_media_type: "Elige una imagen JPEG, PNG o WebP.",
  upload_rejected: "No pudimos leer esa imagen. Prueba con otra captura.",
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
  const attaching = useRef(false);
  const [receipt, setReceipt] = useState<AttachedReceipt | null>(null);
  // Walkthrough n.º 7 (C10u): the picked photo and how far its upload got.
  const [upload, setUpload] = useState<
    { localUri: string; progress: number } | { preparing: true } | null
  >(null);
  const uploading = upload !== null;
  const [viewing, setViewing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const offReason = uploading
    ? "Espera a que termine de subir"
    : receipt === null
      ? "Adjunta tu comprobante para continuar"
      : undefined;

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

  if (intent.isPending) {
    return (
      <Screen style={styles.screen}>
        {header}
        <PaymentLoading />
      </Screen>
    );
  }
  if (intent.isError || intent.data.status !== 200) {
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

  const current = intent.data.data;

  const attach = async () => {
    // A second tap while the picker or the upload runs starts nothing.
    if (attaching.current) return;
    attaching.current = true;
    setError(null);
    try {
      // The picker's own photo shows at once and stays the preview: Android
      // re-encodes it for seconds (test session, item 5).
      let localUri = "";
      const picked = await pickReceipt({
        // Back from the picker before its photo arrives (Android copies it).
        onReturned: () => setUpload({ preparing: true }),
        onPicked: (uri) => {
          localUri = uri;
          setUpload({ localUri, progress: 0 });
        },
      });
      if (picked === null) return;
      const preview = localUri || picked.uri;
      const attached = await uploadReceipt(picked, current.id, fetcher, undefined, (progress) =>
        setUpload({ localUri: preview, progress }),
      );
      setReceipt({ ...attached, localUri: preview });
    } catch (failure) {
      if (__DEV__) console.warn("receipt upload failed", failure);
      const code = failure instanceof Error ? failure.message : "";
      setError(uploadErrorCopy[code] ?? "No pudimos subir el comprobante. Inténtalo de nuevo.");
    } finally {
      attaching.current = false;
      setUpload(null);
    }
  };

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
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: getGetCurrentPaymentQueryKey() }),
        queryClient.invalidateQueries({ queryKey: getGetCurrentPurchaseIntentQueryKey() }),
      ]);
      navigation.navigate("PaymentStatus");
      offerPushPermission(paymentPermissionCopy);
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
        {/* Redesign C10: the amount is the screen's main card, the white plank on the right. */}
        <View style={styles.hero} testID="payment-hero">
          <Image
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            resizeMode="contain"
            source={illustrations.plankWhite}
            style={styles.figure}
          />
          <Text tone="onDark" variant="etiqueta">
            Monto exacto a transferir
          </Text>
          <Text tone="onDark" variant="cifra-grande">
            {formatBolivianos(current.amountDueCentavos)}
          </Text>
          <Text style={styles.heroLine} tone="onDark" variant="compacto">
            {`Plan ${current.planName}${startsLine}`}
          </Text>
        </View>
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
                  onRemove={() => setReceipt(null)}
                  receipt={
                    upload !== null
                      ? { ...upload, status: "uploading" }
                      : receiptStateOf(receipt, false)
                  }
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
        {/* Redesign C10 and 10T (rule 27): the line and the button end the form, in a 480 column. */}
        <View style={styles.footer} testID="payment-footer">
          <TabletColumn gap={spacing.smd} width={480}>
            {offReason === undefined ? (
              <Text style={styles.note} variant="secundario">
                El estudio revisa tu pago y te avisa por la app
              </Text>
            ) : null}
            <PrimaryButton
              busy={submitting}
              disabled={receipt === null || uploading || invoice.loading}
              // FIX-089: the reason is the off button's own line, under it.
              disabledReason={offReason}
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
      <FullScreenImage
        footer={
          <OutlinedButton
            label="Cambiar comprobante"
            onPress={() => {
              // iOS presents one modal at a time: the picker waits for the
              // big view to close (review; as the Staff invoice's «Cambiar»).
              setViewing(false);
              setTimeout(() => void attach(), Platform.OS === "ios" ? 400 : 0);
            }}
          />
        }
        framed
        label="Comprobante adjunto"
        note="Revisa que se lean el monto, la fecha y el destinatario."
        onClose={() => setViewing(false)}
        title="Tu comprobante"
        tone="light"
        uri={receipt?.localUri ?? null}
        visible={viewing}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.sm, paddingBottom: spacing.lg },
  figure: {
    bottom: spacing.smLg,
    height: 128 / illustrationAspect.plank,
    opacity: 0.9,
    position: "absolute",
    right: -8,
    width: 128,
  },
  group: { ...surfaces.card, overflow: "hidden" },
  hairline: { backgroundColor: colors.hairline, height: 1, marginHorizontal: spacing.mdLg },
  hero: {
    ...surfaces.emphasis,
    gap: spacing.smd,
    overflow: "hidden",
    paddingBottom: spacing.lg,
    paddingHorizontal: spacing.xlSm,
    paddingTop: spacing.lgXl,
  },
  heroLine: { maxWidth: 214 },
  // «pie-de-accion»: 2 pt more above the line than the page's gap.
  footer: { marginTop: spacing.xxs },
  note: { textAlign: "center" },
  screen: { gap: spacing.lg },
});
