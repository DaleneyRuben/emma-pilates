import { render, within } from "@testing-library/react-native";

import { Dimensions, StyleSheet } from "react-native";

import { EvaluationSlotPicker } from "./evaluation-slot-picker";

const slot = (id: string, date: string, time: string) => ({
  bookable: true,
  branchId: "branch-1",
  branchName: "Centro",
  durationMinutes: 45,
  endsAt: `${date}T${time}:45.000Z`,
  id,
  included: true,
  nutritionistName: "Gabriela Flores",
  priceCentavos: 0,
  startsAt: `${date}T${time}:00.000Z`,
});

// CLI-063 (device round): «Equipetrol» parted in two on a 320 pt phone at 1.3.
describe("The turnos that name their branch", () => {
  afterEach(() => jest.restoreAllMocks());

  it.each([
    { column: "50%", fontScale: 1.3, width: 320 },
    { column: "33.33%", fontScale: 1, width: 320 },
    { column: "33.33%", fontScale: 1.3, width: 390 },
  ])("take $column each at $width pt with text at $fontScale", async (phone) => {
    jest.spyOn(Dimensions, "get").mockReturnValue({ ...phone, height: 569, scale: 2 });
    const there = { ...slot("slot-2", "2026-12-01", "14:00"), branchId: "branch-2" };
    const screen = await render(
      <EvaluationSlotPicker
        days={[
          {
            date: "2026-12-01",
            slots: [slot("slot-1", "2026-12-01", "13:00"), { ...there, branchName: "Equipetrol" }],
          },
        ]}
        onPick={jest.fn()}
      />,
    );

    const turno = screen.getByRole("button", { name: "Horario 10:00 · Equipetrol" });
    expect(StyleSheet.flatten(turno.parent?.props.style)).toMatchObject({ width: phone.column });
  });
});

// FIX-089 (palette B chips): the chosen day is Rosa profundo with Crema
// labels, the other days and the turnos Crema with an Arcilla outline.
describe("The Evaluation day and turno chips", () => {
  it("draws the chosen day solid and the rest outlined", async () => {
    const screen = await render(
      <EvaluationSlotPicker
        days={[
          { date: "2026-12-01", slots: [slot("slot-1", "2026-12-01", "13:00")] },
          { date: "2026-12-02", slots: [slot("slot-2", "2026-12-02", "14:00")] },
        ]}
        onPick={jest.fn()}
      />,
    );

    const [chosen, other] = screen
      .getAllByRole("button")
      .filter((button) => button.props.accessibilityState?.selected !== undefined);
    expect(chosen).toHaveStyle({ backgroundColor: "#93615D" });
    expect(within(chosen!).getByText("1")).toHaveStyle({ color: "#FFFDFA" });
    expect(other).toHaveStyle({ backgroundColor: "#FFFDFA", borderColor: "#C8A09D" });
    // C13 (audit CG-07): every slot box is white with the 400 outline.
    expect(screen.getByRole("button", { name: /^Horario 09:00/ })).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderColor: "#C8A09D",
      borderWidth: 1.5,
    });
  });
});
