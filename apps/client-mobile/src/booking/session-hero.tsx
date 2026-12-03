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
 * The class detail's top (redesign C04, kit heroBig): the day as its white
 * label, the hour first and large (rule 21), the class (the screen's one
 * heading, so the header above is only the way back), the minutes with the
 * end and the class drawing. `quiet` draws it on a white card for a day she
 * cannot book (FIX-082; C04j).
 */
export function SessionHero({ detail, quiet = false }: { detail: HeroDetail; quiet?: boolean }) {
  const hour = formatStartTime(detail.startsAt);
  const day = capitalized(formatSessionDate(detail.startsAt));
  const note = `${formatSessionMinutes(detail.startsAt, detail.endsAt)} · termina ${formatStartTime(detail.endsAt)}`;
  if (quiet) {
    return (
      <View style={styles.quietHero} testID="session-hero">
        <Text variant="etiqueta">{day}</Text>
        <Text accessibilityRole="header" variant="titulo-seccion">
          {`${hour} · ${detail.classType.name}`}
        </Text>
        <View style={styles.line}>
          <Glyph color={colors.text} name="clock" size={16} strokeWidth={1.7} />
          <Text variant="compacto">{note}</Text>
        </View>
      </View>
    );
  }
  return (
    <View style={styles.hero} testID="session-hero">
      <Image
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        resizeMode="contain"
        source={classFigureWhite(detail.classType.name)}
        style={styles.figure}
      />
      <View style={styles.pill} testID="session-hero-day">
        <Text variant="pastilla">{day}</Text>
      </View>
      <Text style={styles.hour} tone="onDark" variant="hora-grande">
        {hour}
      </Text>
      <Text
        accessibilityLabel={`${hour} · ${detail.classType.name}`}
        accessibilityRole="header"
        tone="onDark"
        variant="titulo-seccion"
      >
        {detail.classType.name}
      </Text>
      <View style={styles.line}>
        <Glyph color={colors.onEmphasis} name="clock" size={16} strokeWidth={1.7} />
        <Text tone="onDark" variant="compacto">
          {note}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  figure: { height: 110, opacity: 0.9, position: "absolute", right: -12, top: 14, width: 150 },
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
  pill: {
    alignSelf: "flex-start",
    backgroundColor: colors.card,
    borderRadius: 8,
    justifyContent: "center",
    minHeight: 24,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
  },
  quietHero: {
    ...surfaces.card,
    gap: spacing.smd,
    paddingHorizontal: 18,
    paddingVertical: spacing.lg,
  },
});
