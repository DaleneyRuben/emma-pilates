import type { ClientEvaluationDto } from "@pilates/api-contracts";
import {
  CardDrawing,
  Chevron,
  colors,
  illustrations,
  initials,
  NoticeRow,
  OutlinedButton,
  PrimaryButton,
  spacing,
  StatePill,
  surfaces,
  Text,
  useBoliviaDay,
  useCardWords,
  useMountedAt,
} from "@pilates/mobile-core";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";

import {
  appointmentDay,
  appointmentLead,
  appointmentPayment,
} from "./evaluation-appointment-format";
import { clockTime, evaluationDate } from "./evaluation-format";
import { nextEvaluationState } from "./next-evaluation-state";

/** A centred Rosa profundo link under the card (344p #3: «Cambiar evaluación · Cancelar evaluación»). */
function ActionLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.link, pressed && styles.pressed]}
    >
      <Text tone="link" variant="enlace">
        {label}
      </Text>
    </Pressable>
  );
}

/**
 * C5 pick C «Todo en la cita»: the appointment in the 600 hero,
 * «Tu evaluación · en N días» on a label, the hour large with the day beside it, the Nutritionist's
 * initials with the Branch and the duration and what she pays. 1.7.0 (344p #3): the card holds
 * information only; the receipt upload is the solid button under it and «Cambiar
 * evaluación · Cancelar evaluación» are centred links (a later appointment keeps them in its card). The state's line sits
 * on a white card under it. A slot the studio released sits between flush lines
 * with the time struck through and the exception on an outlined tag (rule R22), then the line
 * and «Elegir horario» as wide as the cards (C13g). `secondary` draws a later
 * appointment as a closed white card with its actions inside, since the screen
 * keeps one hero (C15, 344t).
 */
