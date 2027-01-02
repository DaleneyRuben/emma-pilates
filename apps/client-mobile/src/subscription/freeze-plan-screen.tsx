import {
  getGetCurrentClientSubscriptionQueryKey,
  requestFreeze,
  useGetCurrentClientSubscription,
} from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  Calendar,
  colors,
  FormField,
  FormScrollView,
  Glyph,
  InlineError,
  MarkedFieldBlock,
  NoticeRow,
  PrimaryButton,
  QueryFailure,
  radii,
  Screen,
  ScreenTopBar,
  spacing,
  surfaces,
  TabletColumn,
  Text,
} from "@pilates/mobile-core";

import { useTitleGap } from "../ui/title-gap";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AccessibilityInfo, StyleSheet, View } from "react-native";

import { useClientFetcher } from "../client-fetcher";
import { freezeRequestFailure } from "./freeze-refusal-copy";
import { FreezePlanLoading } from "./subscription-loading";
import {
  dayMonth,
  freezeRefusal,
  freezeSummary,
  freezeWindow,
  movedNextPlan,
} from "./freeze-window";
import { NextPlanLine } from "./subscription-actions";

const genericRefusal = "No pudimos pausar tu plan con esas fechas.";

/**
 * Walkthrough finding 51 (DES-015, follow-up 259 A): pick the first and the
 * last frozen day on a month calendar. Days the backend would refuse are
 * muted and say why when tapped; the summary shows the days and the plan's
 * moved end before sending.
 */
