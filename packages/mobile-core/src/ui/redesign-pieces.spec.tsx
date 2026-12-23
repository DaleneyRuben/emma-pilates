import { fireEvent, render } from "@testing-library/react-native";
import { processColor } from "react-native";

import { ClassThumb, ListRow, PlanRing, PlanRingCard } from "./redesign-pieces";
import { textVariants } from "./type-scale";

// Redesign (kit `parts.cjs`): the plan's ring says what the total is (rule 20).
describe("PlanRing", () => {
  it("draws the figure, «de» the total, and names both for a screen reader", async () => {
    const screen = await render(<PlanRing left={35} of={36} />);

    expect(screen.getByRole("image", { name: "35 de 36" })).toHaveStyle({ height: 72, width: 72 });
    expect(screen.getByText("35")).toHaveStyle(textVariants.cifra);
    expect(screen.getByText("de 36")).toHaveStyle(textVariants.pastilla);
  });

  // Audit row 38: the ring does not grow with the text size, so «21 de 24»
  // stays inside its stroke at the largest size.
  it("keeps its words the ring's size at any text size", async () => {
    const screen = await render(<PlanRing left={21} of={24} />);

    expect(screen.getByText("21")).toHaveProp("allowFontScaling", false);
    expect(screen.getByText("de 24")).toHaveProp("allowFontScaling", false);
  });

  // Owner decision 344o #3: on a rose card the ring has no disc and draws in cacao.
  it("draws its arc and words in cacao on a rose card", async () => {
    const screen = await render(<PlanRing left={5} of={10} onRose />);

    expect(screen.getByTestId("plan-ring-arc", { includeHiddenElements: true })).toHaveProp(
      "stroke",
      { payload: processColor("#6A4643"), type: 0 },
    );
    expect(screen.getByText("5")).toHaveStyle({ color: "#6A4643" });
    expect(screen.getByText("de 10")).toHaveStyle({ color: "#6A4643" });
  });

  it("fills the arc in proportion and never past the whole circle", async () => {
    const half = await render(<PlanRing left={5} of={10} />);
    const arc = half.getByTestId("plan-ring-arc", { includeHiddenElements: true });
    const circumference = 2 * Math.PI * 31;
    expect(arc).toHaveProp("strokeDasharray", [
      (circumference / 2).toFixed(1),
      circumference.toFixed(1),
    ]);

    const over = await render(<PlanRing left={12} of={10} />);
    const full = over.getByTestId("plan-ring-arc", { includeHiddenElements: true });
    expect(full).toHaveProp("strokeDasharray", [
      circumference.toFixed(1),
      circumference.toFixed(1),
    ]);
  });
});

// Rule 16: a class's row starts with the drawing of its type in a 48 pt disc.
describe("ClassThumb", () => {
  it("draws the type's figure in a 48 pt rosa 100 disc", async () => {
    const screen = await render(<ClassThumb classType="Mat Pilates" />);

    expect(screen.getByTestId("class-thumb")).toHaveStyle({
      backgroundColor: "#EFE1DD",
      borderRadius: 24,
      height: 48,
      width: 48,
    });
    expect(screen.getByTestId("class-thumb-figure")).toHaveStyle({ width: 58 });
  });
});

// Rule 16: main fact on top, detail below, state on the right, chevron if it opens.
describe("ListRow", () => {
  it("puts the title over the detail, the state on the right and a chevron when it opens", async () => {
    const onPress = jest.fn();
    const screen = await render(
      <ListRow
        detail="Sala 1 · Lucía"
        onPress={onPress}
        state="1 lugar"
        stateTone="solid"
        title="09:00 Mat Pilates"
      />,
    );

    expect(screen.getByText("09:00 Mat Pilates")).toHaveStyle(textVariants["titulo-fila"]);
    expect(screen.getByText("Sala 1 · Lucía")).toHaveStyle(textVariants.secundario);
    expect(screen.getByText("1 lugar")).toBeOnTheScreen();
    expect(screen.getByTestId("list-row-chevron", { includeHiddenElements: true })).toBeTruthy();
    await fireEvent.press(screen.getByRole("button"));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("is plain and reaches 48 pt when it opens nothing", async () => {
    const screen = await render(<ListRow title="Plan actual" />);

    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByTestId("list-row")).toHaveStyle({ minHeight: 48 });
    expect(screen.queryByTestId("list-row-chevron", { includeHiddenElements: true })).toBeNull();
  });
});

describe("ClassThumb proportions", () => {
  it("draws the plank at its own height, not half its width", async () => {
    const screen = await render(<ClassThumb classType="Cadillac" />);

    expect(screen.getByTestId("class-thumb-figure")).toHaveStyle({ width: 38 });
    expect(screen.getByTestId("class-thumb-figure").props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ height: 38 * (298 / 320) })]),
    );
  });
});

describe("PlanRingCard", () => {
  it("draws the ring, the eyebrow, the name, the line and a solid state, and opens the plan", async () => {
    const onPress = jest.fn();
    const screen = await render(
      <PlanRingCard
        accessibilityLabel="Plan actual, Trimestral 36 clases"
        eyebrow="Plan actual"
        left={6}
        lines={["Vence el dom 29 nov"]}
        name="Trimestral 36 clases"
        of={36}
        onPress={onPress}
        state="Por vencer"
      />,
    );

    expect(screen.getByRole("image", { name: "6 de 36" })).toBeOnTheScreen();
    expect(screen.getByText("Plan actual")).toHaveStyle(textVariants.etiqueta);
    expect(screen.getByText("Por vencer")).toHaveStyle({ color: "#FFFDFA" });
    expect(screen.getByTestId("plan-ring-card")).toHaveStyle({ backgroundColor: "#FFFDFA" });
    await fireEvent.press(
      screen.getByRole("button", { name: "Plan actual, Trimestral 36 clases" }),
    );
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
