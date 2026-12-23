import {
  classFigureWhite,
  colors,
  formatSessionDate,
  formatSessionMinutes,
  formatStartTime,
  Glyph,
  spacing,
  surfaces,
  Text,
  figureOnRose,
} from "@pilates/mobile-core";
import { Image, StyleSheet, View } from "react-native";

type HeroDetail = {
  classType: { name: string };
  endsAt: string;
  startsAt: string;
};

function capitalized(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * The class detail's top (redesign C04, kit heroBig): the day as its plain
 * label, the hour first and large (rule 21), the class (the screen's one
 * heading, so the header above is only the way back), the minutes with the
 * end and the class drawing. Follow-up 337j: a frozen day (C04j) keeps it too.
 */
export function SessionHero({
  detail,
  showDay = true,
  waitlisted = false,
}: {
  detail: HeroDetail;
  /** 03Tr/04Tz: beside Reservar's list the day header already names the day. */
  showDay?: boolean;
  /** C04g, C04n: the tag «En lista de espera» under the day. */
  waitlisted?: boolean;
}) {
  const hour = formatStartTime(detail.startsAt);
  const day = capitalized(formatSessionDate(detail.startsAt));
  const note = `${formatSessionMinutes(detail.startsAt, detail.endsAt)} · termina ${formatStartTime(detail.endsAt)}`;
  return (
    <View style={styles.hero} testID="session-hero">
      <Image
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        resizeMode="contain"
        source={classFigureWhite(detail.classType.name)}
        style={styles.figure}
      />
      {showDay || waitlisted ? (
        <View style={styles.tags}>
          {showDay ? (
            <Text testID="session-hero-day" tone="onRose" variant="etiqueta">
              {day}
            </Text>
          ) : null}
          {waitlisted ? (
            <Text testID="session-hero-waitlist" tone="onRose" variant="etiqueta">
              En lista de espera
            </Text>
          ) : null}
        </View>
      ) : null}
      <Text style={styles.hour} tone="onRose" variant="hora-grande">
        {hour}
      </Text>
      <Text
        accessibilityLabel={`${hour} · ${detail.classType.name}`}
        accessibilityRole="header"
        tone="onRose"
        variant="titulo-seccion"
      >
        {detail.classType.name}
      </Text>
      <View style={styles.line}>
        <Glyph color={colors.onEmphasis} name="clock" size={16} strokeWidth={1.7} />
        <Text tone="onRose" variant="compacto">
          {note}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  figure: { height: 110, ...figureOnRose, position: "absolute", right: -12, top: 14, width: 150 },
  hero: {
    ...surfaces.emphasis,
    gap: 5,
    overflow: "hidden",
    paddingHorizontal: spacing.xlSm,
    paddingVertical: spacing.mdLg,
  },
  hour: { marginTop: spacing.smd },
  line: { alignItems: "center", flexDirection: "row", gap: spacing.smd },
  // Audit 9: at least 24 high but free to grow, so a large font or Android's
  // wider metrics never cut «Jueves 3 de diciembre».
  // C04g: the day and the waitlist tag stacked 6 pt apart, each as wide as its words.
  tags: { alignItems: "flex-start", gap: 6 },
});
