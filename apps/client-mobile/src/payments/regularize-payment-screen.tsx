import {
  getGetCurrentClientSubscriptionQueryKey,
  getGetCurrentPaymentQueryKey,
  regularizePayment,
  useGetCurrentClientSubscription,
} from "@pilates/api-contracts";
import {
  NoticeRow,
  QueryFailure,
  Screen,
  ScreenTopBar,
  TabletColumn,
  spacing,
  usePushNotifications,
} from "@pilates/mobile-core";
import { useNavigation, useRoute, type RouteProp } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { useClientFetcher } from "../client-fetcher";
import { pauseInReviewLine } from "../subscription/pause-copy";
import { useBackLabel } from "../ui/back-label";
import { idempotency, uploadImage } from "../uploads/image-upload";
import { PaymentAction } from "./payment-action";
import { PaymentLoading } from "./payment-loading";
import { PaymentAmount, PaymentPage, usePaymentLayout } from "./payment-page";
import { PaymentQrLayer, usePaymentQr } from "./payment-qr";
import { PaymentReceiptLayer } from "./payment-receipt";
import { paymentPermissionCopy } from "./payment-screen";
import { paymentToRegularize } from "./payment-to-regularize";
import { ReceiptFullScreen } from "./receipt-full-screen";
import { stoppable, useReceiptAttachment } from "./use-receipt-attachment";

type RegularizeNavigation = {
  canGoBack: () => boolean;
  goBack: () => void;
  navigate: (screen: "HomeTab", params: { screen: "Home" }) => void;
};

type RegularizeRoute = RouteProp<
  { RegularizePayment: { paymentId?: string } | undefined },
  "RegularizePayment"
>;

/**
 * Follow-up 331 (C-regulariza-tu-pago; Pago's layers since 362): an observed payment
 * held her Plan, so she pays the same amount again with the studio's QR and
 * sends the new receipt on that same payment. A notice names its payment, which
 * may be the one of her next Plan or of a Plan already over.
 */
export function RegularizePaymentScreen() {
  const navigation = useNavigation<RegularizeNavigation>();
  const { params } = useRoute<RegularizeRoute>();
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
    upload: async (picked, onProgress, stopped) => {
      const imageAssetId = await uploadImage(
        picked,
        "transfer_receipt",
        stoppable(fetcher, stopped),
        undefined,
        onProgress,
      );
      onProgress(1);
      return { imageAssetId, localUri: picked.uri };
    },
  });
  const layout = usePaymentLayout();
  const pause =
    view.data?.status === 200 ? paymentToRegularize(view.data.data, params?.paymentId) : undefined;
  const qr = usePaymentQr(fetcher, pause?.paymentId ?? "");
  const backLabel = useBackLabel();
  const header = (
    <ScreenTopBar
      backLabel={backLabel}
      fullBleed
      onBack={() => navigation.goBack()}
      // The notice alone is a centred column.
      tabletWidth={!view.isError && pause === undefined ? 480 : undefined}
      title="Regulariza tu pago"
    />
  );

  if (view.isPending) {
    return <PaymentLoading onBack={() => navigation.goBack()} title="Regulariza tu pago" />;
  }
  if (view.isError || pause === undefined) {
    return (
      <Screen style={styles.screen}>
        {header}
        {view.isError ? (
          <QueryFailure label="No pudimos cargar tu pago." onRetry={() => void view.refetch()} />
        ) : (
          // Nothing went wrong: her payment is up to date.
          <TabletColumn width={480}>
            <NoticeRow icon="info" message="No tienes un pago por regularizar." />
          </TabletColumn>
        )}
      </Screen>
    );
  }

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

  const refused =
    pause.regularization === "rejected" && pause.rejectionReason !== undefined
      ? `Tu comprobante fue rechazado: ${pause.rejectionReason}`
      : null;

  const amount = (
    <PaymentAmount
      amountCentavos={pause.amountDueCentavos}
      extra="el mismo monto de tu compra"
      layout={layout}
      planName={pause.planName}
      refused={refused}
      title="Regulariza tu pago"
    />
  );
  const back = () => navigation.goBack();
  if (pause.regularization === "in_review") {
    return <PaymentPage amount={amount} layout={layout} onBack={back} review={pauseInReviewLine} />;
  }
  return (
    <PaymentPage
      action={
        <View style={styles.action}>
          <PaymentAction
            error={error}
            hasPhoto={receipt !== null}
            onChoose={() => void attach()}
            onSend={() => void submit()}
            qr={qr}
            sending={submitting}
            uploading={uploading}
          />
        </View>
      }
      amount={amount}
      layout={layout}
      notice={
        <ReceiptFullScreen
          onChange={() => void attach()}
          onClose={() => setViewing(false)}
          uri={receipt?.localUri ?? null}
          visible={viewing}
        />
      }
      onBack={back}
      qr={<PaymentQrLayer amountCentavos={pause.amountDueCentavos} layout={layout} qr={qr} />}
      receipt={
        <PaymentReceiptLayer
          layout={layout}
          onAttach={() => void attach()}
          onOpen={() => setViewing(true)}
          onRemove={remove}
          receipt={rowState}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  // No invoice over the button here.
  action: { paddingBottom: 14, paddingTop: 4 },
  screen: { gap: spacing.xs },
});
