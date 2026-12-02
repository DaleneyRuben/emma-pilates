import { classFigureWhite, NextClassHero } from "@pilates/mobile-core";
import { View } from "react-native";

import { nextClassEyebrow } from "../trainer/next-class";

/**
 * Today's next class as the Palo de rosa hero (ClaseE, FIX-089). It keeps the
 * row's own test id, which Maestro flows tap, inside a `next-class-hero` frame.
 */
export function TodayHero({
  accessibilityLabel,
  attendees,
  classType,
  detail,
  now,
  onPress,
  places,
  startsAt,
  testID,
  title,
}: {
  accessibilityLabel?: string;
  /** Who is coming, by initials (owner 2026-11-19; E1 B, E7 A). */
  attendees?: readonly string[];
  /** Redesign E-S01 (the front desk's Hoy): the class's name for its white drawing; with it the card also takes the white places label and the person icon. */
  classType?: string;
  detail?: string;
  now: Date;
  onPress?: () => void;
  places?: string;
  startsAt: string;
  testID: string;
  title: string;
}) {
  const eyebrow = nextClassEyebrow(startsAt, now);
  return (
    <View testID="next-class-hero">
      <NextClassHero
        accessibilityLabel={
          accessibilityLabel === undefined ? undefined : `${accessibilityLabel}, ${eyebrow}`
        }
        attendees={attendees}
        detail={detail}
        detailIcon={classType === undefined ? undefined : "person"}
        eyebrow={eyebrow}
        figure={classType === undefined ? undefined : classFigureWhite(classType)}
        onPress={onPress}
        places={places}
        placesPill={classType !== undefined}
        testID={testID}
        title={title}
      />
    </View>
  );
}
