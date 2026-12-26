import { render } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { StyleSheet, type ViewStyle } from "react-native";

import { BranchCard } from "./branch-chips";
import { RowCard } from "./card-pieces";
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

// Follow-ups 344u and 370 (owner, 2026-12-25): rows start and end with the
// content; only two rows of one list have a line between them.
describe("finished Staff blocks", () => {
  const rows: [string, ReactElement][] = [
    ["a person row", <PersonRow key="1" name="Ana" onPress={open} testID="row" />],
    ["a plain row", <PlainRow icon="pin" key="2" label="Uno" onPress={open} testID="row" />],
    ["the mistake row", <MistakeRow key="4" onPress={open} testID="row" />],
  ];

  it.each(rows)("starts and ends %s with the content, the arrow's tip included", async (_, row) => {
    const screen = await render(row);

    const style = flat(screen.getByTestId("row"));
    expect(style.paddingHorizontal ?? style.padding ?? 0).toBe(0);
    expect(flat(screen.getByTestId("chevron", hidden)).marginRight).toBeLessThan(-4);
  });

  it("keeps the chosen person's words inside the filled row", async () => {
    const screen = await render(<PersonRow name="Ana" onPress={open} selected testID="row" />);

    expect(screen.getByTestId("row")).toHaveStyle({ paddingHorizontal: 16 });
  });

  it("draws a soft line between two rows, from where their words start", async () => {
    const screen = await render(
      <PlainRowGroup>
        <PlainRow icon="pin" label="Uno" onPress={open} />
        <PlainRow icon="pin" label="Dos" onPress={open} />
      </PlainRowGroup>,
    );

    expect(screen.getByTestId("row-hairline")).toHaveStyle({
      backgroundColor: "#EADAD6",
      height: 1,
      marginLeft: 50,
    });
  });

  it("draws no line between labels and their values", async () => {
    const screen = await render(
      <RowCard>
        <ValueRow compact label="Clase" value="Mat" />
        <ValueRow compact label="Sucursal" value="Centro" />
      </RowCard>,
    );

    expect(screen.queryByTestId("row-card-hairline")).toBeNull();
  });

  it("starts and ends a fact with the content", async () => {
    const screen = await render(<ValueRow compact label="Clase" value="Mat" />);

    expect(flat(screen.getByTestId("value-row")).paddingHorizontal).toBeUndefined();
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
