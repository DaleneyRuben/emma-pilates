import {
  closePurchaseIntent,
  formatDeadline,
  getGetCurrentPurchaseIntentQueryKey,
  getListPlansQueryKey,
  type PurchaseIntentDto,
} from "@pilates/api-contracts";
import {
  classCountLabel,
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
import { useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { problemCode } from "../booking/booking-rejection-copy";
import { useClientFetcher } from "../client-fetcher";
import { forgetReceipt } from "./kept-receipt";
import { StartDayQuestion } from "./start-day-question";

type Next = () => Promise<void> | void;
type Step =
  | { failed: boolean; kind: "asking"; leaving?: true; purchase: PurchaseIntentDto }
  | { kind: "sent" };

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
  const next = useRef<Next | null>(null);

  const close = async (purchase: PurchaseIntentDto, onClosed: Next, afterSheet: boolean) => {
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
      if (afterSheet) {
        next.current = onClosed;
        setStep({ failed: false, kind: "asking", leaving: true, purchase });
      } else {
        await onClosed();
        setStep(null);
      }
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
    /** The sheet has left the screen. */
    dismissed: () => {
      const follow = next.current;
      next.current = null;
      if (follow === null) return;
      setStep(null);
      void follow();
    },
    step,
  };
}

/** I2-cerrar, I2-cerrar-foto, I2-detalle-otra and I2-cerrar-enviado. */
export function ChangePlanSheet({
  busy: waiting = false,
  change,
  hasPhoto = false,
  onClosed,
  onSend,
  onStatus,
  other = false,
  startDay,
}: {
  /** What the receipt is sent with is not here yet. */
  busy?: boolean;
  change: ReturnType<typeof useChangePlan>;
  /** She chose the photo and has not sent it. */
  hasPhoto?: boolean;
  /** From another Plan's detail it runs once this sheet is gone: another may follow. */
  onClosed: Next;
  onSend: () => void;
  onStatus: () => void;
  /** From another Plan's detail, which she was about to buy. */
  other?: boolean;
  /** The day she chose now, when her open purchase of this Plan has another. */
  startDay?: string;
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
  const { failed, leaving, purchase } = step;
  const plan = `Tu compra de ${classCountLabel(purchase.classAllowance)}`;
  const warning = hasPhoto
    ? "Tienes una foto sin enviar: si ya pagaste, envíala."
    : "Si ya pagaste, no la cierres: envía tu comprobante.";
  if (startDay !== undefined && purchase.startsOn !== undefined) {
    return (
      <FormSheet
        locked={busy}
        onClose={dismiss}
        onDismissed={change.dismissed}
        testID="change-plan-sheet"
        visible={leaving !== true}
      >
        <StartDayQuestion
          busy={busy}
          chosen={startDay}
          kept={purchase.startsOn}
          onChange={() => void change.close(purchase, onClosed, true)}
          onKeep={onSend}
        />
        {failed ? <CloseFailure message="No pudimos cambiar el día. Inténtalo de nuevo." /> : null}
      </FormSheet>
    );
  }
  return (
    <FormSheet
      locked={busy}
      onClose={dismiss}
      onDismissed={change.dismissed}
      testID="change-plan-sheet"
      visible={leaving !== true}
    >
      <SheetHeading>{other ? "Tienes otra compra abierta" : "¿Elegir otro plan?"}</SheetHeading>
      <Text variant="cuerpo">
        {other
          ? `${plan} sigue abierta hasta ${formatDeadline(purchase.expiresAt)}. Si ya pagaste, envía ese comprobante.`
          : `Cerraremos ${plan.charAt(0).toLowerCase()}${plan.slice(1)}. ${warning}`}
      </Text>
      {other || hasPhoto ? (
        <PrimaryButton
          disabled={busy || waiting}
          label={other ? "Enviar ese comprobante" : "Enviar comprobante"}
          onPress={onSend}
        />
      ) : null}
      <OutlinedButton
        busy={busy}
        label={other ? "Cerrarla y elegir este plan" : "Cerrar y elegir otro plan"}
        onPress={() => void change.close(purchase, onClosed, other)}
        tone="error"
      />
      {failed ? <CloseFailure message="No pudimos cerrar tu compra. Inténtalo de nuevo." /> : null}
    </FormSheet>
  );
}

function CloseFailure({ message }: { message: string }) {
  return (
    <View accessibilityRole="alert" style={styles.failure}>
      <Glyph color={colors.destructivo} name="alert" size={16} strokeWidth={1.7} />
      <Text style={styles.failureText} tone="destructivo" variant="secundario">
        {message}
      </Text>
    </View>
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
