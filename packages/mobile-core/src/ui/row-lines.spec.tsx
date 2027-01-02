import { render } from "@testing-library/react-native";
import type { ComponentType } from "react";
import { StyleSheet, View } from "react-native";

import { type RowLine, RowLines, type RowLineProps } from "./row-lines";

type Props = { action?: boolean; selected?: boolean };

const row = (rowLine: RowLine | ((props: Props) => RowLine)) =>
  Object.assign((() => <View />) as ComponentType<Props>, { rowLine });
const Fact = row("fact");
const Disc = row(50);
const Either = row(({ action }) => (action ? 0 : "fact"));

const lines = async (children: RowLineProps["children"], inset?: RowLineProps["inset"]) => {
  const screen = await render(
    <RowLines inset={inset} testID="line">
      {children}
    </RowLines>,
  );
  return screen
    .queryAllByTestId("line")
    .map((line) => StyleSheet.flatten(line.props.style).marginLeft);
};

// Follow-up 370 (owner, 2026-12-25): a line only parts two rows of one list.
describe("RowLines", () => {
  it("draws one soft line between two rows, from where the words start", async () => {
    const screen = await render(
      <RowLines testID="line">
        <Disc />
        <Disc />
        {null}
      </RowLines>,
    );

    expect(screen.getAllByTestId("line")).toHaveLength(1);
    expect(screen.getByTestId("line")).toHaveStyle({
      backgroundColor: "#EADAD6",
      height: 1,
      marginLeft: 50,
    });
  });

  it("leaves a list of label and value without lines", async () => {
    expect(await lines([<Fact key="a" />, <Fact key="b" />, <Either key="c" />])).toEqual([]);
  });

  // UI audit, STA-002: one different row drew a line between every label and value.
  it("knows a fact inside its spoken label, and parts only the row that differs", async () => {
    const spoken = (
      <View accessibilityLabel="Ventas anuladas, Bs 952" accessible key="b">
        <Fact />
      </View>
    );
    expect(await lines([<Fact key="a" />, spoken, <Fact key="c" />])).toEqual([]);
    expect(await lines([<Fact key="a" />, <Fact key="b" />, <Disc key="c" />])).toEqual([50]);
  });

  it("parts a fact from a row that opens something", async () => {
    expect(await lines([<Fact key="a" />, <Either action key="b" />, <Disc key="c" />])).toEqual([
      0, 50,
    ]);
  });

  it("leaves the chosen row's colour to part it", async () => {
    expect(
      await lines([
        <Disc key="a" />,
        <Disc key="b" />,
        <Disc key="c" selected />,
        <Disc key="d" />,
        <Disc key="e" />,
      ]),
    ).toEqual([50, 50]);
  });

  it("takes the list's own inset, or none, for rows that do not say", async () => {
    expect(await lines([<View key="a" />, <View key="b" />])).toEqual([0]);
    expect(await lines([<View key="a" />, <View key="b" />], 32)).toEqual([32]);
    expect(await lines([<Disc key="a" />, <Disc key="b" />], "fact")).toEqual([]);
  });
});
