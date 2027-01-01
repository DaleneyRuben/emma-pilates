import { act, fireEvent } from "@testing-library/react-native";
import { AccessibilityInfo, DeviceEventEmitter, ScrollView, TextInput, View } from "react-native";

type TestInstance = Parameters<typeof fireEvent>[0];

/**
 * Opens the iPhone's keyboard over a form whose actions (`actions`, a test id)
 * stand 440 pt down it, 52 high, under a field at 280: the keyboard leaves the
 * form 366 pt. Returns where the form scrolled to, or undefined.
 */
export async function typeOverActions(form: TestInstance, actions: string) {
  const scrollTo = jest
    .spyOn(ScrollView.prototype as { scrollTo: (to: { y: number }) => void }, "scrollTo")
    .mockImplementation(() => undefined);
  scrollTo.mockClear();
  jest
    .spyOn(ScrollView.prototype, "getNativeScrollRef")
    .mockReturnValue({} as ReturnType<ScrollView["getNativeScrollRef"]>);
  jest.spyOn(globalThis, "requestAnimationFrame").mockImplementation((step) => {
    step(0);
    return 0;
  });
  jest.spyOn(View.prototype, "measureLayout").mockImplementation(function (
    this: View,
    _content,
    onSuccess,
  ) {
    if (this.props.testID === actions) onSuccess(0, 440, 358, 52);
  });
  jest.spyOn(TextInput.State, "currentlyFocusedInput").mockReturnValue({
    measureLayout: (_content: unknown, onSuccess: (...box: number[]) => void) =>
      onSuccess(0, 280, 358, 112),
  } as unknown as ReturnType<typeof TextInput.State.currentlyFocusedInput>);

  await fireEvent(form, "layout", {
    nativeEvent: { layout: { height: 366, width: 390, x: 0, y: 0 } },
    persist: () => undefined,
  });
  await act(async () => {
    DeviceEventEmitter.emit("keyboardDidShow", {
      endCoordinates: { height: 336, screenX: 0, screenY: 538, width: 402 },
    });
  });
  return scrollTo.mock.calls.at(-1)?.[0].y;
}

/** 440 + 52 + 12 of room − the 366 pt the keyboard leaves. */
export const actionsShown = 138;

/**
 * Every block can be measured, in the order the fields stand. Returns what the
 * form reads out: the sentence of the field in red it went to.
 */
export function measureInOrder() {
  let y = 0;
  jest
    .spyOn(ScrollView.prototype, "getNativeScrollRef")
    .mockReturnValue({} as ReturnType<ScrollView["getNativeScrollRef"]>);
  jest.spyOn(View.prototype, "measureLayout").mockImplementation((_frame, onSuccess) => {
    onSuccess(0, (y += 100), 358, 90);
  });
  return jest
    .spyOn(AccessibilityInfo, "announceForAccessibilityWithOptions")
    .mockImplementation(() => undefined);
}
