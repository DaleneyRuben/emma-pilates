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
  footerEdges,
  FooterPanel,
  formatBolivianos,
  IconRow,
  IconRowGroup,
  illustrationAspect,
  illustrations,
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
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";
import { useRef, useState } from "react";
import { Image, ScrollView, StyleSheet, View } from "react-native";

import { useClientFetcher } from "../client-fetcher";
import { ReceiptRow, receiptStateOf } from "../payments/receipt-row";
import { pickReceipt, type AttachedReceipt } from "../payments/receipt-upload";
import { TransferQrCard } from "../payments/transfer-qr-card";
import { idempotency, uploadImage } from "../uploads/image-upload";
import { clockTime, evaluationDate } from "./evaluation-format";

type BookNavigation = {
  goBack: () => void;
  // Back to the one «Evaluación nutricional» (follow-up 264): the new
  // Evaluation shows on top with the toast.
  popTo: (screen: "EvaluationAvailability", params: { confirmed: ClientEvaluationDto }) => void;
};

const bookingProblems: Record<string, string> = {
  evaluation_month_used: "Ya tienes una evaluación reservada para ese mes.",
  evaluation_slot_unavailable: "Ese horario ya no está disponible. Elige otro.",
  evaluation_booking_closed: "Ese horario ya cerró: se puede reservar hasta 3 horas antes.",
  evaluation_slot_not_found: "Ese horario ya no está disponible. Elige otro.",
  evaluation_payment_pending: "Ya tienes un pago de evaluación pendiente.",
  no_eligible_subscription: "Necesitas un plan activo para reservar tu evaluación.",
};

const problemMessage = (body: unknown): string => {
  const code =
    typeof body === "object" && body !== null ? (body as { code?: unknown }).code : undefined;
  return (
    (typeof code === "string" ? bookingProblems[code] : undefined) ??
    "No pudimos reservar la evaluación. Inténtalo de nuevo."
  );
};

