import { fireEvent, render } from "@testing-library/react-native";

import { AttendanceChoice } from "./attendance-choice";

// Redesign round 2 (glossary §3.7, E-I06, N01a, D41): staff mark attendance
// with one pair, «Asistió» / «Faltó», 44 pt pills with the chosen one filled.
describe("AttendanceChoice", () => {
  it("offers «Asistió» and «Faltó» as 44 pt pills named for the client", async () => {
    const onChoose = jest.fn();
    const screen = await render(
      <AttendanceChoice name="Mariana Peña" onChoose={onChoose} outcome={undefined} />,
    );

    const attended = screen.getByRole("button", { name: "Mariana Peña: Asistió" });
    expect(attended).toHaveStyle({ borderRadius: 999, minHeight: 44, minWidth: 58 });
    expect(attended).not.toBeSelected();
    expect(screen.getByText("Faltó")).toHaveStyle({ fontSize: 12 });
    await fireEvent.press(screen.getByRole("button", { name: "Mariana Peña: Faltó" }));
    expect(onChoose).toHaveBeenCalledWith("no_show");
  });

  it("fills the chosen answer in rosa profundo with white words", async () => {
    const screen = await render(
      <AttendanceChoice
        name="Mariana Peña"
        onChoose={jest.fn()}
        outcome="attended"
        testIDFor={(outcome) => `roster-${outcome}-b1`}
      />,
    );

    const attended = screen.getByTestId("roster-attended-b1");
    expect(attended).toHaveStyle({ backgroundColor: "#93615D" });
    expect(attended).toBeSelected();
    expect(screen.getByText("Asistió")).toHaveStyle({ color: "#FFFBFB" });
    expect(screen.getByTestId("roster-no_show-b1")).toHaveStyle({ backgroundColor: "#FFFBFB" });
  });

  it("locks both answers while disabled", async () => {
    const onChoose = jest.fn();
    const screen = await render(
      <AttendanceChoice disabled name="Mariana Peña" onChoose={onChoose} outcome={undefined} />,
    );

    await fireEvent.press(screen.getByRole("button", { name: "Mariana Peña: Asistió" }));
    expect(onChoose).not.toHaveBeenCalled();
  });

  // N01a, N12, N13a: on the dark card the pair draws white outlines, 76 wide,
  // and the chosen one is filled white with rosa profundo words.
  it("draws the pair on dark when asked", async () => {
    const screen = await render(
      <AttendanceChoice name="Mariana Peña" onChoose={jest.fn()} outcome="no_show" tone="onDark" />,
    );

    const missed = screen.getByRole("button", { name: "Mariana Peña: Faltó" });
    expect(missed).toHaveStyle({ backgroundColor: "#FFFBFB", minHeight: 44, minWidth: 76 });
    expect(screen.getByText("Faltó")).toHaveStyle({ color: "#93615D" });
    expect(screen.getByRole("button", { name: "Mariana Peña: Asistió" })).toHaveStyle({
      borderColor: "rgba(255,251,251,0.75)",
    });
    expect(screen.getByText("Asistió")).toHaveStyle({ color: "#FFFBFB" });
  });
});
