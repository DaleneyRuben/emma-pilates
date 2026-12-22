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
import {
  dayMonth,
  freezeRange,
  freezeSummary,
  type MovedNextPlan,
  movedNextPlan,
  type QueuedPlan,
} from "./freeze-window";
import { NextPlanLine } from "./subscription-actions";

type CardState = "requested" | "approved" | "running" | "refused";

// Round 2 C12c–f: the tag alone, without a «· …» tail; a running Freeze has
// none, since its title already says «En pausa hasta …» (C12e).
const tags: Record<CardState, string | null> = {
  requested: "En revisión",
  approved: "Aprobada",
  running: null,
  refused: "No aprobada",
};

/**
 * Which card a Freeze shows today: none once an approved Freeze is over or
 * after she withdrew it (Mi plan then offers Pausar plan again).
 */
export function freezeCardState(freeze: ClientFreezeDto, today: string): CardState | null {
  if (freeze.state === "requested") return "requested";
  if (freeze.state === "refused") return "refused";
  if (freeze.state !== "approved") return null;
  if (today < freeze.startsOn) return "approved";
  return today <= freeze.endsOn ? "running" : null;
}

/**
 * Where the pause takes her next plan. In review it is worked out; once
 * approved only the server knows, since she may have bought it afterwards.
 */
function nextPlanOf(
  { nextPlanStartsOn, nextPlanStartsOnAfter }: ClientFreezeDto,
  state: CardState,
  queued: QueuedPlan,
  days: number,
): MovedNextPlan | null {
  if (state === "requested") return movedNextPlan(queued, days);
  if (nextPlanStartsOn === undefined || nextPlanStartsOnAfter === undefined) return null;
  return { startsOn: nextPlanStartsOn, startsOnAfter: nextPlanStartsOnAfter };
}

/**
 * Walkthrough findings 51 and 53 (follow-up 259 A, Rosa Emma C12c–f): the
 * Freeze between lines with its icon on a disc, its state, dates, days and plan end.
 * A request in review can be withdrawn (owner, 2026-11-08).
 */
export function FreezeCard({
  freeze,
  onWithdrawn,
  planEndsOn,
  queued,
  state,
}: {
  freeze: ClientFreezeDto;
  /** After a withdrawal (`true`), or when the request was decided first. */
  /** E14: a 409's sentence goes up with it, since the card may go away on reload. */
  onWithdrawn: (withdrawn: boolean, notice?: string) => void;
  /** The plan's stored end: already moved once a Freeze is approved. */
  planEndsOn: string;
  /** The next plan as it stands, which a request in review would move. */
  queued: QueuedPlan;
  state: CardState;
}) {
  const fetcher = useClientFetcher();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const summary = freezeSummary(planEndsOn, freeze.startsOn, freeze.endsOn);
  const range = freezeRange(freeze.startsOn, freeze.endsOn);
  const tag = tags[state];
  const nextPlan = nextPlanOf(freeze, state, queued, summary.frozenDays);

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
        ["Tu plan vencería el", summary.newEnd],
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
    <View style={styles.block}>
      {/* FIX-082 (Mi plan option A): one row; its detail opens on tap. */}
      <View style={styles.card} testID="freeze-card">
        <Pressable
          accessibilityLabel={tag === null ? content.title : `${content.title}. ${tag}`}
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          onPress={() => setOpen((shown) => !shown)}
          style={({ pressed }) => [styles.summary, pressed && styles.pressed]}
        >
          <View style={styles.disc}>
            <Glyph color={colors.text} name="circlePause" size={18} strokeWidth={1.7} />
          </View>
          <View style={styles.summaryBody}>
            <Text variant="titulo-fila">{content.title}</Text>
            {tag === null ? null : <Text variant="secundario">{tag}</Text>}
          </View>
          <Chevron
            flush
            direction={open ? "up" : "right"}
            size={18}
            strokeWidth={1.7}
            tone="muted"
          />
        </Pressable>
        {open ? (
          <View>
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
  block: { gap: spacing.md },
  card: { ...surfaces.card, overflow: "hidden" },
  detailNote: {
    borderTopColor: colors.hairline,
    borderTopWidth: 1,
    paddingBottom: spacing.md,
    paddingTop: spacing.smLg,
  },
  // Redesign C12c: the icon on a 36 pt 100 disc.
  disc: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    borderRadius: 18,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  errorCard: { ...surfaces.card, paddingVertical: spacing.md },
  pressed: { opacity: 0.7 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
    paddingVertical: spacing.smLg,
  },
  rowLabel: { flex: 1 },
  rowRule: { borderTopColor: colors.hairline, borderTopWidth: 1 },
  rowValue: { flexShrink: 1, textAlign: "right" },
  summary: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 64,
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
