import type { EvaluationAvailabilityDto } from "@pilates/api-contracts";
import { render, fireEvent } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { EvaluationSlotPicker, openDays, SoleNutritionist } from "./evaluation-slot-picker";
import { dayName, firstDay, secondDay, slot } from "./evaluation-test-support";

const paid = slot("slot-1", firstDay, "09:00", { included: false, priceCentavos: 7_000 });
const free = slot("slot-2", secondDay, "10:00", { included: true, priceCentavos: 0 });

// Walkthrough finding 100: with free and paid slots on screen, each slot says
// which it is, so a Bs 70 one is never a surprise on «Confirma tu evaluación».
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

    expect(screen.getByRole("button", { name: "Horario 09:00 · Bs 70" })).toBeOnTheScreen();
    expect(screen.getByText("Bs 70")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: dayName(secondDay) }));
    expect(screen.getByRole("button", { name: "Horario 10:00 · Gratis" })).toBeOnTheScreen();
    expect(screen.getByText("Gratis")).toBeOnTheScreen();
  });

  it("adds nothing when every open slot costs the same", async () => {
    const screen = await render(
      <EvaluationSlotPicker days={[{ date: firstDay, slots: [paid] }]} onPick={jest.fn()} />,
    );

    expect(screen.getByRole("button", { name: "Horario 09:00" })).toBeOnTheScreen();
    expect(screen.queryByText("Bs 70")).toBeNull();
  });

  // CLI-063: a shorter name left its box shorter than the others of its row.
  it("draws every slot as tall as its row", async () => {
    const screen = await render(
      <EvaluationSlotPicker days={[{ date: firstDay, slots: [paid] }]} onPick={jest.fn()} />,
    );

    expect(screen.getByRole("button", { name: "Horario 09:00" })).toHaveStyle({ flexGrow: 1 });
  });

  // 344u: the strip stops inside the card and fades there, so the border
  // never cuts a day; under the last one there is no fade.
  it("fades the day strip before the card's edge", async () => {
    const screen = await render(
      <EvaluationSlotPicker days={[{ date: firstDay, slots: [paid] }]} onPick={jest.fn()} />,
    );

    const strip = screen.getByTestId("evaluation-day-strip");
    await fireEvent(strip, "layout", { nativeEvent: { layout: { height: 56, width: 300 } } });
    await fireEvent(strip, "contentSizeChange", 500, 56);
    expect(screen.getByTestId("card-strip-fade-after")).toBeOnTheScreen();
    await fireEvent(strip, "contentSizeChange", 200, 56);
    expect(screen.queryByTestId("card-strip-fade-after")).toBeNull();
  });
});

// Audit V07-01: she paid for a time after her plan's end and was refused.
describe("openDays", () => {
  const within = { ...paid, coveredByPlan: true };
  const after = { ...free, coveredByPlan: false };
  const listed = {
    days: [
      { date: firstDay, slots: [within] },
      { date: secondDay, slots: [after] },
    ],
    months: [],
    planCoversEvaluation: true,
    includedEvaluation: "none",
    priceCentavos: 7_000,
  } as const satisfies EvaluationAvailabilityDto;

  it("leaves out of a new booking the times her plan does not reach", () => {
    expect(openDays(listed, undefined, true).map((day) => day.date)).toEqual([firstDay]);
  });

  it("keeps them to move a paid one, or to look without a plan", () => {
    expect(openDays(listed).map((day) => day.date)).toEqual([firstDay, secondDay]);
  });

  it("keeps the times of a server that does not say it", () => {
    const older = { ...listed, days: [{ date: firstDay, slots: [paid] }] };
    expect(openDays(older, undefined, true)).toHaveLength(1);
  });
});

// Audit CG-12 (C13): the Nutritionist's disc is 40 pt with 14 pt initials (344j).
describe("SoleNutritionist", () => {
  it("draws a 40 pt disc with small initials", async () => {
    const screen = await render(<SoleNutritionist days={[{ date: firstDay, slots: [paid] }]} />);

    const initials = screen.getByText(/^[A-ZÁÉÍÓÚ]{2}$/);
    expect(StyleSheet.flatten(initials.props.style)).toMatchObject({ fontSize: 14 });
    let disc = initials.parent;
    while (disc && typeof disc.type !== "string") disc = disc.parent;
    expect(disc).toHaveStyle({ width: 40, height: 40 });
  });
});
