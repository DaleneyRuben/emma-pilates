import type { ClientEvaluationDto } from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  ButtonLabel,
  colors,
  illustrationAspect,
  illustrations,
  initials,
  NoticeRow,
  PrimaryButton,
  radii,
  spacing,
  StatePill,
  surfaces,
  Text,
  useMountedAt,
} from "@pilates/mobile-core";
import { Image, Pressable, StyleSheet, View } from "react-native";

import {
  appointmentDay,
  appointmentLead,
  appointmentPayment,
} from "./evaluation-appointment-format";
import { clockTime, evaluationDate } from "./evaluation-format";
import { nextEvaluationState } from "./next-evaluation-state";

/**
 * A white 44 pt action inside the 600 block (C13c, C13d); `stretch` shares
 * its row with «Cancelar», otherwise it spans the card.
 */
function BlockButton({
  busy = false,
  label,
  onPress,
  outlined,
  stretch = false,
}: {
  busy?: boolean;
  label: string;
  onPress: () => void;
  /** On a white card the action keeps a 600 outline. */
  outlined: boolean;
  stretch?: boolean;
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ busy, disabled: busy }}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => [
        styles.blockButton,
        stretch && styles.blockButtonStretch,
        outlined && styles.blockButtonOutlined,
        pressed && styles.pressed,
      ]}
    >
      <ButtonLabel busy={busy} label={label} spinnerColor={colors.primary} variant="boton-chico" />
    </Pressable>
  );
}

/** «Cancelar» as an underlined link beside «Cambiar fecha» (C13e). */
function CancelLink({ onPress, tone }: { onPress: () => void; tone: "ink" | "onDark" }) {
  return (
    <Pressable
      accessibilityLabel="Cancelar evaluación"
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.cancelLink, pressed && styles.pressed]}
    >
      <Text tone={tone} variant="enlace">
        Cancelar
      </Text>
    </Pressable>
  );
}

