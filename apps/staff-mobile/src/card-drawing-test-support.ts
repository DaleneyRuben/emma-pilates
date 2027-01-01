import { act, fireEvent, type render } from "@testing-library/react-native";
import { Dimensions } from "react-native";

type Screen = Awaited<ReturnType<typeof render>>;
type Node = ReturnType<Screen["getByText"]>;

/**
 * A rose card's drawing waits for the card's and its words' measures, and for
 * type of a normal size (R06). Jest lays nothing out, so this says them both.
 */
export async function measureCard(words: Node) {
  const window = Dimensions.get("window");
  await act(() => Dimensions.set({ window: { ...window, fontScale: 1, width: 390 } }));
  await fireEvent(words, "textLayout", { nativeEvent: { lines: [{ text: "", width: 150 }] } });
  const measured: Node[] = [];
  for (let node: Node | null = words; node !== null; node = node.parent)
    if (typeof node.props.onLayout === "function") measured.push(node);
  const [block, card] = measured;
  if (block === undefined || card === undefined) throw new Error("The card measures nothing");
  await fireEvent(block, "layout", {
    nativeEvent: { layout: { height: 80, width: 230, x: 20, y: 20 } },
  });
  await fireEvent(card, "layout", {
    nativeEvent: { layout: { height: 190, width: 358, x: 0, y: 0 } },
  });
  return () => act(() => Dimensions.set({ window }));
}