export function BookEvaluationScreen({
  route,
}: {
  route: { params: { slot: EvaluationSlotDto } };
}) {
  const { slot } = route.params;
  const navigation = useNavigation<BookNavigation>();
  const fetcher = useClientFetcher();
  const { offerPermission: offerPushPermission } = usePushNotifications();
  const queryClient = useQueryClient();
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [receipt, setReceipt] = useState<AttachedReceipt | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  // One key per confirmation screen, so a retried tap replays the same booking.
  const idempotencyKey = useRef(randomUUID());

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

  const confirm = async () => {
    if (!slot.included && receipt === null) return;
    setSubmitting(true);
    setMessage(null);
    let booked = false;
    try {
      const book = slot.included ? bookEvaluation : bookPaidEvaluation;
      const response = await book(
        slot.id,
        { headers: { "idempotency-key": idempotencyKey.current } },
        fetcher,
      );
      if (response.status === 201) {
        booked = true;
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: getListEvaluationSlotsQueryKey() }),
          queryClient.invalidateQueries({
            queryKey: getListEvaluationsQueryKey({ scope: "upcoming" }),
          }),
        ]);
      }
      if (response.status === 201 && !slot.included && receipt !== null) {
        const attached = await attachEvaluationReceipt(
          response.data.id,
          { imageAssetId: receipt.imageAssetId },
          idempotency(),
          fetcher,
        );
        if (attached.status !== 204) {
          setMessage("Reservamos la evaluación, pero no pudimos adjuntar el comprobante.");
          return;
        }
      }
      if (response.status === 201) {
        offerPushPermission();
        navigation.popTo("EvaluationAvailability", { confirmed: response.data });
        return;
      }
      setMessage(problemMessage(response.data));
    } catch {
      setMessage(
        booked
          ? "Reservamos la evaluación, pero no pudimos adjuntar el comprobante."
          : "No pudimos reservar la evaluación. Inténtalo de nuevo.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen edges={footerEdges} style={styles.screen}>
      <ScreenTopBar
        backLabel="Evaluación nutricional"
        fullBleed
        onBack={() => navigation.goBack()}
        title="Confirma tu cita"
      />
      <ScrollView contentContainerStyle={styles.content}>
        {/* 14T: the appointment in a centred 520 pt column. */}
        <TabletColumn gap={spacing.md} phoneGap={spacing.sm} width={520}>
          {/* Redesign C14: the slot as the main card, the hour first, the white plank on the right. */}
          <View style={styles.hero} testID="evaluation-hero">
            <Image
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              resizeMode="contain"
              source={illustrations.plankWhite}
              style={styles.figure}
            />
            <Text tone="onDark" variant="etiqueta">
              {capitalized(evaluationDate(slot.startsAt))}
            </Text>
            <Text style={styles.hour} tone="onDark" variant="hora-grande">
              {clockTime(slot.startsAt)}
            </Text>
            <Text style={styles.heroLine} tone="onDark" variant="compacto">
              {`${slot.durationMinutes} minutos · ${slot.nutritionistName} · ${slot.branchName}`}
            </Text>
          </View>
          <IconRowGroup>
            <IconRow
              icon={slot.included ? "check" : "card"}
              label={
                slot.included
                  ? "Es gratis: no usa clases de tu plan"
                  : `Cuesta ${formatBolivianos(slot.priceCentavos)} · se paga por transferencia`
              }
            />
            <IconRow icon="bell" label="Te avisamos un día y una hora antes" />
            <IconRow icon="undo" label="Cancela hasta 3 horas antes" />
          </IconRowGroup>
          {slot.included ? null : (
            // C14b: C10's two steps, the studio QR then the receipt (follow-up 262).
            <>
              <View>
                <SectionTitle>1 · Paga con el QR del estudio</SectionTitle>
                <TransferQrCard amount={formatBolivianos(slot.priceCentavos)} fetcher={fetcher} />
              </View>
              <View>
                <SectionTitle>2 · Sube tu comprobante</SectionTitle>
                <View style={styles.group}>
                  <ReceiptRow
                    onAttach={() => void attach()}
                    onRemove={() => setReceipt(null)}
                    receipt={receiptStateOf(receipt, uploading)}
                    testID="evaluation-receipt"
                  />
                </View>
              </View>
            </>
          )}
          {message !== null ? <NoticeRow danger message={message} /> : null}
        </TabletColumn>
      </ScrollView>
      {/* C14: the button and its line sit on the white footer. */}
      <FooterPanel testID="evaluation-footer">
        <TabletColumn gap={spacing.smd} width={520}>
          {slot.included || receipt === null ? null : (
            <Text style={styles.note} variant="secundario">
              El estudio revisa tu pago y te avisa por la app
            </Text>
          )}
          <PrimaryButton
            busy={submitting}
            disabled={!slot.included && (receipt === null || uploading)}
            // FIX-089: the reason is the off button's own line, under it.
            disabledReason={
              !slot.included && receipt === null
                ? "Adjunta tu comprobante para continuar"
                : undefined
            }
            label="Confirmar evaluación"
            onPress={() => void confirm()}
          />
        </TabletColumn>
      </FooterPanel>
    </Screen>
  );
}

function capitalized(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const styles = StyleSheet.create({
  content: { gap: spacing.sm, paddingBottom: spacing.lg, paddingTop: spacing.xxs },
  figure: {
    height: 112 / illustrationAspect.plank,
    opacity: 0.9,
    position: "absolute",
    right: -14,
    top: spacing.smLg,
    width: 112,
  },
  group: { ...surfaces.card, overflow: "hidden" },
  hero: {
    ...surfaces.emphasis,
    gap: spacing.xxs,
    overflow: "hidden",
    paddingHorizontal: spacing.xlSm,
    paddingVertical: spacing.mdLg,
  },
  heroLine: { maxWidth: 210 },
  hour: { marginTop: spacing.xxs },
  note: { textAlign: "center" },
  screen: { gap: spacing.md, paddingBottom: 0 },
});