/**
 * C5 pick C «Todo en la cita»: the appointment in the 600 hero,
 * «Tu cita · en N días» on a label, the hour large with the day beside it, the Nutritionist's
 * initials with the Branch and the duration and what she pays, with «Cambiar fecha» and «Cancelar» inside. The state's line sits
 * on a white card under it. A slot the studio released draws a white card with
 * the time struck through and the exception on a 600 pill, then the line and
 * «Elegir turno» on their own white card (C13g). `secondary` draws a later
 * appointment on a white card, since the screen keeps one hero (C15).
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
  /** A later appointment: a white card, not the hero (C15). */
  secondary?: boolean;
  uploading: boolean;
}) {
  const shownAt = useMountedAt();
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
          <StatePill tone="solid">{state.chip}</StatePill>
        </View>
        <View style={[styles.lineCard, styles.releasedNext]}>
          <Text variant="cuerpo">{state.line}</Text>
          {moving ? null : <PrimaryButton label="Elegir turno" onPress={onMove} />}
        </View>
      </View>
    );
  }

  const today = boliviaCivilDate(new Date(shownAt));
  const showActions = !moving && (state.needsReceipt || state.canMove || state.canCancel);
  // White on the 600 hero; ink on a later appointment's white card.
  const tone = secondary ? "ink" : "onDark";
  return (
    <View style={styles.wrapper}>
      <View
        style={
          secondary ? styles.cardBlock : [styles.block, !showActions && styles.blockWithoutActions]
        }
        testID="next-evaluation"
      >
        {secondary ? null : (
          // C15: the white side figure top right of the hero.
          <Image
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            resizeMode="contain"
            source={illustrations.sideWhite}
            style={styles.figure}
            testID="next-evaluation-figure"
          />
        )}
        {/* Lote 5 «Tarjeta de la cita»: the lead on a label, then the hour
            large with the short day beside it. */}
        <StatePill testID="evaluation-lead" tone={secondary ? "outline" : "white"}>
          {appointmentLead(evaluation.startsAt, today)}
        </StatePill>
        <View style={styles.when}>
          <Text tone={tone} variant={secondary ? "cifra-grande" : "hora-grande"}>
            {clockTime(evaluation.startsAt)}
          </Text>
          <Text tone={tone} variant="titulo-lista">
            {appointmentDay(evaluation.startsAt)}
          </Text>
        </View>
        <View style={styles.person}>
          <View style={[styles.initials, secondary && styles.initialsOnCard]}>
            <Text allowFontScaling={false} variant="pastilla">
              {initials(evaluation.nutritionistName)}
            </Text>
          </View>
          <Text style={styles.personText} tone={tone} variant="compacto">
            {`${evaluation.nutritionistName} · ${evaluation.branchName} · ${evaluation.durationMinutes} min`}
          </Text>
        </View>
        <Text tone={tone} variant="titulo-fila">
          {appointmentPayment(evaluation)}
        </Text>
        {showActions ? (
          <View style={styles.actions}>
            {state.needsReceipt ? (
              <BlockButton
                busy={uploading}
                label="Sube tu comprobante de transferencia"
                onPress={onAttachReceipt}
                outlined={secondary}
              />
            ) : null}
            {state.canMove || state.canCancel ? (
              <View style={styles.actionRow} testID="evaluation-action-row">
                {state.canMove ? (
                  <BlockButton
                    label="Cambiar fecha"
                    onPress={onMove}
                    outlined={secondary}
                    stretch
                  />
                ) : null}
                {state.canCancel ? <CancelLink onPress={onCancel} tone={tone} /> : null}
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
      {/* C13d, C13f, C15: the deadline on the kit's aviso strip with its clock;
          while she moves it, the line under the turnos says it (C13v, C13w). */}
      {state.line === null || moving ? null : (
        <NoticeRow icon="clock" message={state.line} testID="next-evaluation-line" />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  actionRow: { alignItems: "center", flexDirection: "row", gap: spacing.md },
  actions: { gap: spacing.sm, marginTop: spacing.smd },
  // C13c: 16/20 with 10 under the actions; 18 without them (C13f2).
  block: {
    ...surfaces.emphasis,
    gap: spacing.smd,
    overflow: "hidden",
    paddingBottom: spacing.smLg,
    paddingHorizontal: spacing.xlSm,
    paddingTop: spacing.lg,
  },
  blockWithoutActions: { paddingBottom: spacing.lgXl },
  blockButton: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderColor: colors.card,
    borderRadius: radii.button,
    borderWidth: 1.5,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: spacing.mdLg,
  },
  blockButtonOutlined: { borderColor: colors.primary },
  blockButtonStretch: { flex: 1 },
  cancelLink: { justifyContent: "center", minHeight: 44, paddingHorizontal: spacing.smd },
  cardBlock: { ...surfaces.card, gap: spacing.xs, padding: spacing.lg },
  figure: {
    height: 116 / illustrationAspect.side,
    opacity: 0.9,
    position: "absolute",
    right: -22,
    top: 8,
    width: 116,
  },
  initials: {
    alignItems: "center",
    backgroundColor: colors.onEmphasis,
    borderRadius: 15,
    height: 30,
    justifyContent: "center",
    width: 30,
  },
  initialsOnCard: {
    backgroundColor: colors.primaryTint,
    borderColor: colors.borderSoft,
    borderWidth: 1,
  },
  // The state's line on its own white card under the block.
  lineCard: {
    ...surfaces.card,
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  person: { alignItems: "center", flexDirection: "row", gap: spacing.sm },
  personText: { flex: 1 },
  pressed: { opacity: 0.85 },
  releasedCard: { ...surfaces.card, gap: spacing.sm, padding: spacing.lgXl },
  releasedNext: { padding: spacing.lg },
  when: {
    alignItems: "baseline",
    flexDirection: "row",
    gap: spacing.md,
    marginBottom: spacing.xs,
    marginTop: spacing.smLg,
  },
  wrapper: { gap: spacing.md },
});