export function FreezePlanScreen() {
  const titleGap = useTitleGap({ phone: 0, tablet: spacing.smd });
  const navigation = useNavigation<{ goBack: () => void }>();
  const fetcher = useClientFetcher();
  const queryClient = useQueryClient();
  const view = useGetCurrentClientSubscription({ fetcher });
  const [start, setStart] = useState<string | null>(null);
  const [end, setEnd] = useState<string | null>(null);
  const [why, setWhy] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  // FormB (FIX-089): what is missing shows only once she tries to send.
  const [incompleteSends, setIncompleteSends] = useState(0);
  const attempted = incompleteSends > 0;
  const header = (
    <ScreenTopBar
      backLabel="Mi plan"
      fullBleed
      onBack={() => navigation.goBack()}
      tabletWidth={560}
      title="Pausar plan"
    />
  );

  if (view.isPending) {
    return (
      <Screen style={titleGap}>
        {header}
        <FreezePlanLoading />
      </Screen>
    );
  }
  const data = view.data?.status === 200 ? view.data.data : null;
  const subscription = data?.subscription ?? null;
  if (view.isError || data === null || subscription === null) {
    return (
      <Screen style={titleGap}>
        {header}
        <TabletColumn width={560}>
          <QueryFailure label="No pudimos cargar tu plan." onRetry={() => void view.refetch()} />
        </TabletColumn>
      </Screen>
    );
  }

  const today = boliviaCivilDate(new Date());
  const term = {
    today,
    termStartsOn: subscription.startsOn,
    termEndsOn: subscription.endsOn,
  };
  const window = freezeWindow(term);
  // Review: reached by a stale back stack or a link, the screen checks what
  // Mi plan checked before offering the row.
  const blocked =
    data.freeze?.state === "requested" || data.freeze?.state === "approved"
      ? "Ya pediste una pausa para este plan."
      : "Solo los planes de 90 días se pueden pausar.";
  const open = data.canRequestFreeze === true;
  const choosingEnd = start !== null && end === null;
  const summary =
    start !== null && end !== null
      ? freezeSummary(subscription.endsOn, start, end, data.closedDays)
      : null;
  const nextPlan = summary === null ? null : movedNextPlan(data, summary.addedDays);
  // Follow-up 348: her bookings of the next plan may go too.
  const cancels = [
    "Tus reservas de esos días se cancelan y vuelven a tu plan.",
    ...(movedNextPlan(data, 0) === null
      ? []
      : ["También las de tu próximo plan, si caen antes de su nueva fecha."]),
  ].join(" ");
  // Round 2 C12i5/C12i9: the last day she can pick, unless the reason above
  // already names it.
  const prompt =
    start === null
      ? "Toca el primer día."
      : end === null
        ? why === null
          ? `Toca el último día: hasta el ${dayMonth(addDays(start, window.maxDays(start) - 1))}.`
          : "Toca el último día."
        : null;

  // A send without the dates marks the calendar, and its own prompt says what to do.
  const datesMissing = attempted ? (prompt ?? undefined) : undefined;

  const pressDay = (day: string) => {
    const off = window.whyOff(day, choosingEnd ? start : null);
    setMessage(null);
    if (off !== null) {
      setWhy(off);
      // The muted day only says «no disponible»: read the reason out too.
      AccessibilityInfo.announceForAccessibility(off);
      return;
    }
    setWhy(null);
    if (start === null || end !== null || day < start) {
      setStart(day);
      setEnd(null);
    } else {
      setEnd(day);
    }
  };

  const submit = async () => {
    if (start === null || end === null || reason.trim().length === 0) {
      setIncompleteSends((count) => count + 1);
      return;
    }
    setSubmitting(true);
    setMessage(null);
    try {
      const response = await requestFreeze(
        { subscriptionId: subscription.id, startsOn: start, endsOn: end, reason: reason.trim() },
        undefined,
        fetcher,
      );
      if (response.status === 201) {
        await queryClient.invalidateQueries({
          queryKey: getGetCurrentClientSubscriptionQueryKey(),
        });
        navigation.goBack();
        return;
      }
      const code = (response.data as { code?: unknown } | null)?.code;
      if (code !== "freeze_not_allowed") {
        setMessage(freezeRequestFailure(response.data));
        return;
      }
      // The API answers one code for every refusal: read the plan again and
      // name what changed (a request already sent, a day that passed).
      const fresh = await view.refetch();
      const again = fresh.data?.status === 200 ? fresh.data.data : null;
      const explained =
        again?.subscription == null
          ? null
          : freezeRefusal(
              {
                today: boliviaCivilDate(new Date()),
                termStartsOn: again.subscription.startsOn,
                termEndsOn: again.subscription.endsOn,
                freezeState: again.freeze?.state ?? null,
              },
              start,
              end,
            );
      setMessage(explained ?? genericRefusal);
    } catch {
      setMessage("No pudimos enviar la solicitud. Inténtalo de nuevo.");
    } finally {
      setSubmitting(false);
    }
  };

  // Follow-up 337k (owner, Option A; C12j, C12j2): when she cannot freeze,
  // one neutral line says why and nothing else; the form would be dead.
  if (!open) {
    return (
      <Screen style={titleGap}>
        {header}
        <TabletColumn width={560}>
          <NoticeRow icon="info" message={blocked} testID="freeze-blocked" />
        </TabletColumn>
      </Screen>
    );
  }

  return (
    <Screen style={titleGap}>
      {header}
      <FormScrollView
        contentContainerStyle={styles.content}
        revealErrorOn={incompleteSends}
        testID="freeze-form"
      >
        {/* A tablet keeps the form in a centred 560 pt column. */}
        <TabletColumn gap={spacing.md} phoneGap={spacing.sm} width={560}>
          {/* Redesign C12i1: the rules as an informative line, led by the info glyph;
              it goes once the range is chosen (C12i, C12i6) or a reason says the
              rule (C12i3, C12i9). The plan's end keeps it (C12i8). */}
          {summary !== null || (why !== null && why !== window.endReason) ? null : (
            <NoticeRow
              icon="info"
              message="Puedes pausar hasta 15 días, una vez por plan."
              testID="freeze-rules"
            />
          )}
          {/* Audit d4, d5: the calendar and its prompt on a closed card (344u, C12i). */}
          <MarkedFieldBlock
            error={datesMissing}
            style={[styles.calendarCard, datesMissing !== undefined && styles.calendarMissing]}
            testID="freeze-calendar-card"
          >
            <Calendar
              firstMonth={window.firstDay.slice(0, 7)}
              isOff={(day) => window.whyOff(day, choosingEnd ? start : null) !== null}
              lastMonth={window.lastDay.slice(0, 7)}
              onPressDay={pressDay}
              rangeEnd={end}
              rangeStart={start}
              today={today}
            />
            {why === null ? null : <Reason live text={why} />}
            {prompt === null ? null : (
              <View style={styles.prompt}>
                {datesMissing === undefined ? (
                  <Text variant="cuerpo">{prompt}</Text>
                ) : (
                  <InlineError field>{datesMissing}</InlineError>
                )}
              </View>
            )}
          </MarkedFieldBlock>
          {summary === null ? null : (
            <View style={styles.summary} testID="freeze-summary">
              <Text variant="titulo-seccion">{summary.range}</Text>
              <View>
                <SummaryRow label="Días en pausa" value={summary.days} />
                <SummaryRow label="Tu plan vencerá el" value={summary.newEnd} />
              </View>
              <Text style={styles.was} variant="secundario">
                {summary.was}
              </Text>
              {nextPlan === null ? null : (
                <View style={styles.nextPlan}>
                  <NextPlanLine nextPlan={nextPlan} />
                </View>
              )}
            </View>
          )}
          <View style={styles.reasonCard} testID="freeze-reason-card">
            <FormField
              error={attempted && reason.trim().length === 0 ? "Falta este dato" : undefined}
              label="Motivo"
              maxLength={300}
              onChangeText={setReason}
              value={reason}
            />
            <View style={styles.info}>
              <Glyph color={colors.text} name="alert" size={18} strokeWidth={1.7} />
              <Text style={styles.infoText} variant="secundario">
                {cancels}
              </Text>
            </View>
          </View>
          {message === null ? null : <NoticeRow danger message={message} />}
        </TabletColumn>
        {/* Redesign C12i and 12Ti (rule 27): «Enviar solicitud» ends the form, as wide as it. */}
        <View style={styles.end} testID="freeze-footer">
          <TabletColumn testID="freeze-footer-column" width={560}>
            <PrimaryButton
              busy={submitting}
              disabled={submitting}
              label="Enviar solicitud"
              onPress={() => void submit()}
            />
          </TabletColumn>
        </View>
      </FormScrollView>
    </Screen>
  );
}

