import {
  getGetCurrentClientSubscriptionQueryKey,
  getGetCurrentPaymentQueryKey,
  regularizePayment,
  useGetCurrentClientSubscription,
} from "@pilates/api-contracts";
import {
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
  Text,
  usePushNotifications,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { useClientFetcher } from "../client-fetcher";
import { pauseInReviewLine } from "../subscription/pause-copy";
import { useBackLabel } from "../ui/back-label";
import { idempotency, uploadImage } from "../uploads/image-upload";
import { PaymentLoading } from "./payment-loading";
import { paymentPermissionCopy } from "./payment-screen";
import { ReceiptFullScreen } from "./receipt-full-screen";
import { ReceiptRow } from "./receipt-row";
import { TransferAmountHero } from "./transfer-amount-hero";
import { TransferQrCard } from "./transfer-qr-card";
import { useReceiptAttachment } from "./use-receipt-attachment";

type RegularizeNavigation = {
  canGoBack: () => boolean;
  goBack: () => void;
  navigate: (screen: "HomeTab", params: { screen: "Home" }) => void;
};

/**
 * Follow-up 331 (C-regulariza-tu-pago, C10b's layout): an observed payment
 * held her Plan, so she pays the same amount again with the studio's QR and
 * sends the new receipt on that same payment.
 */
export function RegularizePaymentScreen() {
  const navigation = useNavigation<RegularizeNavigation>();
  const fetcher = useClientFetcher();
  const queryClient = useQueryClient();
  const { offerPermission: offerPushPermission } = usePushNotifications();
  const view = useGetCurrentClientSubscription({ fetcher, query: { refetchOnMount: "always" } });
  const [viewing, setViewing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { attach, receipt, remove, rowState, uploading } = useReceiptAttachment({
    onError: setError,
    onStart: () => setError(null),
    upload: async (picked, onProgress) => {
      const imageAssetId = await uploadImage(
        picked,
        "transfer_receipt",
        fetcher,
        undefined,
        onProgress,
      );
      onProgress(1);
      return { imageAssetId, localUri: picked.uri };
    },
  });
  const backLabel = useBackLabel();
  const header = (
    <ScreenTopBar
      backLabel={backLabel}
      fullBleed
      onBack={() => navigation.goBack()}
      title="Regulariza tu pago"
    />
  );

  if (view.isPending) {
    return (
      <Screen style={styles.screen}>
        {header}
        <PaymentLoading />
      </Screen>
    );
  }
  const data = view.data?.status === 200 ? view.data.data : undefined;
  const pause = data?.pause;
  if (view.isError || pause === undefined) {
    return (
      <Screen style={styles.screen}>
        {header}
        <QueryFailure
          label="No tienes un pago por regularizar."
          onRetry={() => void view.refetch()}
        />
      </Screen>
    );
  }

  const offReason = uploading
    ? "Espera a que termine de subir"
    : receipt === null
      ? "Adjunta tu comprobante para continuar"
      : undefined;

  const submit = async () => {
    if (receipt === null) return;
    setError(null);
    setSubmitting(true);
    try {
      const response = await regularizePayment(
        pause.paymentId,
        { imageAssetId: receipt.imageAssetId },
        idempotency(),
        fetcher,
      );
      if (response.status !== 200) throw new Error("regularize_failed");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: getGetCurrentClientSubscriptionQueryKey() }),
        queryClient.invalidateQueries({ queryKey: getGetCurrentPaymentQueryKey() }),
      ]);
      // Inicio then says the receipt is in review (C5).
      if (navigation.canGoBack()) navigation.goBack();
      else navigation.navigate("HomeTab", { screen: "Home" });
      offerPushPermission(paymentPermissionCopy);
    } catch {
      setError("No pudimos enviar el comprobante. Inténtalo de nuevo.");
    } finally {
      setSubmitting(false);
    }
  };

  const planName = data?.subscription?.planName;
  const refused =
    pause.regularization === "rejected" && pause.rejectionReason !== undefined
      ? `Tu comprobante fue rechazado: ${pause.rejectionReason}`
      : null;

  return (
    <Screen style={styles.screen}>
      {header}
      <FormScrollView contentContainerStyle={styles.content}>
        <TransferAmountHero
          amountCentavos={pause.amountDueCentavos}
          line={`${planName === undefined ? "" : `Plan ${planName} · `}el mismo monto de tu compra`}
        />
        {pause.regularization === "in_review" ? (
          <NoticeRow icon="clock" message={pauseInReviewLine} testID="regularize-in-review" />
        ) : (
          <>
            {refused === null ? null : <NoticeRow danger message={refused} />}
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
                  </View>
                </View>
              }
            />
            {error === null ? null : <NoticeRow danger message={error} />}
            <View style={styles.footer} testID="regularize-footer">
              <TabletColumn gap={spacing.smd} width={480}>
                {offReason === undefined ? (
                  <Text style={styles.note} variant="secundario">
                    El estudio revisa tu pago y te avisa por la app
                  </Text>
                ) : null}
                <PrimaryButton
                  busy={submitting}
                  disabled={receipt === null || uploading}
                  disabledReason={offReason}
                  label="Enviar comprobante"
                  onPress={() => void submit()}
                  testID="regularize-submit"
                />
              </TabletColumn>
            </View>
          </>
        )}
      </FormScrollView>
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
  // «pie-de-accion»: 2 pt more above the line than the page's gap.
  footer: { marginTop: spacing.xxs },
  note: { textAlign: "center" },
  screen: { gap: spacing.lg },
});