export function NextEvaluationCard({
  cancelWindow,
  evaluation,
  moving,
  onAttachReceipt,
  onCancel,
  onMove,
  secondary = false,
  uploading,
}: {
  /** The studio's Cancellation Window as copy («2 h 30», BG-1); null while unknown. */
  cancelWindow: string | null;
  evaluation: ClientEvaluationDto;
  /** She is choosing its new slot: the actions step aside. */
  moving: boolean;
  onAttachReceipt: () => void;
  onCancel: () => void;
  onMove: () => void;
  /** A later appointment: a closed white card, not the hero (C15). */
  secondary?: boolean;
  uploading: boolean;
}) {
  const shownAt = useMountedAt();
  const today = useBoliviaDay();
  const { fontScale, width } = useWindowDimensions();
  const { card, onCard, onRow, onText, onWords, words } = useCardWords();
  const state = nextEvaluationState(evaluation, shownAt, cancelWindow);

  if (state.released) {
    return (
      <View style={styles.wrapper}>
        <View style={styles.releasedCard} testID="next-evaluation">
          <Text variant="etiqueta">{evaluationDate(evaluation.startsAt)}</Text>
          <Text strike variant="cifra-grande">
            {clockTime(evaluation.startsAt)}
          </Text>
          <Text variant="cuerpo">
            {`${evaluation.durationMinutes} minutos · ${evaluation.nutritionistName} · ${evaluation.branchName}`}
          </Text>
          <StatePill wrap>{state.chip}</StatePill>
        </View>
        <View style={moving ? styles.releasedLine : styles.releasedAction}>
          <Text variant="cuerpo">{state.line}</Text>
          {moving ? null : <PrimaryButton label="Elegir horario" onPress={onMove} />}
        </View>
      </View>
    );
  }

  const showActions = !moving && (state.needsReceipt || state.canMove || state.canCancel);
  // White on the 600 hero; ink on a later appointment's white card.
  const tone = secondary ? "ink" : "onRose";
  const moveLink = state.canMove && !secondary;
  // C13d: a free appointment only cancels, from inside the card (344p keeps the «… ›» links there).
  const cancelInside =
    !secondary && !moving && state.canCancel && !state.canMove && !state.needsReceipt;
  const actions = showActions ? (
    <View style={secondary ? styles.cardActions : styles.actions}>
      {state.needsReceipt ? (
        <PrimaryButton busy={uploading} label="Subir comprobante" onPress={onAttachReceipt} />
      ) : null}
      {state.canMove && secondary ? (
        <OutlinedButton label="Cambiar evaluación" onPress={onMove} size="compact" />
      ) : null}
      {moveLink || state.canCancel ? (
        <View style={styles.actionRow} testID="evaluation-action-row">
          {moveLink ? <ActionLink label="Cambiar evaluación" onPress={onMove} /> : null}
          {/* Where the two take a line each, no dot stands between them. */}
          {moveLink && state.canCancel && width >= 360 && fontScale <= 1.15 ? (
            <Text tone="link" variant="enlace">
              ·
            </Text>
          ) : null}
          {state.canCancel ? <ActionLink label="Cancelar evaluación" onPress={onCancel} /> : null}
        </View>
      ) : null}
    </View>
  ) : null;
  return (
    <View style={styles.wrapper}>
      <View
        onLayout={onCard}
        style={secondary ? styles.cardBlock : styles.block}
        testID="next-evaluation"
      >
        {secondary ? null : (
          // C15: the white side figure beside the hour (rule R06).
          <CardDrawing
            card={card}
            foot={card === null || words === null ? 0 : card.height - words.bottom}
            source={illustrations.sideWhite}
            testID="next-evaluation-figure"
            top={spacing.md}
            words={words}
          />
        )}
        {/* Lote 5 «Tarjeta de la cita»: the lead on a label, then the hour
            large with the short day beside it. */}
        <View onLayout={onWords} style={styles.words} testID="next-evaluation-words">
          {secondary ? (
            <StatePill testID="evaluation-lead" tone="outline">
              {appointmentLead(evaluation.startsAt, today)}
            </StatePill>
          ) : (
            // 1.7.0 C13e: on the rose card the lead is a plain cacao label.
            <Text
              onTextLayout={onText("lead")}
              testID="evaluation-lead"
              tone="onRose"
              variant="etiqueta"
            >
              {appointmentLead(evaluation.startsAt, today)}
            </Text>
          )}
          <View onLayout={onRow("when")} style={styles.when}>
            <Text tone={tone} variant={secondary ? "cifra-grande" : "hora-grande"}>
              {clockTime(evaluation.startsAt)}
            </Text>
            <Text tone={tone} variant="titulo-seccion">
              {appointmentDay(evaluation.startsAt)}
            </Text>
          </View>
          <View style={styles.person}>
            <View
              style={[styles.initials, secondary && styles.initialsOnCard]}
              testID="evaluation-initials"
            >
              <Text
                allowFontScaling={false}
                tone={tone}
                variant={secondary ? "pastilla" : "boton-chico"}
              >
                {initials(evaluation.nutritionistName)}
              </Text>
            </View>
            <Text
              onTextLayout={onText("person", 30 + spacing.sm)}
              style={styles.personText}
              tone={tone}
              variant="compacto"
            >
              {`${evaluation.nutritionistName} · ${evaluation.branchName} · ${evaluation.durationMinutes} min`}
            </Text>
          </View>
          <Text onTextLayout={onText("payment")} tone={tone} variant="titulo-fila">
            {appointmentPayment(evaluation)}
          </Text>
        </View>
        {secondary ? actions : null}
        {cancelInside ? (
          <Pressable
            accessibilityLabel="Cancelar evaluación"
            accessibilityRole="button"
            onPress={onCancel}
            style={({ pressed }) => [styles.insideLink, pressed && styles.pressed]}
          >
            <Text tone="onRose" variant="boton-chico">
              Cancelar
            </Text>
            <Chevron size={16} tone="onRose" />
          </Pressable>
        ) : null}
      </View>
      {secondary || cancelInside ? null : actions}
      {/* C13d, C13f, C15: the deadline on the kit's aviso strip with its clock;
          while she moves it, the line under the turnos says it (C13v, C13w). */}
      {state.line === null || moving ? null : (
        <NoticeRow icon="clock" message={state.line} testID="next-evaluation-line" />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  actionRow: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
    justifyContent: "center",
  },
  actions: { gap: spacing.xs },
  // C13c: the card holds information only (344p #3).
  block: {
    ...surfaces.emphasis,
    gap: spacing.smd,
    overflow: "hidden",
    paddingBottom: spacing.lgXl,
    paddingHorizontal: spacing.xlSm,
    paddingTop: spacing.lg,
  },
  cardActions: { gap: spacing.sm, marginTop: spacing.smd },
  // 344t: closed on four sides, like the days and times card.
  cardBlock: {
    ...surfaces.outlined,
    gap: spacing.smd,
    overflow: "hidden",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.mdLg,
  },
  // 1.7.0 C13e: a #EFE1DD disc with cacao initials on the rose card.
  initials: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    borderRadius: 15,
    height: 30,
    justifyContent: "center",
    width: 30,
  },
  initialsOnCard: {
    backgroundColor: colors.background,
    borderColor: colors.borderSoft,
    borderWidth: 1,
  },
  insideLink: {
    alignItems: "center",
    alignSelf: "flex-end",
    flexDirection: "row",
    gap: spacing.xxs,
    marginTop: spacing.xs,
    minHeight: 44,
  },
  link: { justifyContent: "center", minHeight: 44, paddingHorizontal: spacing.sm },
  person: { alignItems: "center", flexDirection: "row", gap: spacing.sm },
  personText: { flex: 1 },
  pressed: { opacity: 0.85 },
  releasedCard: { ...surfaces.card, gap: spacing.smLg, paddingVertical: spacing.lg },
  // 344s: «Elegir horario» as wide as the cards; without it, the line between flush lines (C13g2).
  releasedAction: { gap: spacing.md },
  releasedLine: { ...surfaces.card, paddingVertical: spacing.mdLg },
  when: {
    alignItems: "baseline",
    alignSelf: "flex-start",
    flexDirection: "row",
    gap: spacing.md,
    marginBottom: spacing.xs,
    marginTop: spacing.smLg,
  },
  words: { gap: spacing.smd },
  wrapper: { gap: spacing.md },
});
