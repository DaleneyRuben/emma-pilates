import { classFigureWhite, NextClassHero, type GlyphName } from "@pilates/mobile-core";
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
  detailIcon = "person",
  now,
  onPress,
  places,
  placesAtFoot = false,
  placesChevron = false,
  selected = false,
  smallFigure = false,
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
  /** With a class type, the glyph before the detail: the person on Hoy (E-S01), the pin where the detail is the branch (E-R01). */
  detailIcon?: GlyphName;
  now: Date;
  onPress?: () => void;
  places?: string;
  /** The drawing at 64 (E-D12a). */
  smallFigure?: boolean;
  /** The places at the card's foot, with the chevron when it opens (E-R01). */
  placesAtFoot?: boolean;
  /** E-D12a: a white chevron after the places label of a hero that opens. */
  placesChevron?: boolean;
  /** Beside a panel: this class is the one open there. */
  selected?: boolean;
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
        detailIcon={classType === undefined ? undefined : detailIcon}
        eyebrow={eyebrow}
        figure={classType === undefined ? undefined : classFigureWhite(classType)}
        onPress={onPress}
        places={places}
        placesAtFoot={placesAtFoot}
        placesChevron={placesChevron}
        placesPill={classType !== undefined}
        selected={selected}
        smallFigure={smallFigure}
        testID={testID}
        title={title}
      />
    </View>
  );
}
