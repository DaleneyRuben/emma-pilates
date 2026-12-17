// Shared by the class detail specs: follow-up 337h (Option A) draws a blocked
// state as one neutral line, never the red refusal nor an off button.
import { within, type render } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

type Screen = Awaited<ReturnType<typeof render>>;

export function expectNeutralReason(screen: Screen, reason: string) {
  const notice = screen.getByTestId("session-blocked-reason");
  const words = within(notice).getByText(reason);
  expect(words).toBeOnTheScreen();
  // Never the red refusal: the words keep the ink tone.
  expect(StyleSheet.flatten(words.props.style)?.color).not.toBe("#A04640");
  expect(within(notice).queryByRole("alert")).toBeNull();
  expect(within(notice).getByTestId("glyph-info", { includeHiddenElements: true })).toBeTruthy();
}

export function expectNoCancelRow(screen: Screen) {
  expect(screen.queryByText("Cancela y vuelve a tu plan hasta")).toBeNull();
  expect(screen.queryByText("Puedes cancelar hasta")).toBeNull();
}
