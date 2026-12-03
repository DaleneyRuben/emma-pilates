import { render, fireEvent } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { EvaluationSlotPicker, SoleNutritionist } from "./evaluation-slot-picker";
import { dayName, firstDay, secondDay, slot } from "./evaluation-test-support";

const paid = slot("slot-1", firstDay, "09:00", { included: false, priceCentavos: 7_000 });
const free = slot("slot-2", secondDay, "10:00", { included: true, priceCentavos: 0 });

// Walkthrough finding 100: with free and paid slots on screen, each slot says
// which it is, so a Bs 70 one is never a surprise on «Confirma tu cita».
describe("EvaluationSlotPicker prices", () => {
  it("marks each slot «Gratis» or its price when both kinds are open", async () => {
    const screen = await render(
      <EvaluationSlotPicker
        days={[
          { date: firstDay, slots: [paid] },
          { date: secondDay, slots: [free] },
        ]}
        onPick={jest.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Turno 09:00 · Bs 70" })).toBeOnTheScreen();
    expect(screen.getByText("Bs 70")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: dayName(secondDay) }));
    expect(screen.getByRole("button", { name: "Turno 10:00 · Gratis" })).toBeOnTheScreen();
    expect(screen.getByText("Gratis")).toBeOnTheScreen();
  });

  it("adds nothing when every open slot costs the same", async () => {
    const screen = await render(
      <EvaluationSlotPicker days={[{ date: firstDay, slots: [paid] }]} onPick={jest.fn()} />,
    );

    expect(screen.getByRole("button", { name: "Turno 09:00" })).toBeOnTheScreen();
    expect(screen.queryByText("Bs 70")).toBeNull();
  });

  // Audit row 33 (kit `tira-de-dias`): the strip reaches the card's edge, so
  // a day past the width peeks out there instead of being cut in the padding.
  it("lets the day strip run to the card's edge", async () => {
    const screen = await render(
      <EvaluationSlotPicker days={[{ date: firstDay, slots: [paid] }]} onPick={jest.fn()} />,
    );

    const strip = screen.getByTestId("evaluation-day-strip");
    expect(strip).toHaveStyle({ marginRight: -16 });
    expect(StyleSheet.flatten(strip.props.contentContainerStyle)).toMatchObject({
      paddingRight: 16,
    });
  });
});

// Audit CG-12 (C13): the Nutritionist's disc is 40 pt with 12 pt initials.
describe("SoleNutritionist", () => {
  it("draws a 40 pt disc with small initials", async () => {
    const screen = await render(<SoleNutritionist days={[{ date: firstDay, slots: [paid] }]} />);

    const initials = screen.getByText(/^[A-ZÁÉÍÓÚ]{2}$/);
    expect(StyleSheet.flatten(initials.props.style)).toMatchObject({ fontSize: 12 });
    let disc = initials.parent;
    while (disc && typeof disc.type !== "string") disc = disc.parent;
    expect(disc).toHaveStyle({ width: 40, height: 40 });
  });
});
