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
  /** The class's name, for its white drawing on the card (redesign E-S01). */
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
        detailIcon="person"
        eyebrow={eyebrow}
        figure={classType === undefined ? undefined : classFigureWhite(classType)}
        onPress={onPress}
        places={places}
        placesPill
        testID={testID}
        title={title}
      />
    </View>
  );
}
