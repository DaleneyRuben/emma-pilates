import { withdrawFreeze, type ClientFreezeDto } from "@pilates/api-contracts";
import {
  addCivilDays,
  Chevron,
  colors,
  ConfirmationSheet,
  NoticeRow,
  radii,
  spacing,
  Text,
} from "@pilates/mobile-core";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { useClientFetcher } from "../client-fetcher";
import type { FreezeCardState } from "./freeze-card-state";
import { dayMonth, freezeRange, freezeSummary, type MovedNextPlan } from "./freeze-window";
import { IconDisc, NextPlanLine } from "./subscription-actions";

// Round 2 C12c–f: the tag alone, without a «· …» tail; a running Freeze has
// none, since its title already says «En pausa hasta …» (C12e).
const tags: Record<FreezeCardState, string | null> = {
  requested: "En revisión",
  approved: "Aprobada",
  running: null,
  refused: "No aprobada",
};

/** Where the pause takes her next plan: only the server knows what it moves. */
function nextPlanOf({
  nextPlanStartsOn,
  nextPlanStartsOnAfter,
}: ClientFreezeDto): MovedNextPlan | null {
  if (nextPlanStartsOn === undefined || nextPlanStartsOnAfter === undefined) return null;
  return { startsOn: nextPlanStartsOn, startsOnAfter: nextPlanStartsOnAfter };
}

/**
 * Walkthrough findings 51 and 53 (C12c–f; follow-up 361): the Freeze as a row
 * of Mi plan's list, with its state, dates, days and plan end.
 * A request in review can be withdrawn (owner, 2026-11-08).
 */
export function FreezeCard({
  freeze,
  nextPlanSaid = false,
  onWithdrawn,
  planEndsOn,
  state,
}: {
  freeze: ClientFreezeDto;
  /** The next plan's own row already says the day it moved to, and the one before. */
  nextPlanSaid?: boolean;
  /** After a withdrawal (`true`), or when the request was decided first. */
  /** E14: a 409's sentence goes up with it, since the card may go away on reload. */
  onWithdrawn: (withdrawn: boolean, notice?: string) => void;
  /** The plan's stored end: already moved once a Freeze is approved. */
  planEndsOn: string;
  state: FreezeCardState;
}) {
  const fetcher = useClientFetcher();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const summary = freezeSummary(planEndsOn, freeze.startsOn, freeze.endsOn);
  const range = freezeRange(freeze.startsOn, freeze.endsOn);
  const tag = tags[state];
  const nextPlan = nextPlanSaid ? null : nextPlanOf(freeze);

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
            ? "La administración ya decidió tu solicitud."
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
        ["Tu plan vencería el", dayMonth(freeze.planEndsOnAfter ?? summary.newEndsOn)],
      ],
      note: null,
    },
    approved: {
      title:
        freeze.startsOn === freeze.endsOn
          ? `En pausa el ${dayMonth(freeze.startsOn)}`
          : `En pausa d${range.slice(1)}`,
      rows: [
        ["Días", summary.days],
        ["Ahora vence el", dayMonth(planEndsOn)],
      ],
      note: "Tus reservas de esos días volvieron a tu plan.",
    },
    running: {
      title: `En pausa hasta el ${dayMonth(freeze.endsOn)}`,
      rows: [
        ["Vuelves a reservar", dayMonth(addCivilDays(freeze.endsOn, 1))],
        ["Ahora vence el", dayMonth(planEndsOn)],
      ],
      note: null,
    },
    refused: {
      title: range,
      rows: [["Días", summary.days]],
      note: null,
    },
  }[state] satisfies { title: string; rows: string[][]; note: string | null };

  return (
    <View testID="freeze-card">
      {/* One row of Mi plan's list (follow-up 361); its detail opens on tap. */}
      <Pressable
        accessibilityLabel={tag === null ? content.title : `${content.title}. ${tag}`}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((shown) => !shown)}
        style={({ pressed }) => [styles.summary, pressed && styles.pressed]}
      >
        <IconDisc icon="circlePause" />
        <View style={styles.summaryBody}>
          <Text variant="titulo-fila">{content.title}</Text>
          {tag === null ? null : <Text variant="secundario">{tag}</Text>}
        </View>
        <Chevron flush direction={open ? "up" : "down"} size={18} tone="muted" />
      </Pressable>
      {open ? (
        <View>
          {content.rows.map(([label, value]) => (
            <View key={label} style={styles.row}>
              <Text style={styles.rowLabel} variant="compacto">
                {label}
              </Text>
              <Text style={styles.rowValue} variant="compacto-600">
                {value}
              </Text>
            </View>
          ))}
          {nextPlan === null ? null : (
            <NextPlanLine asked={state === "requested"} nextPlan={nextPlan} />
          )}
          {content.note === null ? null : (
            <Text style={styles.detailNote} variant="secundario">
              {content.note}
            </Text>
          )}
        </View>
      ) : null}
      {error === null ? null : (
        <View style={styles.error}>
          <NoticeRow danger message={error} />
        </View>
      )}
      {/* Owner 2026-11-08: a discreet link on a white capsule, not a button;
          C12c3 keeps it with the row closed. */}
      {state === "requested" ? (
        <Pressable
          accessibilityRole="button"
          hitSlop={spacing.xs}
          onPress={() => setConfirming(true)}
          style={styles.withdraw}
        >
          <Text variant="enlace">Retirar solicitud</Text>
        </Pressable>
      ) : null}
      <ConfirmationSheet
        busy={busy}
        confirmLabel="Sí, retirar solicitud"
        note={`Vence el ${dayMonth(planEndsOn)}. Podrás pedir otra después.`}
        onConfirm={() => void withdraw()}
        onDismiss={() => setConfirming(false)}
        title="¿Retirar tu solicitud?"
        visible={confirming}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  detailNote: {
    paddingBottom: spacing.md,
    paddingTop: spacing.smLg,
  },
  error: { paddingVertical: spacing.md },
  pressed: { opacity: 0.7 },
  row: {
    alignItems: "baseline",
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
    paddingVertical: spacing.md,
  },
  rowLabel: { flexShrink: 0 },
  rowValue: { flex: 1, textAlign: "right" },
  summary: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 64,
    paddingVertical: spacing.md,
  },
  summaryBody: { flex: 1, gap: spacing.xxs },
  withdraw: {
    alignItems: "center",
    alignSelf: "center",
    backgroundColor: colors.card,
    borderRadius: radii.pill,
    justifyContent: "center",
    marginBottom: spacing.mdLg,
    marginTop: spacing.xs,
    minHeight: 44,
    paddingHorizontal: spacing.lgXl,
  },
});
