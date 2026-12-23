import {
  closePurchaseIntent,
  formatDeadline,
  getGetCurrentPurchaseIntentQueryKey,
  getListPlansQueryKey,
  type PurchaseIntentDto,
} from "@pilates/api-contracts";
import {
  colors,
  FormSheet,
  Glyph,
  OutlinedButton,
  PrimaryButton,
  SheetHeading,
  spacing,
  Text,
} from "@pilates/mobile-core";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { problemCode } from "../booking/booking-rejection-copy";
import { useClientFetcher } from "../client-fetcher";
import { forgetReceipt } from "./kept-receipt";

type Step = { failed: boolean; kind: "asking"; purchase: PurchaseIntentDto } | { kind: "sent" };

/**
 * «Elegir otro plan» (owner, 2026-12-23): she closes her own open purchase,
 * and keeps her discounted place until its deadline. The sheet's `onClosed` leaves
 * the screen before the app reads that there is no purchase any more, so nothing
 * says «Se terminó el plazo» on the way.
 */
export function useChangePlan() {
  const fetcher = useClientFetcher();
  const queryClient = useQueryClient();
  const [step, setStep] = useState<Step | null>(null);
  const [busy, setBusy] = useState(false);

  const close = async (purchase: PurchaseIntentDto, onClosed: () => Promise<void> | void) => {
    setBusy(true);
    setStep({ failed: false, kind: "asking", purchase });
    try {
      const response = await closePurchaseIntent(purchase.id, undefined, fetcher);
      const status: number = response.status;
      if (status === 409 && problemCode(response.data) === "purchase_intent_not_open") {
        setStep({ kind: "sent" });
        return;
      }
      // Already over by itself: she chooses again just the same.
      if (status !== 204 && status !== 404) throw new Error("close_failed");
      await forgetReceipt();
      await onClosed();
      setStep(null);
      void queryClient.invalidateQueries({ queryKey: getGetCurrentPurchaseIntentQueryKey() });
      void queryClient.invalidateQueries({ queryKey: getListPlansQueryKey() });
    } catch {
      setStep({ failed: true, kind: "asking", purchase });
    } finally {
      setBusy(false);
    }
  };

  return {
    ask: (purchase: PurchaseIntentDto) => setStep({ failed: false, kind: "asking", purchase }),
    busy,
    close,
    dismiss: () => setStep(null),
    step,
  };
}

/** I2-cerrar, I2-cerrar-foto, I2-detalle-otra and I2-cerrar-enviado. */
export function ChangePlanSheet({
  change,
  hasPhoto = false,
  onClosed,
  onSend,
  onStatus,
  other = false,
}: {
  change: ReturnType<typeof useChangePlan>;
  /** She chose the photo and has not sent it. */
  hasPhoto?: boolean;
  onClosed: () => Promise<void> | void;
  onSend: () => void;
  onStatus: () => void;
  /** From another Plan's detail, which she was about to buy. */
  other?: boolean;
}) {
  const { busy, dismiss, step } = change;
  if (step === null) return null;
  if (step.kind === "sent") {
    return (
      <FormSheet onClose={dismiss} testID="change-plan-sheet" visible>
        <SheetHeading>Ya enviaste tu comprobante</SheetHeading>
        <Text variant="cuerpo">
          Esta compra ya no se puede cerrar. Te avisamos apenas el estudio la confirme.
        </Text>
        <PrimaryButton label="Ver estado del pago" onPress={onStatus} />
      </FormSheet>
    );
  }
  const { failed, purchase } = step;
  const plan = `Tu compra de ${purchase.classAllowance} ${purchase.classAllowance === 1 ? "clase" : "clases"}`;
  const warning = hasPhoto
    ? "Tienes una foto sin enviar: si ya pagaste, envíala."
    : "Si ya pagaste, no la cierres: envía tu comprobante.";
  return (
    <FormSheet locked={busy} onClose={dismiss} testID="change-plan-sheet" visible>
      <SheetHeading>{other ? "Tienes otra compra abierta" : "¿Elegir otro plan?"}</SheetHeading>
      <Text variant="cuerpo">
        {other
          ? `${plan} sigue abierta hasta ${formatDeadline(purchase.expiresAt)}. Si ya pagaste, envía ese comprobante.`
          : `Cerraremos ${plan.charAt(0).toLowerCase()}${plan.slice(1)}. ${warning}`}
      </Text>
      {other || hasPhoto ? (
        <PrimaryButton
          disabled={busy}
          label={other ? "Enviar ese comprobante" : "Enviar comprobante"}
          onPress={onSend}
        />
      ) : null}
      <OutlinedButton
        busy={busy}
        label={other ? "Cerrarla y elegir este plan" : "Cerrar y elegir otro plan"}
        onPress={() => void change.close(purchase, onClosed)}
        tone="error"
      />
      {failed ? (
        <View accessibilityRole="alert" style={styles.failure}>
          <Glyph color={colors.destructivo} name="alert" size={16} strokeWidth={1.7} />
          <Text style={styles.failureText} tone="destructivo" variant="secundario">
            No pudimos cerrar tu compra. Inténtalo de nuevo.
          </Text>
        </View>
      ) : null}
    </FormSheet>
  );
}

const styles = StyleSheet.create({
  failure: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.xs,
    justifyContent: "center",
  },
  failureText: { flexShrink: 1 },
});
