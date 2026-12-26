import { StyleSheet } from "react-native";

type Drawn = { props: { style?: unknown } } | null | undefined;

const flat = (element: Drawn) =>
  StyleSheet.flatten(element?.props.style as never) as Record<string, unknown>;

/** The side padding a block draws, 0 when it sets none. */
const side = (style: Record<string, unknown>) => style.paddingHorizontal ?? style.padding ?? 0;

/** A block on the ground: no lines around it (follow-up 370) and no side padding. */
export function expectOpenBlock(element: Drawn) {
  const style = flat(element);
  expect(style).not.toHaveProperty("borderTopWidth");
  expect(style).not.toHaveProperty("borderBottomWidth");
  expect(style).not.toHaveProperty("borderWidth");
  expect(side(style)).toBe(0);
}

/** Follow-up 344s: closed on four sides, clipping what scrolls inside. */
export function expectClosedCard(element: Drawn) {
  const style = flat(element);
  expect(style).toMatchObject({
    backgroundColor: "#FFFDFA",
    borderColor: "#DABDB8",
    borderRadius: 20,
    borderWidth: 1,
    overflow: "hidden",
  });
  expect(side(style)).toBe(16);
}

/** A row inside such a block starts and ends with it. */
export function expectFlush(element: Drawn) {
  const style = flat(element);
  expect(side(style)).toBe(0);
  expect(style.marginHorizontal ?? 0).toBe(0);
}
