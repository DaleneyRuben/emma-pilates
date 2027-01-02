import { act, fireEvent, screen } from "@testing-library/react-native";
import { Dimensions } from "react-native";

const window = Dimensions.get("window");

/** Type at its normal size: a card draws nothing over enlarged words (rule R06). */
export async function normalType(width = 390) {
  await act(() => Dimensions.set({ window: { ...window, fontScale: 1, width } }));
}

export async function restoreType() {
  await act(() => Dimensions.set({ window }));
}

/** Gives a rose card and the words on it their sizes, as the phone would. */
export async function measureCard(cardId: string, line: string, widest = 180, height = 190) {
  const words = screen.getByText(line);
  await fireEvent(screen.getByTestId(cardId), "layout", {
    nativeEvent: { layout: { height, width: 342, x: 0, y: 0 } },
  });
  await fireEvent(words.parent ?? words, "layout", {
    nativeEvent: { layout: { height: 110, width: 302, x: 20, y: 16 } },
  });
  await fireEvent(words, "textLayout", { nativeEvent: { lines: [{ text: line, width: widest }] } });
}
