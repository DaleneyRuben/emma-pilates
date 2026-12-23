import { render } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { StyleSheet, type ViewStyle } from "react-native";

import {
  ClassRow,
  invoiceChoiceFrom,
  InvoiceDataCard,
  SessionCard,
  StartDateStrip,
} from "../index";
import { IconRow } from "./icon-row";
import { ListRow } from "./redesign-pieces";
import { joinedCard, surfaces, underCard } from "./tokens";

const hidden = { includeHiddenElements: true };
const flat = (node: { props: { style?: unknown } }): ViewStyle =>
  StyleSheet.flatten(node.props.style as ViewStyle);

/** The left and right padding a style ends up with. */
const sides = ({ padding, paddingHorizontal, paddingLeft, paddingRight }: ViewStyle) => [
  paddingLeft ?? paddingHorizontal ?? padding ?? 0,
  paddingRight ?? paddingHorizontal ?? padding ?? 0,
];

// Follow-up 344u (owner, 2026-12-22): what stays between lines starts and ends
// with them, a block with wide controls has no lines, two near lines are one.
describe("finished blocks", () => {
  const open = jest.fn();
  const rows: [string, ReactElement][] = [
    ["an icon row", <IconRow chevron icon="pin" key="1" label="Uno" onPress={open} testID="row" />],
    ["a list row", <ListRow key="2" onPress={open} testID="row" title="Uno" />],
    ["a class row", <ClassRow key="3" onPress={open} testID="row" time="16:00" title="Mat" />],
    [
      "a session card",
      <SessionCard
        accessibilityLabel="Mat"
        key="4"
        onPress={open}
        testID="row"
        time="16:00"
        title="Mat"
        trainerName="Emma"
      />,
    ],
  ];

  it.each(rows)("starts and ends %s with its lines, the arrow's tip included", async (_, row) => {
    const screen = await render(row);

    expect(sides(flat(screen.getByTestId("row")))).toEqual([0, 0]);
    const arrow = screen.getByTestId(/chevron$/, hidden);
    expect(flat(arrow).marginRight).toBeLessThan(-4);
  });

  it("keeps the padding of a class on its own closed card and of the chosen one", async () => {
    const screen = await render(
      <>
        <ClassRow onPress={open} testID="tile" tile time="16:00" title="Mat" />
        <ClassRow onPress={open} selected testID="chosen" time="17:00" title="Mat" />
      </>,
    );

    expect(sides(flat(screen.getByTestId("tile")))).toEqual([12, 12]);
    expect(flat(screen.getByTestId("chevron", hidden)).marginRight).toBeUndefined();
    expect(sides(flat(screen.getByTestId("chosen")))).toEqual([16, 16]);
  });

  it("names the block without lines and the two ways to join near lines", () => {
    expect(surfaces.controls).toEqual({ backgroundColor: "transparent", paddingTop: 6 });
    expect(joinedCard()).toEqual({ borderTopWidth: 0, marginTop: -10 });
    expect(joinedCard(14)).toEqual({ borderTopWidth: 0, marginTop: -14 });
    expect(underCard).toEqual({ borderTopWidth: 0 });
  });

  it("draws the invoice's choices and fields without lines or side padding", async () => {
    const screen = await render(
      <InvoiceDataCard
        noInvoiceNote="Tu compra se registra sin datos de factura."
        onChange={open}
        prefilledNote="Usamos los datos de tu última compra."
        value={invoiceChoiceFrom(null)}
      />,
    );

    const block = flat(screen.getByTestId("invoice-data-card"));
    expect(block).toMatchObject({ backgroundColor: "transparent", paddingTop: 6 });
    expect(block.borderTopWidth).toBeUndefined();
    expect(sides(block)).toEqual([0, 0]);
  });

  it("outlines the days of «Empieza» only on their closed card", async () => {
    const options = [
      { date: "2026-11-02", label: "HOY" },
      { date: "2026-11-03", label: "MAR" },
    ] as never;
    const strip = (inCard: boolean) => (
      <StartDateStrip inCard={inCard} onSelect={open} options={options} selected="2026-11-02" />
    );
    const screen = await render(strip(true));
    expect(screen.getByTestId("start-date-2026-11-03")).toHaveStyle({
      borderColor: "#DABDB8",
      borderWidth: 1,
    });
    // As wide as the others, so choosing a day moves nothing.
    expect(screen.getByTestId("start-date-2026-11-02")).toHaveStyle({
      borderColor: "#93615D",
      borderWidth: 1,
    });

    await screen.rerender(strip(false));
    expect(flat(screen.getByTestId("start-date-2026-11-03")).borderWidth).toBeUndefined();
  });
});
