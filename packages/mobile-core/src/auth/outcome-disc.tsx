import type { ReactElement } from "react";
import { StyleSheet, View } from "react-native";
import { Circle, Line, Path, Polyline, Rect } from "react-native-svg";

import { LineIcon } from "../ui/line-icon";
import type { OutcomeBadgeProps } from "../ui/outcome-badge";
import { colors } from "../ui/tokens";

const icons: Record<OutcomeBadgeProps["icon"], ReactElement> = {
  // Audit (C26d): the alert circle.
  alert: (
    <>
      <Circle cx={12} cy={12} r={8.5} />
      <Path d="M12 7.5v5.5M12 16.2v.3" />
    </>
  ),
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
 * A confirmation's disc (Rosa Emma). `result` is the kit's 56 pt rosa 100 disc
 * at the start of the client's result card (C01c, C21b, C26e); `card` is the
 * 72 pt 50 disc with its 1 pt 200 rule of the tablet sheet.
 */
export function OutcomeDisc({
  icon,
  surface,
  tone,
}: OutcomeBadgeProps & { surface: "card" | "result" }) {
  const color = tone === "destructivo" ? colors.destructivo : colors.text;
  if (surface === "result") {
    // Audit (kit `resultado`): a 56 pt rosa 100 disc at the start of the result card.
    return (
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={styles.result}
        testID="outcome-badge"
      >
        <LineIcon color={color} size={28} strokeWidth={1.6} testID={`outcome-icon-${icon}`}>
          {icons[icon]}
        </LineIcon>
      </View>
    );
  }
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.disc, styles.soft]}
      testID="outcome-badge"
    >
      <LineIcon color={color} size={32} strokeWidth={1.6} testID={`outcome-icon-${icon}`}>
        {icons[icon]}
      </LineIcon>
    </View>
  );
}

const styles = StyleSheet.create({
  disc: {
    alignItems: "center",
    alignSelf: "center",
    borderRadius: 36,
    height: 72,
    justifyContent: "center",
    width: 72,
  },
  result: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    borderRadius: 28,
    height: 56,
    justifyContent: "center",
    width: 56,
  },
  soft: { backgroundColor: colors.secondaryTint, borderColor: colors.borderSoft, borderWidth: 1 },
});