function addDays(civil: string, days: number): string {
  const date = new Date(`${civil}T12:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.summaryLabel} variant="cuerpo">
        {label}
      </Text>
      <Text variant="titulo-fila">{value}</Text>
    </View>
  );
}

/** Why a day cannot be picked (redesign C12i2): Destructivo on rosa 50, inside the calendar's card. */
function Reason({ live = false, text }: { live?: boolean; text: string }) {
  return (
    <View accessibilityLiveRegion={live ? "polite" : undefined} style={styles.reason}>
      <Glyph color={colors.destructivo} name="alert" size={18} strokeWidth={1.7} />
      <Text style={styles.reasonText} tone="destructivo" variant="compacto">
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  calendarCard: {
    ...surfaces.outlined,
    gap: spacing.sm,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.smLg,
    paddingTop: spacing.xs,
  },
  calendarMissing: { borderColor: colors.destructivo, borderWidth: 2 },
  content: { gap: spacing.sm, paddingBottom: spacing.lg },
  end: { marginTop: spacing.xxs },
  info: { alignItems: "flex-start", flexDirection: "row", gap: spacing.sm },
  infoText: { flex: 1 },
  // C12i10: the last line of the card, whose own padding ends it.
  nextPlan: { marginBottom: -spacing.mdLg },
  prompt: { paddingHorizontal: spacing.xs },
  reason: {
    alignItems: "flex-start",
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radii.cell,
    flexDirection: "row",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.smLg,
  },
  reasonCard: { ...surfaces.controls, gap: spacing.smLg },
  reasonText: { flex: 1 },
  // Redesign C12j: the range, then its two facts, under the calendar's
  // closed card, whose border is the line over them (344u).
  summary: {
    ...surfaces.card,
    gap: spacing.sm,
    paddingVertical: spacing.mdLg,
  },
  summaryLabel: { flex: 1 },
  summaryRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
    paddingVertical: spacing.smLg,
  },
  was: { textAlign: "right" },
});
