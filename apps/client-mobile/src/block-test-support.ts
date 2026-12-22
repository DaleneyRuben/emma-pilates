import { StyleSheet } from "react-native";

type Drawn = { props: { style?: unknown } } | null | undefined;

const flat = (element: Drawn) =>
  StyleSheet.flatten(element?.props.style as never) as Record<string, unknown>;

/** The side padding a block draws, 0 when it sets none. */
const side = (style: Record<string, unknown>) => style.paddingHorizontal ?? style.padding ?? 0;

/** Follow-up 344s, rule 1: a full-width button's block has no lines and no side padding. */
export function expectButtonBlock(element: Drawn) {
  const style = flat(element);
  expect(style).not.toHaveProperty("borderTopWidth");
  expect(style).not.toHaveProperty("borderBottomWidth");
  expect(style).not.toHaveProperty("borderWidth");
  expect(side(style)).toBe(0);
}

/** Follow-up 344s, rule 2: closed on four sides, clipping what scrolls inside. */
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

/** Follow-up 344s, rule 3: a line above and below, and nothing inset from their ends. */
export function expectBetweenLines(element: Drawn) {
  const style = flat(element);
  expect(style).toMatchObject({ borderBottomWidth: 1, borderTopWidth: 1 });
  expect(side(style)).toBe(0);
}

/** A row or a rule inside such a block starts and ends with its lines. */
export function expectFlush(element: Drawn) {
  const style = flat(element);
  expect(side(style)).toBe(0);
  expect(style.marginHorizontal ?? 0).toBe(0);
}
