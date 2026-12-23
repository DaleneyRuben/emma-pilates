import { Text } from "@pilates/mobile-core";
import { render } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { StyleSheet, type ViewStyle } from "react-native";

import { AllClearCard } from "./all-clear-card";
import { BranchCard } from "./branch-chips";
import { RowCard } from "./card-pieces";
import { ClassDayCards } from "./class-day-cards";
import { DayStrip } from "./day-strip";
import { FilterChips } from "./filter-chips";
import { MistakeRow } from "./mistake-row";
import { PersonRow } from "./person-row";
import { PlainRow, PlainRowGroup } from "./plain-rows";
import { ValueRow } from "./value-row";

const hidden = { includeHiddenElements: true };
const flat = (node: { props: { style?: unknown } }): ViewStyle =>
  StyleSheet.flatten(node.props.style as ViewStyle);
const open = jest.fn();

// Follow-up 344u (owner, 2026-12-22): what stays between lines starts and ends
// with them, a block with options has no lines, two near lines are one.
describe("finished Staff blocks", () => {
  const rows: [string, ReactElement][] = [
    ["a person row", <PersonRow key="1" name="Ana" onPress={open} testID="row" />],
    ["a plain row", <PlainRow icon="pin" key="2" label="Uno" onPress={open} testID="row" />],
    ["the all clear", <AllClearCard key="3" message="Nada" onPress={open} testID="row" />],
    ["the mistake row", <MistakeRow key="4" onPress={open} testID="row" />],
  ];

  it.each(rows)("starts and ends %s with its lines, the arrow's tip included", async (_, row) => {
    const screen = await render(row);

    const style = flat(screen.getByTestId("row"));
    expect(style.paddingHorizontal ?? style.padding ?? 0).toBe(0);
    expect(flat(screen.getByTestId("chevron", hidden)).marginRight).toBeLessThan(-4);
  });

  it("keeps the chosen person's words inside the filled row", async () => {
    const screen = await render(<PersonRow name="Ana" onPress={open} selected testID="row" />);

    expect(screen.getByTestId("row")).toHaveStyle({ paddingHorizontal: 16 });
  });

  it("runs the rules between rows from side to side", async () => {
    const screen = await render(
      <PlainRowGroup>
        <PlainRow label="Uno" />
        <PlainRow label="Dos" />
      </PlainRowGroup>,
    );

    expect(flat(screen.getByTestId("row-hairline")).marginHorizontal).toBeUndefined();
  });

  it("starts and ends a fact with its lines", async () => {
    const screen = await render(<ValueRow compact label="Clase" value="Mat" />);

    expect(flat(screen.getByTestId("value-row")).paddingHorizontal).toBeUndefined();
  });

  it("shares one line between two blocks of rows", async () => {
    const screen = await render(
      <RowCard joined testID="second">
        <Text variant="cuerpo">Uno</Text>
      </RowCard>,
    );
    expect(screen.getByTestId("second")).toHaveStyle({ borderTopWidth: 0, marginTop: -10 });
  });

  it("joins the cancelled classes to the day's list, not to its label", async () => {
    const day = (rowsOfDay: ReactElement[]) => (
      <ClassDayCards
        cancelledListTestID="cancelled"
        cancelledRows={[
          <Text key="1" variant="cuerpo">
            {"09:00"}
          </Text>,
        ]}
        label="Hoy"
        rows={rowsOfDay}
      />
    );
    const screen = await render(
      day([
        <Text key="2" variant="cuerpo">
          {"10:00"}
        </Text>,
      ]),
    );
    expect(screen.getByTestId("cancelled-fold")).toHaveStyle({ borderTopWidth: 0 });

    await screen.rerender(day([]));
    expect(screen.getByTestId("cancelled-fold")).toHaveStyle({ borderTopWidth: 1 });
  });

  it("draws the branch's options without lines", async () => {
    const screen = await render(
      <BranchCard
        label="Sucursal"
        onSelect={open}
        options={[
          { id: "a", name: "Achumani" },
          { id: "b", name: "Centro" },
        ]}
        selectedId="a"
        testIDPrefix="branch"
      />,
    );

    const card = flat(screen.getByText("Sucursal").parent as never);
    expect(card.borderTopWidth).toBeUndefined();
    expect(card.paddingHorizontal ?? card.padding).toBeUndefined();
  });

  it("outlines the days only on their closed card", async () => {
    const strip = (outlined: boolean) => (
      <DayStrip
        dates={["2026-11-23", "2026-11-24"]}
        onSelect={open}
        outlined={outlined}
        selected="2026-11-23"
        testIDPrefix="day"
        today="2026-11-23"
      />
    );
    const screen = await render(strip(true));
    expect(screen.getByTestId("day-2026-11-24")).toHaveStyle({
      borderColor: "#DABDB8",
      borderWidth: 1,
    });

    await screen.rerender(strip(false));
    expect(flat(screen.getByTestId("day-2026-11-24")).borderWidth).toBe(0);
  });

  it("fades the filters of a closed card, not the loose ones", async () => {
    const chips = (cardInset?: number) => (
      <FilterChips
        cardInset={cardInset}
        onSelect={open}
        options={[{ id: "all", label: "Todas" }]}
        selected="all"
        testID="chips"
      />
    );
    const screen = await render(chips(12));
    expect(flat(screen.getByTestId("chips").parent as never).marginRight).toBe(-4);

    await screen.rerender(chips());
    expect(flat(screen.getByTestId("chips")).marginRight).toBeUndefined();
  });
});
