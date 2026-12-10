import type { NutritionistAgendaEntryDto } from "@pilates/api-contracts";
import {
  colors,
  illustrationAspect,
  illustrations,
  initials,
  LineIcon,
  radii,
  spacing,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { Image, Linking, Pressable, StyleSheet, View } from "react-native";
import { Path } from "react-native-svg";

import type { AttendanceOutcome } from "../ui/attendance-choice";
import {
  appointmentWhatsAppHref,
  attendanceQuestion,
  missingWhatsAppNote,
  nextAppointmentDetail,
  nextAppointmentTitle,
  unmarkedEvaluationTitle,
} from "./agenda-copy";
import { EvaluationAttendance } from "./evaluation-attendance";
import { clockTime } from "./nutritionist-format";

/**
 * E5 B «Próxima cita grande» (owner 2026-11-19): the next appointment in the
 * screen's one 600 hero, her initials in a white circle and «Escribirle por
 * WhatsApp». From its start (E-N01a, N12) it asks «¿Asistió Mariana?». The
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
  const href = appointmentWhatsAppHref(entry);
  const started = new Date(entry.startsAt).getTime() <= now;
  return (
    <View style={styles.block} testID={unmarked ? "unmarked-evaluation" : "next-appointment"}>
      {/* Redesign E-N01: the white side drawing top right of the main card. */}
      <Image
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        resizeMode="contain"
        source={illustrations.sideWhite}
        style={styles.figure}
        testID="next-appointment-figure"
      />
      <View
        accessibilityLabel={`${clockTime(entry.startsAt)} ${entry.clientName}`}
        accessible
        style={styles.body}
      >
        {unmarked ? (
          // Board N13a: a white tag, rosa profundo words.
          <View style={styles.tag}>
            <Text variant="etiqueta">Sin marcar</Text>
          </View>
        ) : (
          <Text tone="onDark" variant="etiqueta">
            {started ? "En curso" : "Próxima cita"}
          </Text>
        )}
        <Text tone="onDark" variant="titulo-seccion">
          {unmarked ? unmarkedEvaluationTitle(entry) : nextAppointmentTitle(entry, today)}
        </Text>
        <View style={styles.client}>
          <View style={styles.circle}>
            <Text allowFontScaling={false} variant="pastilla">
              {initials(entry.clientName)}
            </Text>
          </View>
          <View style={styles.who}>
            <Text tone="onDark" variant="titulo-fila">
              {entry.clientName}
            </Text>
            <Text tone="onDark" variant="secundario">
              {nextAppointmentDetail(entry)}
            </Text>
          </View>
        </View>
      </View>
      {unmarked ? null : href === null ? (
        <Text tone="onDark" variant="secundario">
          {missingWhatsAppNote(entry)}
        </Text>
      ) : (
        <Pressable
          accessibilityLabel="Escribirle por WhatsApp"
          accessibilityRole="button"
          onPress={() => void Linking.openURL(href)}
          style={({ pressed }) => [styles.whatsApp, pressed && styles.pressed]}
          testID={`whatsapp-evaluation-${entry.evaluationId}`}
        >
          <LineIcon color={colors.primary} size={20} strokeWidth={1.6}>
            <Path d="M4.5 5.5h15v10h-9l-4.5 4v-4h-1.5z" />
          </LineIcon>
          <Text variant="boton">Escribirle por WhatsApp</Text>
        </Pressable>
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
  );
}

const styles = StyleSheet.create({
  block: {
    ...surfaces.emphasis,
    gap: spacing.md,
    overflow: "hidden",
    padding: spacing.xlSm,
  },
  body: { gap: spacing.sm },
  circle: {
    alignItems: "center",
    backgroundColor: colors.onEmphasis,
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  client: { alignItems: "center", flexDirection: "row", gap: spacing.md },
  figure: {
    height: 132 / illustrationAspect.side,
    opacity: 0.9,
    position: "absolute",
    right: -14,
    top: spacing.xs,
    width: 132,
  },
  pressed: { opacity: 0.85 },
  tag: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: colors.onEmphasis,
    borderRadius: radii.control,
    height: 24,
    justifyContent: "center",
    paddingHorizontal: spacing.sm,
  },
  who: { flex: 1, gap: spacing.xxs },
  // Board N01: the white «light» button inside the hero, its glyph first.
  whatsApp: {
    alignItems: "center",
    backgroundColor: colors.onEmphasis,
    borderRadius: radii.button,
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "center",
    marginTop: spacing.xs,
    minHeight: 48,
    paddingHorizontal: spacing.lg,
  },
});
