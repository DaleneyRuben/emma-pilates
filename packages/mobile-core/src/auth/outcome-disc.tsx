import type { ReactElement } from "react";
import { StyleSheet, View } from "react-native";
import { Circle, Line, Path, Polyline, Rect } from "react-native-svg";

import { LineIcon } from "../ui/line-icon";
import { colors } from "../ui/tokens";

export type OutcomeDiscProps = {
  icon: "at" | "blocked" | "check" | "clock" | "mail";
  /** Success is said in words, never green (FIX-089); «destructivo» draws the glyph in Destructivo (C26e). */
  tone: "destructivo" | "primary" | "success";
};

const icons: Record<OutcomeDiscProps["icon"], ReactElement> = {
  at: (
    <>
      <Circle cx={12} cy={12} r={3.5} />
      <Path d="M15.5 12v1.5a2.5 2.5 0 0 0 5 0V12a8.5 8.5 0 1 0-3.3 6.7" />
    </>
  ),
  blocked: (
    <>
      <Circle cx={12} cy={12} r={9} />
      <Line x1={5.8} x2={18.2} y1={18.2} y2={5.8} />
    </>
  ),
  check: <Polyline points="5,12.5 10,17.5 19,7.5" />,
  clock: (
    <>
      <Circle cx={12} cy={12} r={9} />
      <Path d="M12 7.5V12l3 2" />
    </>
  ),
  mail: (
    <>
      <Rect height={12} rx={2} width={17} x={3.5} y={6} />
      <Polyline points="4,7 12,13 20,7" />
    </>
  ),
};

/**
 * A result's disc: on a phone's ground («result») 56 pt in rosa 100 (C21b,
 * E-A05); in a tablet's sheet («card») 72 pt in Marfil with its 200 rule (21Tb).
 */
export function OutcomeDisc({
  icon,
  surface,
  tone,
}: OutcomeDiscProps & { surface: "card" | "result" }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={surface === "result" ? styles.result : styles.card}
      testID="outcome-badge"
    >
      <LineIcon
        color={tone === "destructivo" ? colors.destructivo : colors.text}
        size={surface === "result" ? 28 : 32}
        strokeWidth={1.6}
        testID={`outcome-icon-${icon}`}
      >
        {icons[icon]}
      </LineIcon>
    </View>
  );
}

const centred = { alignItems: "center", alignSelf: "center", justifyContent: "center" } as const;

const styles = StyleSheet.create({
  card: {
    ...centred,
    backgroundColor: colors.background,
    borderColor: colors.borderSoft,
    borderRadius: 36,
    borderWidth: 1,
    height: 72,
    width: 72,
  },
  result: {
    ...centred,
    backgroundColor: colors.secondaryTint,
    borderRadius: 28,
    height: 56,
    width: 56,
  },
});
