import {
  colors,
  Glyph,
  InlineError,
  PrimaryButton,
  spacing,
  Text,
  TextButton,
} from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import type { PaymentStanding } from "../payments/payment-standing";

/** Why Reservar is off on the class detail (follow-up 246, C04c–C04f). */
export type BookingOffReason = "no_plan" | "no_classes" | "in_review" | "rejected";

/** A payment in review or rejected wins over the two Plan cases. */
export function bookingOffReason(standing: PaymentStanding, hasPlan: boolean): BookingOffReason {
  if (standing.kind !== "none") return standing.kind;
  return hasPlan ? "no_classes" : "no_plan";
}

const copy: Record<Exclude<BookingOffReason, "no_plan">, { note: string; action: string }> = {
  no_classes: { note: "No te quedan clases en tu plan.", action: "Comprar un plan" },
  in_review: {
    note: "Tu pago está en revisión. Podrás reservar cuando el estudio lo confirme.",
    action: "Ver estado del pago",
  },
  rejected: { note: "No pudimos confirmar tu pago.", action: "Subir otro comprobante" },
};

/**
 * C04c (follow-up 294 §2): without a Plan she may look at every class, and
 * the detail stops at booking with the lock and the way to buy one.
 */
function NoPlanFooter({ onViewPlans }: { onViewPlans: () => void }) {
  return (
    <>
      <View style={styles.noPlan}>
        <Glyph
          color={colors.text}
          name="lock"
          size={20}
          strokeWidth={1.7}
          testID="session-no-plan-lock"
        />
        <Text variant="titulo-fila">Necesitas un plan activo</Text>
      </View>
      <PrimaryButton label="Ver planes" onPress={onViewPlans} />
    </>
  );
}

export function BookingOffFooter({
  busy,
  error,
  onAction,
  reason,
}: {
  busy: boolean;
  error: string | null;
  onAction: () => void;
  reason: BookingOffReason;
}) {
  if (reason === "no_plan") return <NoPlanFooter onViewPlans={onAction} />;
  return (
    <>
      {/* FIX-089: the reason is the off button's own line, under it. */}
      <PrimaryButton disabled disabledReason={copy[reason].note} label="Reservar esta clase" />
      <TextButton
        label={busy ? "Preparando…" : copy[reason].action}
        onPress={() => {
          if (!busy) onAction();
        }}
      />
      {/* C04f3: a centred group, a 16 pt alert and a 13 pt sentence. */}
      {error === null ? null : (
        <InlineError centered field style={styles.error}>
          {error}
        </InlineError>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  error: { textAlign: "center" },
  noPlan: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "center",
  },
});
