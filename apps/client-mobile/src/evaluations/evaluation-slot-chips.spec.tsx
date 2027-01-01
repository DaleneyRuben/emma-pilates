import { render, within } from "@testing-library/react-native";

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
