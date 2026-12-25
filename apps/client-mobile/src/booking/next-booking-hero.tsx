import {
  Chevron,
  colors,
  formatCancellationWindow,
  formatStartTime,
  formatTimeRange,
  Glyph,
  illustrations,
  spacing,
  StatePill,
  surfaces,
  Text,
  figureOnRose,
} from "@pilates/mobile-core";
import { Image, Pressable, StyleSheet, View } from "react-native";

import { planReturnLine } from "./cancellation-deadline";
import { useBookingAction } from "./booking-card";
import { placesWords } from "./session-row";
import { classDayWord } from "./next-class-hero";

/**
 * C05's next booked class: the 600 hero with the day, the time and the class,
 * the branch and the trainer (or the Cancellation Window's note), who else is
 * coming, and its action as a white underlined link at the hero's foot.
 */
export function NextBookingHero({
  paidPlan,
  today,
  ...props
}: Parameters<typeof useBookingAction>[0] & { paidPlan: boolean | undefined; today: string }) {
  const { action, insideWindow, lateCancel } = useBookingAction(props);
  // M13: inside the window Reprogramar and a late Cancelar stand side by side.
  const links = [action, lateCancel].filter((link) => link !== null);
  const { cancellationWindowMinutes: window, item } = props;
  const eyebrow = `Próxima · ${classDayWord(item.startsAt, today)}`;
  const title = `${formatStartTime(item.startsAt)} · ${item.classTypeName}`;
  const detail =
    insideWindow && window !== undefined
      ? `${formatTimeRange(item.startsAt, item.endsAt)} · faltan menos de ${formatCancellationWindow(window)}`
      : `${item.branchName} · ${item.trainerName}`;
  // E23 (owner decision 6, C05; M12): outside the window the card says until
  // when a cancellation returns the class; inside it the detail line says the time left.
  const freeUntil =
    insideWindow || window === undefined || paidPlan === undefined
      ? undefined
      : planReturnLine(item.startsAt, window, today, paidPlan);
  // A server older than the attendee read leaves the places out.
  const places =
    item.capacity === undefined || item.bookedCount === undefined
      ? undefined
      : // Kit C05: only the last place or a full class is worth a label.
        item.capacity - item.bookedCount <= 1
        ? placesWords(item.capacity - item.bookedCount)
        : undefined;
  const label = [eyebrow, title, places, detail, freeUntil].filter(Boolean).join(", ");
  return (
    // Audit CD-15 (C05k): without a link at its foot the card closes with 16.
    <View style={[styles.hero, links.length === 0 && styles.heroBare]} testID="bookings-next-class">
      {/* Redesign C05 (kit heroBig): the side stretch top right, out of the text's
          way, whatever the class (audit CD-16). */}
      <Image
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        resizeMode="contain"
        source={illustrations.sideWhite}
        style={[styles.figure, places !== undefined && styles.figureUnderPlaces]}
        testID="bookings-next-class-figure"
      />
      <View accessibilityLabel={label} accessible style={styles.content}>
        <View style={styles.top}>
          <Text style={styles.eyebrow} tone="onRose" variant="etiqueta">
            {eyebrow}
          </Text>
          {places === undefined ? null : (
            <StatePill testID="bookings-next-places" tone="onRose">
              {places}
            </StatePill>
          )}
        </View>
        <Text style={styles.hour} tone="onRose" variant="hora-grande">
          {formatStartTime(item.startsAt)}
        </Text>
        <Text tone="onRose" variant="titulo-seccion">
          {item.classTypeName}
        </Text>
        <View style={styles.line}>
          <Glyph
            color={colors.onEmphasis}
            name={insideWindow ? "clock" : "pin"}
            size={16}
            strokeWidth={1.7}
          />
          <Text style={styles.lineText} tone="onRose" variant="compacto">
            {detail}
          </Text>
        </View>
        {freeUntil === undefined ? null : (
          <View style={styles.freeUntil}>
            <Glyph color={colors.onEmphasis} name="clock" size={16} strokeWidth={1.7} />
            <Text style={styles.lineText} tone="onRose" variant="compacto-600">
              {freeUntil}
            </Text>
          </View>
        )}
      </View>
      {links.length === 0 ? null : (
        <View style={styles.links}>
          {links.map((link) => (
            <Pressable
              accessibilityLabel={link.label}
              accessibilityRole="button"
              hitSlop={spacing.sm}
              key={link.testID}
              onPress={link.onPress}
              style={styles.action}
              testID={link.testID}
            >
              <Text tone="onRose" variant="enlace">
                {link.label}
              </Text>
              <Chevron size={16} strokeWidth={1.7} tone="onRose" />
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // 344n: «Cancelar reserva ›», a cacao link with its arrow, right-aligned at the card's foot.
  action: { alignItems: "center", flexDirection: "row", gap: spacing.xxs, minHeight: 44 },
  content: { gap: 5 },
  figure: { height: 110, ...figureOnRose, position: "absolute", right: -12, top: 14, width: 150 },
  // C05m, C05m2: under the label on the right, never across it.
  figureUnderPlaces: { top: 46 },
  // The kit's note line: a rule of Arcilla over it, the clock and the deadline.
  freeUntil: {
    alignItems: "center",
    borderTopColor: colors.border,
    borderTopWidth: 1,
    flexDirection: "row",
    gap: spacing.smd,
    marginTop: spacing.smd,
    paddingTop: spacing.smLg,
  },
  hero: {
    ...surfaces.emphasis,
    overflow: "hidden",
    // 344n: 8 under a card that ends in a link.
    paddingBottom: spacing.sm,
    paddingHorizontal: spacing.xlSm,
    paddingTop: spacing.lg,
  },
  heroBare: { paddingBottom: spacing.lg },
  hour: { marginTop: spacing.smd },
  line: { alignItems: "center", flexDirection: "row", gap: spacing.smd },
  links: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xlSm, justifyContent: "flex-end" },
  lineText: { flexShrink: 1 },
  eyebrow: { flexShrink: 1 },
  top: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "space-between",
  },
});
