import {
  CardDrawing,
  classFigureWhite,
  colors,
  formatSessionDate,
  formatSessionMinutes,
  formatStartTime,
  Glyph,
  spacing,
  surfaces,
  Text,
  useCardWords,
} from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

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
  const { card, onCard, onText, onWords, words } = useCardWords(
    (line) => (line === "day" && !showDay) || (line === "waitlist" && !waitlisted),
  );
  return (
    <View onLayout={onCard} style={styles.hero} testID="session-hero">
      <CardDrawing
        card={card}
        foot={spacing.mdLg}
        source={classFigureWhite(detail.classType.name)}
        testID="session-hero-figure"
        words={words}
      />
      <View onLayout={onWords} style={styles.words} testID="session-hero-words">
        {showDay || waitlisted ? (
          <View style={styles.tags}>
            {showDay ? (
              <Text
                onTextLayout={onText("day")}
                testID="session-hero-day"
                tone="onRose"
                variant="etiqueta"
              >
                {day}
              </Text>
            ) : null}
            {waitlisted ? (
              <Text
                onTextLayout={onText("waitlist")}
                testID="session-hero-waitlist"
                tone="onRose"
                variant="etiqueta"
              >
                En lista de espera
              </Text>
            ) : null}
          </View>
        ) : null}
        <Text onTextLayout={onText("hour")} style={styles.hour} tone="onRose" variant="hora-grande">
          {hour}
        </Text>
        <Text
          accessibilityLabel={`${hour} · ${detail.classType.name}`}
          accessibilityRole="header"
          onTextLayout={onText("class")}
          tone="onRose"
          variant="titulo-seccion"
        >
          {detail.classType.name}
        </Text>
        <View style={styles.line}>
          <Glyph color={colors.onEmphasis} name="clock" size={16} strokeWidth={1.7} />
          <Text onTextLayout={onText("note", 16 + spacing.smd)} tone="onRose" variant="compacto">
            {note}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    ...surfaces.emphasis,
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
  words: { gap: 5 },
});
