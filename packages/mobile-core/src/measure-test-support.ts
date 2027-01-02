import { AccessibilityInfo, ScrollView, View } from "react-native";

/**
 * For the forms' specs of both apps (`@pilates/mobile-core/measure-test-support`).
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
