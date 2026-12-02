import { fireEvent, render } from "@testing-library/react-native";

import { ClassThumb, ListRow, PlanRing } from "./redesign-pieces";
import { textVariants } from "./type-scale";

// Redesign (kit `parts.cjs`): the plan's ring says what the total is (rule 20).
describe("PlanRing", () => {
  it("draws the figure, «de» the total, and names both for a screen reader", async () => {
    const screen = await render(<PlanRing of={36} used={35} />);

    expect(screen.getByRole("image", { name: "35 de 36" })).toHaveStyle({ height: 72, width: 72 });
    expect(screen.getByText("35")).toHaveStyle(textVariants.cifra);
    expect(screen.getByText("de 36")).toHaveStyle(textVariants.pastilla);
  });

  it("fills the arc in proportion and never past the whole circle", async () => {
    const half = await render(<PlanRing of={10} used={5} />);
    const arc = half.getByTestId("plan-ring-arc", { includeHiddenElements: true });
    const circumference = 2 * Math.PI * 31;
    expect(arc).toHaveProp("strokeDasharray", [
      (circumference / 2).toFixed(1),
      circumference.toFixed(1),
    ]);

    const over = await render(<PlanRing of={10} used={12} />);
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
      backgroundColor: "#F9E7DF",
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
