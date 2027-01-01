import type { UpcomingBookingDto } from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  Chevron,
  classFigureWhite,
  ClassThumb,
  formatStartTime,
  MainCard,
  spacing,
  surfaces,
  Text,
  useBoliviaDay,
} from "@pilates/mobile-core";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";

import { classDayWord } from "../booking/next-class-hero";
import { daysUntilLabel } from "./home-format";

export { nextBookedClass } from "../booking/next-class-hero";

/**
 * C02's «Tu próxima clase» (redesign, owner decisions 1 and 6): the main card
 * with the hour and the class, the branch and the trainer, the class's
 * drawing, «En 3 días» and «Ver mi reserva». No other client's initials
 * (rule 34). When a notice already leads Inicio (C02c2), the class turns
 * `quiet`: a row with the class drawing and a chevron. With the
 * promotions strip on screen (C02p) the card is the `compact` one.
 */
export function NextClassCard({
  booking,
  compact = false,
  onPress,
  quiet = false,
  wide = false,
}: {
  booking: UpcomingBookingDto;
  compact?: boolean;
  onPress: () => void;
  quiet?: boolean;
  /** 02T on an iPad: the larger drawing. */
  wide?: boolean;
}) {
  const today = useBoliviaDay();
  const day = classDayWord(booking.startsAt, today);
  const away = daysUntilLabel(boliviaCivilDate(new Date(booking.startsAt)), today);
  const lead = "Tu próxima clase";
  const eyebrow = `${lead} · ${day}`;
  // 19A: at 320 pt and with large type the day takes its own line, without the dot.
  const { fontScale, width } = useWindowDimensions();
  const narrow = width < 360 || fontScale > 1.15;
  const title = `${formatStartTime(booking.startsAt)} · ${booking.classTypeName}`;
  const place = `${booking.branchName} · ${booking.trainerName}`;
  if (!quiet) {
    return (
      <MainCard
        compact={compact}
        eyebrow={eyebrow}
        figure={
          compact
            ? { right: -30, source: classFigureWhite(booking.classTypeName), width: 170 }
            : wide
              ? {
                  bottom: 56,
                  right: -40,
                  source: classFigureWhite(booking.classTypeName),
                  width: 230,
                }
              : { source: classFigureWhite(booking.classTypeName), width: 200 }
        }
        lines={[{ icon: "pin", text: place }]}
        link={{ label: "Ver mi reserva", onPress, testID: "home-next-class-link" }}
        // «Hoy» and «Mañana» are already over the hour.
        pill={away === day ? undefined : away}
        testID="home-next-class"
        title={title}
        titleIsHour
      />
    );
  }
  return (
    <Pressable
      accessibilityLabel={`${eyebrow}: ${title}, ${place}`}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      testID="home-next-class"
    >
      <ClassThumb classType={booking.classTypeName} />
      <View style={styles.body}>
        <Text variant="etiqueta">{narrow ? `${lead}\n${day}` : eyebrow}</Text>
        <Text variant="titulo-seccion">{title}</Text>
        <Text variant="secundario">{place}</Text>
      </View>
      <Chevron flush size={18} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, gap: spacing.xxs },
  card: {
    ...surfaces.card,
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 48,
    paddingVertical: spacing.md,
  },
  pressed: { opacity: 0.7 },
});
