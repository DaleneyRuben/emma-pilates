import type {
  ClientEvaluationDto,
  EvaluationAvailabilityDto,
  EvaluationSlotDto,
} from "@pilates/api-contracts";
import {
  QueryFailure,
  SectionTitle,
  spacing,
  surfaces,
  Text,
  TextButton,
} from "@pilates/mobile-core";
import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { NextSlots } from "./evaluation-next-slots";
import { MovingBand, NoSlots } from "./evaluation-screen-parts";
import { EvaluationSlotPicker, SoleNutritionist, type OpenDay } from "./evaluation-slot-picker";

/**
 * The slots under her appointments. While she moves one, the full calendar.
 * With an appointment booked, C5 pick C's «¿Otra evaluación?»: the next
 * three slots and «Ver más días» to the full calendar, all on one white
 * card (C13d). With none, the Nutritionist's card, «Reserva tu evaluación»
 * and the calendar on its white card (C13).
 */
export function EvaluationBookingSection({
  availability,
  booked,
  days,
  failure,
  hasPlan,
  moveNote,
  moving,
  nutritionistApart = false,
  offer,
  onPick,
  onPlans,
  onRetry,
}: {
  availability: EvaluationAvailabilityDto | null;
  /** She has an upcoming Evaluation. */
  booked: boolean;
  days: OpenDay[];
  failure: ReactNode;
  hasPlan: boolean;
  /** C13v: the window line under the turnos while she moves one; null leaves
   * it out (a released turno, C13g2; a refusal that names it, C13v3). */
  moveNote: string | null;
  moving: ClientEvaluationDto | null;
  /** 13T: a tablet shows the Nutritionist's card in the column beside. */
  nutritionistApart?: boolean;
  offer: string | null;
  onPick: (slot: EvaluationSlotDto) => void;
  onPlans: () => void;
  onRetry: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const quick = booked && moving === null && !expanded;
  // C13b (follow-up 294 §2): without a Plan and nothing booked she still sees
  // the times; the screen's sheet stops a tap at booking.
  const locked = moving === null && !hasPlan && booked;
  const canBook = availability !== null && !locked && days.length > 0;
  // Her Plan's offer (finding 69) stays, quietly: under the three boxes, or
  // over the calendar as before.
  const offerLine =
    booked && moving === null && offer !== null ? <Text variant="secundario">{offer}</Text> : null;

  const otherOne = booked && moving === null;
  // C13 (round 2): no window line while booking; only the move keeps one.
  const note =
    moving !== null && moveNote !== null ? <Text variant="secundario">{moveNote}</Text> : null;
  const body =
    availability === null ? (
      // C13a3 / C13k3: on the ground, or bare inside «¿Otra evaluación?».
      <QueryFailure
        label="No pudimos cargar los horarios de evaluación."
        onRetry={onRetry}
        variant={otherOne ? "inCard" : "flush"}
      />
    ) : locked ? (
      <View style={styles.inCard}>
        <Text variant="cuerpo">Necesitas un plan activo para reservar.</Text>
        <TextButton label="Ver planes" onPress={onPlans} style={styles.link} />
      </View>
    ) : days.length === 0 ? (
      <NoSlots
        availability={availability}
        plain={otherOne}
        showUsed={moving === null && availability.months.some((m) => m.status === "used")}
      />
    ) : quick ? (
      <>
        <NextSlots days={days} onPick={onPick} />
        {offerLine}
        {note}
      </>
    ) : (
      <EvaluationSlotPicker days={days} footer={note} onPick={onPick} plain={otherOne} />
    );

  if (otherOne) {
    return (
      <View style={styles.card} testID="evaluation-other">
        <View style={styles.header}>
          <Text accessibilityRole="header" variant="etiqueta">
            ¿Otra evaluación?
          </Text>
          {quick && canBook ? (
            <Pressable
              accessibilityLabel="Ver más días"
              accessibilityRole="button"
              hitSlop={spacing.sm}
              onPress={() => setExpanded(true)}
              style={styles.more}
            >
              <Text variant="enlace">Ver más días</Text>
            </Pressable>
          ) : null}
        </View>
        {quick && canBook ? null : offerLine}
        {body}
      </View>
    );
  }

  return (
    <View style={styles.section}>
      {moving === null && !nutritionistApart ? <SoleNutritionist days={days} /> : null}
      <SectionTitle gap={0}>
        {moving !== null ? "Elige el nuevo horario" : "Reserva tu evaluación"}
      </SectionTitle>
      {moving !== null ? (
        <>
          <MovingBand evaluation={moving} />
          {failure}
        </>
      ) : null}
      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  // 344s: closed, and it cuts the day strip at its edge once «Ver más días» opens it.
  card: {
    ...surfaces.outlined,
    gap: spacing.smLg,
    overflow: "hidden",
    paddingBottom: spacing.mdLg,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  inCard: { gap: spacing.xxs },
  link: { alignSelf: "flex-start", paddingHorizontal: 0 },
  more: { justifyContent: "center", minHeight: 32 },
  section: { gap: spacing.smLg },
});
