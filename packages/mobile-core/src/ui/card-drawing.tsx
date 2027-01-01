import { useState } from "react";
import {
  Image,
  type LayoutChangeEvent,
  type NativeSyntheticEvent,
  StyleSheet,
  type TextLayoutEventData,
  useWindowDimensions,
  View,
} from "react-native";

import { illustrationAspect, illustrations } from "./illustrations";
import { figureOnRose, spacing } from "./tokens";

/** Larger type than this needs the whole card: the drawing leaves it. */
const largestTextScale = 1.15;
/** Under this width a drawing is a smudge, so none is drawn. */
const leastWidth = 88;
const mostWidth = 230;
/** The room between the words and the drawing. */
const gap = spacing.md;

export type CardBox = { height: number; width: number };
/** The words on a card: where they start and end, and how far right they reach. */
export type WordsBox = { bottom: number; right: number; top: number };

const aspects = new Map<number, number>([
  [illustrations.reformerWhite, illustrationAspect.reformerLine],
  [illustrations.cobraWhite, illustrationAspect.cobra],
  [illustrations.sideWhite, illustrationAspect.side],
  [illustrations.plankWhite, illustrationAspect.plank],
]);

/**
 * The drawing's own place on a rose card (rule R06, owner 2027-01-01): beside
 * the words, or in the gap under them where that holds it larger. Null where
 * neither holds it whole at 88 points.
 */
export function drawingBox({
  aspect,
  card,
  edge,
  foot,
  top,
  words,
}: {
  aspect: number;
  card: CardBox;
  /** What it keeps to the card's right edge. */
  edge: number;
  /** What it keeps to the card's foot. */
  foot: number;
  /** What it keeps to the card's top beside the words. */
  top: number;
  words: WordsBox;
}): (CardBox & { bottom: number; right: number }) | null {
  const most = Math.min(mostWidth, card.width / 2);
  const widthIn = (width: number, height: number) => Math.min(width, height * aspect, most);
  const beside = widthIn(card.width - words.right - gap - edge, card.height - foot - top);
  const under = widthIn(card.width - 2 * edge, card.height - foot - words.bottom);
  const width = Math.floor(Math.max(beside, under));
  return width < leastWidth
    ? null
    : { bottom: foot, height: Math.round(width / aspect), right: edge, width };
}

/**
 * What a card hands its drawing: its own size and how far its words reach.
 * `gone` says which lines the card leaves out now: one that was there before
 * no longer holds its room.
 */
export function useCardWords(gone: (line: string) => boolean = () => false) {
  const [card, setCard] = useState<CardBox | null>(null);
  const [block, setBlock] = useState<{ bottom: number; left: number; top: number } | null>(null);
  const [reach, setReach] = useState<Record<string, number>>({});
  const right = Math.max(
    0,
    ...Object.entries(reach).map(([key, widest]) => (gone(key) ? 0 : widest)),
  );
  const reaches = (key: string, widest: number) =>
    setReach((current) => (current[key] === widest ? current : { ...current, [key]: widest }));
  return {
    card,
    onCard: ({ nativeEvent: { layout } }: LayoutChangeEvent) =>
      setCard({ height: layout.height, width: layout.width }),
    onWords: ({ nativeEvent: { layout } }: LayoutChangeEvent) =>
      setBlock({ bottom: layout.y + layout.height, left: layout.x, top: layout.y }),
    /** Each line of words says how wide it is; `inset` is what stands before it, such as an icon. */
    onText:
      (key: string, inset = 0) =>
      ({ nativeEvent }: NativeSyntheticEvent<TextLayoutEventData>) => {
        reaches(key, Math.max(0, ...nativeEvent.lines.map((line) => line.width)) + inset);
      },
    /** A row that is only as wide as its words, such as the hour with its day beside it. */
    onRow:
      (key: string) =>
      ({ nativeEvent: { layout } }: LayoutChangeEvent) =>
        reaches(key, layout.width),
    words:
      block === null || right === 0
        ? null
        : { bottom: block.bottom, right: block.left + right, top: block.top },
  };
}

/**
 * A rose card's drawing: whole, never across the words, smaller where the
 * words leave less room and gone where they leave none or the phone's type is
 * large. The reformer's art runs off to the right, so it ends at the card's edge.
 */
export function CardDrawing({
  card,
  foot,
  source,
  testID,
  top = spacing.lg,
  words,
}: {
  card: CardBox | null;
  foot: number;
  source: number;
  testID?: string;
  top?: number;
  words: WordsBox | null;
}) {
  const { fontScale } = useWindowDimensions();
  if (fontScale > largestTextScale || card === null || words === null) return null;
  const box = drawingBox({
    aspect: aspects.get(source) ?? illustrationAspect.side,
    card,
    edge: source === illustrations.reformerWhite ? 0 : spacing.lg,
    foot,
    top,
    words,
  });
  if (box === null) return null;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={[styles.drawing, box]}
      testID={testID}
    >
      <Image resizeMode="contain" source={source} style={[styles.image, figureOnRose]} />
    </View>
  );
}

const styles = StyleSheet.create({
  drawing: { position: "absolute" },
  image: { height: "100%", width: "100%" },
});
