import { figureOnRose, illustrationAspect, illustrations, spacing } from "@pilates/mobile-core";
import { useState } from "react";
import { Image, StyleSheet, useWindowDimensions, View } from "react-native";

/** Larger type than this needs the whole line: the drawing leaves it. */
const largestTextScale = 1.15;
/** Under this width a drawing is a smudge, so none is drawn. */
const leastWidth = 64;
const mostWidth = 150;
const height = 56;

const aspectOf = (source: number) =>
  source === illustrations.reformerWhite
    ? 760 / 261
    : source === illustrations.cobraWhite
      ? illustrationAspect.cobra
      : illustrationAspect.side;

/**
 * A rose card's drawing in the room its words leave on their line (R06): whole,
 * smaller on a narrow phone, and gone where it does not fit or the phone's type
 * is large. The reformer's art runs off to the right, so it ends at the card's edge.
 */
export function CardFigure({ source, testID }: { source: number; testID: string }) {
  const { fontScale } = useWindowDimensions();
  const [room, setRoom] = useState<number | null>(null);
  if (fontScale > largestTextScale) return null;
  const aspect = aspectOf(source);
  // Both sides in points: from a percentage, iOS takes the height of the whole
  // card's width and stretches the card with it (device round, E-H12).
  const width = Math.min(mostWidth, height * aspect, room ?? mostWidth);
  return (
    <View
      onLayout={(event) => setRoom(event.nativeEvent.layout.width)}
      style={[styles.room, source === illustrations.reformerWhite && styles.toEdge]}
      testID={`${testID}-room`}
    >
      {room !== null && room < leastWidth ? null : (
        <Image
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          resizeMode="contain"
          source={source}
          style={[
            figureOnRose,
            { height: Math.round(width / aspect), width },
            room === null && styles.unmeasured,
          ]}
          testID={testID}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  room: { alignItems: "flex-end", flex: 1, justifyContent: "flex-end", minWidth: 0 },
  toEdge: { marginRight: -spacing.xlSm },
  // It holds its height until the room is known, so nothing moves when it shows.
  unmeasured: { opacity: 0 },
});
