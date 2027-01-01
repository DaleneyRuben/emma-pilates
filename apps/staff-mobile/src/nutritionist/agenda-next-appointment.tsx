import type { NutritionistAgendaEntryDto } from "@pilates/api-contracts";
import {
  colors,
  illustrations,
  initials,
  PrimaryButton,
  spacing,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { Linking, StyleSheet, View } from "react-native";

import type { AttendanceOutcome } from "../ui/attendance-choice";
import {
  appointmentWhatsAppHref,
  attendanceQuestion,
  missingWhatsAppNote,
  nextAppointmentDetail,
  nextAppointmentTitle,
  unmarkedEvaluationTitle,
} from "./agenda-copy";
import { CardFigure } from "../ui/card-figure";
import { EvaluationAttendance } from "./evaluation-attendance";
import { useIsTablet } from "../ui/use-is-tablet";

/**
 * E5 B «Próxima cita grande» (owner 2026-11-19): the next appointment in the
 * screen's one rose hero with her initials, and «Escribirle por WhatsApp» as the
 * solid button under it (344p #3). From its start (E-N01a, N12) it asks «¿Asistió Mariana?». The
 * `unmarked` card (E-N13a) is a past evaluation: the «Sin marcar» tag, its
 * date, and the question, with no WhatsApp. No cancel (staff usability 2.5).
 */
export function NextAppointment({
  busy = false,
  entry,
  now,
  onChoose,
  today,
  unmarked = false,
}: {
  busy?: boolean;
  entry: NutritionistAgendaEntryDto;
  /** The screen's minute clock, in milliseconds. */
  now: number;
  onChoose?: (outcome: AttendanceOutcome) => void;
  today: string;
  unmarked?: boolean;
}) {
  const tablet = useIsTablet();
  const href = appointmentWhatsAppHref(entry);
  const started = new Date(entry.startsAt).getTime() <= now;
  // E-N13a: «Sin marcar» is the card's cacao label too, with no tag.
  const eyebrow = unmarked ? "Sin marcar" : started ? "En curso" : "Próxima cita";
  const title = unmarked ? unmarkedEvaluationTitle(entry) : nextAppointmentTitle(entry, today);
  return (
    <View style={styles.wrapper}>
      <View
        style={[styles.block, tablet && styles.blockTablet]}
        testID={unmarked ? "unmarked-evaluation" : "next-appointment"}
      >
        <View
          accessibilityLabel={`${eyebrow}, ${title}, ${entry.clientName}, ${nextAppointmentDetail(entry)}`}
          accessible
          style={styles.body}
        >
          <View style={styles.top}>
            <View style={styles.when}>
              <Text tone="onRose" variant="etiqueta">
                {eyebrow}
              </Text>
              <Text tone="onRose" variant="titulo-seccion">
                {title}
              </Text>
            </View>
            {/* Redesign E-N01: the side drawing top right, over nothing (R06). */}
            <CardFigure source={illustrations.sideWhite} testID="next-appointment-figure" />
          </View>
          <View style={styles.client}>
            <View style={styles.circle} testID="next-appointment-initials">
              <Text allowFontScaling={false} tone="onRose" variant="boton-chico">
                {initials(entry.clientName)}
              </Text>
            </View>
            <View style={styles.who}>
              <Text tone="onRose" variant="titulo-fila">
                {entry.clientName}
              </Text>
              <Text tone="onRose" variant="secundario">
                {nextAppointmentDetail(entry)}
              </Text>
            </View>
          </View>
        </View>
        {unmarked || href !== null ? null : (
          <Text tone="onRose" variant="secundario">
            {missingWhatsAppNote(entry)}
          </Text>
        )}
        {started && onChoose !== undefined ? (
          <EvaluationAttendance
            disabled={busy}
            name={entry.clientName}
            onChoose={onChoose}
            outcome={entry.attendance ?? null}
            question={attendanceQuestion(entry)}
          />
        ) : null}
      </View>
      {unmarked || href === null ? null : (
        // 344p #3: the rose card holds information; its action is the solid button under it.
        <PrimaryButton
          icon="message"
          label="Escribirle por WhatsApp"
          onPress={() => void Linking.openURL(href)}
          testID={`whatsapp-evaluation-${entry.evaluationId}`}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    ...surfaces.emphasis,
    gap: spacing.md,
    overflow: "hidden",
    padding: spacing.xlSm,
  },
  // E-N01T.
  blockTablet: { paddingHorizontal: spacing.xl, paddingVertical: 22 },
  body: { gap: spacing.sm },
  // 1.7.0 E-N01: cacao initials on a #EFE1DD disc.
  circle: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  client: { alignItems: "center", flexDirection: "row", gap: spacing.md },
  top: { flexDirection: "row", gap: spacing.sm },
  when: { flexShrink: 1, gap: spacing.sm },
  who: { flex: 1, gap: spacing.xxs },
  wrapper: { gap: spacing.md },
});
