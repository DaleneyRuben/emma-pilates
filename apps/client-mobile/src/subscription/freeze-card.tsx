import { withdrawFreeze, type ClientFreezeDto } from "@pilates/api-contracts";
import {
  addCivilDays,
  Chevron,
  colors,
  ConfirmationSheet,
  Glyph,
  InlineError,
  radii,
  spacing,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { useClientFetcher } from "../client-fetcher";
import { dayMonth, freezeRange, freezeSummary } from "./freeze-window";

type CardState = "requested" | "approved" | "running" | "refused";

const pills: Record<CardState, { label: string }> = {
  requested: { label: "En revisión" },
  approved: { label: "Aprobado" },
  running: { label: "Congelado" },
  refused: { label: "No aprobado" },
};

/**
 * Which card a Freeze shows today: none once an approved Freeze is over or
 * after she withdrew it (Mi plan then offers Congelar plan again).
 */
export function freezeCardState(freeze: ClientFreezeDto, today: string): CardState | null {
  if (freeze.state === "requested") return "requested";
  if (freeze.state === "refused") return "refused";
  if (freeze.state !== "approved") return null;
  if (today < freeze.startsOn) return "approved";
  return today <= freeze.endsOn ? "running" : null;
}

/**
 * Walkthrough findings 51 and 53 (follow-up 259 A, Rosa Emma C12c–f): the
 * Freeze as a white card with its icon on a 50 disc, with its state, dates, days and plan end, instead of a loose line.
 * A request in review can be withdrawn (owner, 2026-11-08).
 */
export function FreezeCard({
  freeze,
  onWithdrawn,
  planEndsOn,
  state,
}: {
  freeze: ClientFreezeDto;
  /** After a withdrawal (`true`), or when the request was decided first. */
  /** E14: a 409's sentence goes up with it, since the card may go away on reload. */
  onWithdrawn: (withdrawn: boolean, notice?: string) => void;
  /** The plan's stored end: already moved once a Freeze is approved. */
  planEndsOn: string;
  state: CardState;
}) {
  const fetcher = useClientFetcher();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const summary = freezeSummary(planEndsOn, freeze.startsOn, freeze.endsOn);
  const range = freezeRange(freeze.startsOn, freeze.endsOn);
  const pill = pills[state];

  const withdraw = async () => {
    setBusy(true);
    setError(null);
    try {
      const response = await withdrawFreeze(freeze.id, undefined, fetcher);
      setConfirming(false);
      if (response.status === 200) {
        onWithdrawn(true);
        return;
      }
      const code = (response.data as { code?: unknown } | null)?.code;
      if (response.status === 409) {
        // Decided, or withdrawn on another phone: show how it stands now.
        const notice =
          code === "freeze_already_decided"
            ? "La administración ya decidió tu solicitud. Mira cómo quedó."
            : "Esta solicitud ya no está en revisión.";
        setError(notice);
        onWithdrawn(false, notice);
      } else {
        setError("No pudimos retirar la solicitud. Inténtalo de nuevo.");
      }
    } catch {
      setConfirming(false);
      setError("No pudimos retirar la solicitud. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  };

  const content = {
    requested: {
      title: range,
      rows: [
        ["Días", summary.days],
        ["Tu plan vencería el", summary.newEnd],
      ],
      note: "Te avisamos cuando la administración responda.",
      line: "te avisamos cuando respondan",
    },
    approved: {
      title:
        freeze.startsOn === freeze.endsOn
          ? `Congelado el ${dayMonth(freeze.startsOn)}`
          : `Congelado d${range.slice(1)}`,
      rows: [
        ["Días", summary.days],
        ["Ahora vence el", dayMonth(planEndsOn)],
      ],
      note: "Esos días no puedes reservar. Tus reservas de esos días se cancelaron y las clases volvieron a tu plan.",
      line: "esos días no puedes reservar",
    },
    running: {
      title: `Congelado hasta el ${dayMonth(freeze.endsOn)}`,
      rows: [
        ["Vuelves a reservar", dayMonth(addCivilDays(freeze.endsOn, 1))],
        ["Ahora vence el", dayMonth(planEndsOn)],
      ],
      note: "Tus clases y tus días quedan guardados mientras tanto.",
      line: `vuelves a reservar el ${dayMonth(addCivilDays(freeze.endsOn, 1))}`,
    },
    refused: {
      title: range,
      rows: [["Días", summary.days]],
      note: "La administración no aprobó este congelamiento. Tu plan sigue igual y puedes pedir otro.",
      line: "puedes pedir otro",
    },
  }[state];

  return (
    <View style={styles.block}>
      {/* FIX-082 (Mi plan option A): one row; its detail opens on tap. */}
      <View style={styles.card} testID="freeze-card">
        <Pressable
          accessibilityLabel={`${content.title}. ${pill.label} · ${content.line}`}
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          onPress={() => setOpen((shown) => !shown)}
          style={({ pressed }) => [styles.summary, pressed && styles.pressed]}
        >
          <View style={styles.disc}>
            <Glyph color={colors.text} name="sun" size={18} strokeWidth={1.7} />
          </View>
          <View style={styles.summaryBody}>
            <Text variant="titulo-fila">{content.title}</Text>
            <Text variant="secundario">{`${pill.label} · ${content.line}`}</Text>
          </View>
          <Chevron direction={open ? "up" : "right"} size={18} strokeWidth={1.7} tone="muted" />
        </Pressable>
        {open ? (
          <View style={styles.detail}>
            {content.rows.map(([label, value]) => (
              <View key={label} style={[styles.row, styles.rowRule]}>
                <Text style={styles.rowLabel} variant="cuerpo">
                  {label}
                </Text>
                <Text style={styles.rowValue} variant="titulo-fila">
                  {value}
                </Text>
              </View>
            ))}
            <Text style={styles.detailNote} variant="secundario">
              {content.note}
            </Text>
          </View>
        ) : null}
      </View>
      {/* Owner 2026-11-08: a discreet link under the card, not a button;
          Rosa Emma C12c sets it on a white capsule. */}
      {state === "requested" ? (
        <Pressable
          accessibilityRole="button"
          hitSlop={spacing.md}
          onPress={() => setConfirming(true)}
          style={styles.withdraw}
        >
          <Text variant="enlace">Retirar solicitud</Text>
        </Pressable>
      ) : null}
      {error === null ? null : (
        // On white, never straight on the 100 screen (follow-up 285, rule 3).
        <View style={styles.errorCard}>
          <InlineError>{error}</InlineError>
        </View>
      )}
      <ConfirmationSheet
        busy={busy}
        confirmLabel="Retirar solicitud"
        note={`Tu plan sigue igual y vence el ${dayMonth(planEndsOn)}. Puedes pedir otro congelamiento después.`}
        onConfirm={() => void withdraw()}
        onDismiss={() => setConfirming(false)}
        title="¿Retirar tu solicitud?"
        tone="primary"
        visible={confirming}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: spacing.md },
  card: { ...surfaces.card, overflow: "hidden" },
  detail: { borderTopColor: colors.hairline, borderTopWidth: 1 },
  detailNote: {
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.mdLg,
    paddingTop: spacing.smLg,
  },
  // Redesign C12c: the sun on a 36 pt 100 disc.
  disc: {
    alignItems: "center",
    backgroundColor: colors.hairline,
    borderRadius: 18,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  errorCard: { ...surfaces.card, paddingHorizontal: spacing.mdLg, paddingVertical: spacing.md },
  pressed: { opacity: 0.7 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.smLg,
  },
  rowLabel: { flex: 1 },
  rowRule: { borderBottomColor: colors.hairline, borderBottomWidth: 1 },
  rowValue: { flexShrink: 1, textAlign: "right" },
  summary: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 64,
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.smLg,
  },
  summaryBody: { flex: 1, gap: spacing.xxs },
  withdraw: {
    alignItems: "center",
    alignSelf: "center",
    backgroundColor: colors.card,
    borderRadius: radii.pill,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: spacing.lgXl,
  },
});
