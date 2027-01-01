import {
  attachEvaluationReceipt,
  bookEvaluation,
  bookPaidEvaluation,
  getListEvaluationSlotsQueryKey,
  getListEvaluationsQueryKey,
  type ClientEvaluationDto,
  type EvaluationSlotDto,
} from "@pilates/api-contracts";
import {
  useWideScreen,
  FadeScrollView,
  footerEdges,
  FooterPanel,
  formatBolivianos,
  IconRow,
  IconRowGroup,
  CardDrawing,
  illustrations,
  useCardWords,
  NoticeRow,
  PrimaryButton,
  Screen,
  ScreenTopBar,
  SectionTitle,
  spacing,
  surfaces,
  TabletColumn,
  Text,
  usePushNotifications,
  type InvoiceData,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";
import { useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { problemCode } from "../booking/booking-rejection-copy";
import { useClientFetcher } from "../client-fetcher";
import { PaymentInvoice } from "../payments/payment-invoice";
import { ReceiptRow, receiptStateOf } from "../payments/receipt-row";
import { pickReceipt, type AttachedReceipt } from "../payments/receipt-upload";
import { TransferQrCard } from "../payments/transfer-qr-card";
import { usePaymentInvoice } from "../payments/use-payment-invoice";
import { idempotency, uploadImage } from "../uploads/image-upload";
import { capitalized, clockTime, evaluationDate } from "./evaluation-format";
import { useEvaluationWindow } from "./evaluation-window";

type BookNavigation = {
  goBack: () => void;
  // Back to the one «Evaluación nutricional» (follow-up 264): the new
  // Evaluation shows on top with the toast.
  popTo: (screen: "EvaluationAvailability", params: { confirmed: ClientEvaluationDto }) => void;
};

// C14c2, C14e2 (round 2): the closed refusal names the studio's window (BG-1).
const problemMessage = (body: unknown, cancelWindow: string | null): string => {
  const code =
    typeof body === "object" && body !== null ? (body as { code?: unknown }).code : undefined;
  const problems: Record<string, string> = {
    evaluation_month_used: "Ya tienes una evaluación reservada para ese mes.",
    evaluation_slot_unavailable: "Ese horario ya no está disponible.",
    evaluation_booking_closed:
      cancelWindow === null
        ? "Ese horario ya cerró."
        : `Ese horario ya cerró: se puede reservar hasta ${cancelWindow} antes.`,
    evaluation_slot_not_found: "Ese horario ya no está disponible.",
    evaluation_payment_pending: "Ya tienes un pago de evaluación pendiente.",
    no_eligible_subscription: "Necesitas un plan activo para reservar tu evaluación.",
  };
  return (
    (typeof code === "string" ? problems[code] : undefined) ??
    "No pudimos reservar la evaluación. Inténtalo de nuevo."
  );
};

const receiptFailure = "Reservamos la evaluación, pero no pudimos adjuntar el comprobante.";

export function BookEvaluationScreen({
  route,
}: {
  route: { params: { slot: EvaluationSlotDto } };
}) {
  const { slot } = route.params;
  const navigation = useNavigation<BookNavigation>();
  const wide = useWideScreen();
  const { card, onCard, onText, onWords, words } = useCardWords();
  const fetcher = useClientFetcher();
  const cancelWindow = useEvaluationWindow(fetcher);
  const { offerPermission: offerPushPermission } = usePushNotifications();
  const queryClient = useQueryClient();
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [receipt, setReceipt] = useState<AttachedReceipt | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  // Audit V09-22: the same «Factura» as a Plan's payment.
  const invoice = usePaymentInvoice(undefined);
  // One key per confirmation screen, so a retried tap replays the same booking.
  const idempotencyKey = useRef(randomUUID());
  // The invoice that first tap carried: if its answer was lost, the server
  // knows the booking with it and refuses the key with another one.
  const sentInvoice = useRef<InvoiceData | null>(null);
  // Booked with its receipt still to attach: a new tap only attaches it.
  const [booking, setBooking] = useState<ClientEvaluationDto | null>(null);

  const attach = async () => {
    setMessage(null);
    try {
      // The upload shows the moment the picker returns (test session, item 5).
      const picked = await pickReceipt({ onPicked: () => setUploading(true) });
      if (picked === null) return;
      setUploading(true);
      const imageAssetId = await uploadImage(picked, "transfer_receipt", fetcher);
      setReceipt({ imageAssetId, localUri: picked.uri });
    } catch {
      setMessage("No pudimos subir el comprobante. Inténtalo de nuevo.");
    } finally {
      setUploading(false);
    }
  };

  const book = async () => {
    const options = { headers: { "idempotency-key": idempotencyKey.current } };
    if (slot.included) return bookEvaluation(slot.id, options, fetcher);
    const pay = (invoiceData: InvoiceData | null) =>
      bookPaidEvaluation(slot.id, { invoiceData }, options, fetcher);
    const earlier = sentInvoice.current;
    sentInvoice.current = invoice.payload;
    const response = await pay(invoice.payload);
    if (problemCode(response.data) !== "idempotency_key_reused") return response;
    sentInvoice.current = earlier;
    return pay(earlier);
  };

  const confirm = async () => {
    if (!slot.included && receipt === null) return;
    setSubmitting(true);
    setMessage(null);
    let booked = booking;
    try {
      if (booked === null) {
        const response = await book();
        if (response.status !== 201) {
          setMessage(problemMessage(response.data, cancelWindow));
          return;
        }
        booked = response.data;
        setBooking(booked);
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: getListEvaluationSlotsQueryKey() }),
          queryClient.invalidateQueries({
            queryKey: getListEvaluationsQueryKey({ scope: "upcoming" }),
          }),
        ]);
      }
      if (!slot.included && receipt !== null) {
        const attached = await attachEvaluationReceipt(
          booked.id,
          { imageAssetId: receipt.imageAssetId },
          idempotency(),
          fetcher,
        );
        if (attached.status !== 204) {
          setMessage(receiptFailure);
          return;
        }
      }
      offerPushPermission();
      navigation.popTo("EvaluationAvailability", { confirmed: booked });
    } catch {
      setMessage(
        booked === null ? "No pudimos reservar la evaluación. Inténtalo de nuevo." : receiptFailure,
      );
    } finally {
      setSubmitting(false);
    }
  };

  const shownMessage =
    message ?? (invoice.saveFailed ? "No pudimos guardar tus datos. Inténtalo de nuevo." : null);

  return (
    <Screen edges={footerEdges} style={styles.screen}>
      <ScreenTopBar
        backLabel="Evaluación nutricional"
        fullBleed
        onBack={() => navigation.goBack()}
        tabletWidth={520}
        title="Confirma tu evaluación"
      />
      <FadeScrollView contentContainerStyle={styles.content} style={styles.scroll}>
        {/* 14T: the appointment in a centred 520 pt column. */}
        <TabletColumn gap={spacing.md} phoneGap={spacing.sm} width={520}>
          {/* Redesign C14: the slot as the main card, the hour first, the white plank where the words leave room (rule R06). */}
          <View
            onLayout={onCard}
            style={[styles.hero, wide && styles.heroWide]}
            testID="evaluation-hero"
          >
            <CardDrawing
              card={card}
              foot={spacing.smLg}
              source={illustrations.plankWhite}
              testID="evaluation-hero-figure"
              top={spacing.smLg}
              words={words}
            />
            <View onLayout={onWords} style={styles.heroWords} testID="evaluation-hero-words">
              <Text onTextLayout={onText("day")} tone="onRose" variant="etiqueta">
                {capitalized(evaluationDate(slot.startsAt))}
              </Text>
              <Text
                onTextLayout={onText("hour")}
                style={styles.hour}
                tone="onRose"
                variant="hora-grande"
              >
                {clockTime(slot.startsAt)}
              </Text>
              <Text
                onTextLayout={onText("detail")}
                style={[styles.heroLine, wide && styles.heroLineWide]}
                tone="onRose"
                variant="compacto"
              >
                {`${slot.durationMinutes} minutos · ${slot.nutritionistName} · ${slot.branchName}`}
              </Text>
            </View>
          </View>
          <IconRowGroup style={styles.facts}>
            <IconRow
              height={wide ? 44 : 40}
              icon={slot.included ? "check" : "card"}
              label={
                slot.included
                  ? "Es gratis: no usa clases de tu plan"
                  : `Cuesta ${formatBolivianos(slot.priceCentavos)} · se paga por transferencia`
              }
            />
            {/* C14 (round 2): no reminder row; the studio's window, once known. */}
            {cancelWindow === null ? null : (
              <IconRow
                height={wide ? 44 : 40}
                icon="undo"
                label={`Cancela hasta ${cancelWindow} antes`}
              />
            )}
          </IconRowGroup>
          {slot.included ? null : (
            // C14b: C10's two steps, the studio QR then the receipt (follow-up 262).
            <>
              <View>
                <SectionTitle gap={spacing.sm}>1 · Paga con el QR del estudio</SectionTitle>
                <TransferQrCard fetcher={fetcher} />
              </View>
              <View>
                <SectionTitle gap={spacing.sm}>2 · Sube tu comprobante</SectionTitle>
                <View style={styles.group}>
                  <ReceiptRow
                    onAttach={() => void attach()}
                    onRemove={() => setReceipt(null)}
                    receipt={receiptStateOf(receipt, uploading)}
                    testID="evaluation-receipt"
                  />
                </View>
              </View>
              {booking === null ? <PaymentInvoice invoice={invoice} /> : null}
            </>
          )}
        </TabletColumn>
      </FadeScrollView>
      {/* C14: the button alone on the white footer; off until the receipt is in (C14b). */}
      <FooterPanel look="ruled" testID="evaluation-footer">
        <TabletColumn gap={spacing.md} width={520}>
          {/* R07: over its button, in sight however far she has scrolled. */}
          {shownMessage !== null ? <NoticeRow danger message={shownMessage} /> : null}
          <PrimaryButton
            busy={submitting}
            disabled={!slot.included && (receipt === null || uploading || invoice.loading)}
            label="Confirmar evaluación"
            onPress={() => void confirm()}
          />
        </TabletColumn>
      </FooterPanel>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.sm, paddingBottom: spacing.lg, paddingTop: spacing.xxs },
  facts: { paddingVertical: spacing.xs },
  group: { ...surfaces.card, overflow: "hidden" },
  hero: {
    ...surfaces.emphasis,
    overflow: "hidden",
    paddingHorizontal: spacing.xlSm,
    paddingVertical: spacing.mdLg,
  },
  heroLine: { maxWidth: 210 },
  // 14T.
  heroLineWide: { maxWidth: 320 },
  heroWords: { gap: spacing.xxs },
  heroWide: { paddingHorizontal: 22, paddingVertical: spacing.lg },
  hour: { marginTop: spacing.xxs },
  screen: { gap: spacing.md, paddingBottom: 0 },
  // Down to the footer's line: the screen's gap would cut the content short of it.
  scroll: { marginBottom: -spacing.md },
});
