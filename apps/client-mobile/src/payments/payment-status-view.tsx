import {
  colors,
  joinedCard,
  PrimaryButton,
  spacing,
  StatusLayout,
  surfaces,
  Text,
  TextButton,
  type GlyphName,
} from "@pilates/mobile-core";
import { Fragment, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { formatCivilDate } from "../home/home-format";
import { bookingOpensLine } from "../home/plan-to-start-card";
import { formatBolivianos } from "../plans/plan-format";

export type PaymentStatusState = "pending" | "confirmed" | "rejected";

type StatusPayment = {
  amountDueCentavos: number;
  classAllowance: number;
  planName: string;
  rejectionReason?: string | null;
};

function Facts({
  joined = true,
  rows,
}: {
  /** Right under the note, whose closing line is theirs too (344u, C11). */
  joined?: boolean;
  rows: readonly [string, string][];
}) {
  return (
    <View style={[styles.facts, joined && styles.joined]} testID="payment-status-facts">
      {rows.map(([label, value], index) => (
        <Fragment key={label}>
          {index === 0 ? null : <View style={styles.hairline} />}
          <View style={styles.row}>
            <Text style={styles.label} variant="compacto">
              {label}
            </Text>
            <Text style={styles.value} variant="compacto-600">
              {value}
            </Text>
          </View>
        </Fragment>
      ))}
    </View>
  );
}

/** The staff reason as its own sentence: a full stop when she left none (FIX-090). */
function sentence(text: string | null | undefined): string {
  const trimmed = text?.trim() ?? "";
  if (trimmed === "" || /[.!?…]$/.test(trimmed)) return trimmed;
  return `${trimmed}.`;
}

type Action = { busy?: boolean; label: string; onPress: () => void; testID?: string };

/**
 * 11's three states (walkthrough n.º 15, Rosa Emma C11, C11b, C11c): the band
 * holds the line icon on a white disc and the `titulo-pagina` title; the owner's copy and
 * the Plan's facts share one line between them (344u); the buttons end the page.
 */
function PaymentLayout({
  primaryAction,
  textAction,
  ...layout
}: {
  children: ReactNode;
  error?: string | null;
  icon: GlyphName;
  note?: string;
  primaryAction?: Action;
  textAction?: Action;
  title: string;
}) {
  return (
    <StatusLayout
      {...layout}
      actions={
        <>
          {primaryAction === undefined ? null : <PrimaryButton {...primaryAction} />}
          {textAction === undefined ? null : <TextButton {...textAction} />}
        </>
      }
      testID="payment-status"
    />
  );
}

/** A Plan that starts later: when it starts, and whether she can book in it. */
function laterStartNote(startsOn: string, booking: LaterBooking | null): string {
  const starts = `Tu plan empieza el ${formatCivilDate(startsOn)}.`;
  if (booking === null) return starts;
  return booking.open
    ? `${starts} Ya puedes reservar tu primera clase.`
    : `${starts} ${bookingOpensLine(booking.opensOn)}`;
}

/** `opensOn` is null while the studio has not opened booking. */
type LaterBooking = { open: boolean; opensOn: string | null };

export function PaymentStatusView({
  booking = null,
  busy = false,
  endsOn,
  error,
  onHome,
  onPrimary,
  payment,
  startsOn,
  state,
}: {
  /** Her first classes, in a Plan that starts later; null while another one books. */
  booking?: LaterBooking | null;
  busy?: boolean;
  /** The active Plan's end, once confirmed. */
  endsOn?: string;
  /** Why sending another receipt could not start. */
  error?: string | null;
  onHome: () => void;
  /** «Reservar una clase» once confirmed; «Subir otro comprobante» once rejected. */
  onPrimary?: () => void;
  payment: StatusPayment;
  /** Tester C2: a confirmed Plan that starts after today (a renewal paid ahead). */
  startsOn?: string;
  state: PaymentStatusState;
}) {
  const amount = formatBolivianos(payment.amountDueCentavos);
  // Round 2 (principle §1.3): a finished flow says «Listo»; the other
  // results lead on with «Ir al inicio» under their own next step.
  const home = { label: "Ir al inicio", onPress: onHome, testID: "payment-status-home" };

  if (state === "confirmed") {
    // Owner, 2026-12-23: only «Listo» while there is no class she can book.
    const waits = booking !== null && !booking.open;
    return (
      <PaymentLayout
        error={error}
        icon="check"
        note={
          startsOn === undefined ? "Tu plan ya está activo." : laterStartNote(startsOn, booking)
        }
        primaryAction={
          waits
            ? { ...home, label: "Listo" }
            : onPrimary === undefined
              ? undefined
              : { label: "Reservar una clase", onPress: onPrimary }
        }
        textAction={waits ? undefined : home}
        title="¡Pago confirmado!"
      >
        <Facts
          rows={
            endsOn === undefined
              ? [["Plan", payment.planName]]
              : [
                  ["Plan", payment.planName],
                  ["Vence", formatCivilDate(endsOn)],
                ]
          }
        />
      </PaymentLayout>
    );
  }

  if (state === "rejected") {
    const reason = sentence(payment.rejectionReason);
    return (
      <PaymentLayout
        error={error}
        icon="alert"
        // Round 2 (C11c): the reason alone; C11c2 draws no line without one.
        note={reason === "" ? undefined : reason}
        primaryAction={
          onPrimary === undefined
            ? undefined
            : // E15: the spinner shows with «Preparando…».
              { busy, label: busy ? "Preparando…" : "Subir otro comprobante", onPress: onPrimary }
        }
        textAction={home}
        title="No pudimos confirmar tu pago"
      >
        <Facts
          joined={reason !== ""}
          rows={[
            ["Plan", payment.planName],
            ["Monto esperado", amount],
          ]}
        />
      </PaymentLayout>
    );
  }

  return (
    <PaymentLayout
      error={error}
      icon="hourglass"
      note="Suele tomar unos minutos en horario de atención."
      primaryAction={{ ...home, label: "Listo" }}
      title="Tu pago está en revisión"
    >
      <Facts
        rows={[
          ["Plan", payment.planName],
          ["Monto", amount],
        ]}
      />
    </PaymentLayout>
  );
}

const styles = StyleSheet.create({
  facts: { ...surfaces.card, overflow: "hidden" },
  hairline: { backgroundColor: colors.hairline, height: 1 },
  joined: joinedCard(spacing.md),
  label: { flex: 1 },
  // Redesign kit `facts`: key in compacto, value in compacto-600, 12 above and below.
  row: {
    alignItems: "baseline",
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
    paddingVertical: spacing.md,
  },
  value: { flexShrink: 1, textAlign: "right" },
});
