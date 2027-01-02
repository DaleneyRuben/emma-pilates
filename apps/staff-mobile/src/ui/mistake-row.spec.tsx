import { fireEvent, render } from "@testing-library/react-native";

import { MistakeReported, MistakeRow, mistakeReportedTitle } from "./mistake-row";

const now = new Date("2026-11-27T16:00:00.000Z"); // 12:00 in La Paz

// Redesign round 2 (design principles §1.6, option A; E-P06, E-P08a, E-C15):
// «¿Te equivocaste?» is a small row at the bottom of the summary card, and
// once sent, a notice says when and what.
describe("MistakeRow", () => {
  it("asks «¿Te equivocaste?» and opens «Avisar a administración ›»", async () => {
    const onPress = jest.fn();
    const screen = await render(<MistakeRow onPress={onPress} testID="sale-mistake" />);

    expect(screen.getByText("¿Te equivocaste?")).toHaveStyle({ fontSize: 16 });
    expect(screen.getByText("Avisar a administración")).toHaveStyle({ fontSize: 16 });
    expect(screen.getByTestId("chevron", { includeHiddenElements: true })).toBeOnTheScreen();
    const row = screen.getByRole("button", { name: "¿Te equivocaste? Avisar a administración" });
    // CRU-025: on a narrow phone «Avisar a administración» goes under it, whole.
    expect(row).toHaveStyle({ flexWrap: "wrap", minHeight: 44 });
    await fireEvent.press(row);
    expect(onPress).toHaveBeenCalled();
  });
});

describe("mistakeReportedTitle", () => {
  it("says the hour for today and the date for another day", () => {
    expect(mistakeReportedTitle("2026-11-27T14:15:00.000Z", now)).toBe(
      "Avisaste a administración hoy, 10:15",
    );
    expect(mistakeReportedTitle("2026-11-03T14:15:00.000Z", now)).toBe(
      "Avisaste a administración el 3 nov",
    );
  });
});

describe("MistakeReported", () => {
  it("says when it was sent and quotes the reason", async () => {
    const screen = await render(
      <MistakeReported
        now={now}
        reason="Cobré el plan de 8 clases y era el de 4."
        reportedAt="2026-11-27T14:15:00.000Z"
        testID="sale-mistake-reported"
      />,
    );

    expect(screen.getByText("Avisaste a administración hoy, 10:15")).toBeOnTheScreen();
    expect(screen.getByText("«Cobré el plan de 8 clases y era el de 4.»")).toBeOnTheScreen();
    expect(screen.getByTestId("sale-mistake-reported")).toHaveStyle({
      backgroundColor: "#FAF7F2",
      borderColor: "#DABDB8",
    });
  });

  it("leaves the quote out when there is no reason", async () => {
    const screen = await render(
      <MistakeReported now={now} reportedAt="2026-11-03T14:15:00.000Z" />,
    );

    expect(screen.getByText("Avisaste a administración el 3 nov")).toBeOnTheScreen();
    expect(screen.queryByText(/«/)).toBeNull();
  });
});
