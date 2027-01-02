import { fireEvent, render } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { SegmentedTabs } from "./segmented-tabs";
import { textVariants } from "./type-scale";

const options = [
  { key: "upcoming", label: "Próximas" },
  { key: "history", label: "Historial" },
] as const;

// Follow-up 225 §9; FIX-089 (palette B): the selected segment is Rosa profundo
// with a Crema label, the others bare on a Crema track with an Arcilla border.
describe("SegmentedTabs", () => {
  it("draws a Crema track at padding 4 and radius 14 with an Arcilla border", async () => {
    const screen = await render(
      <SegmentedTabs
        accessibilityLabel="Reservas"
        onSelect={jest.fn()}
        options={options}
        selected="upcoming"
        testID="tabs"
      />,
    );

    expect(screen.getByTestId("tabs")).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderRadius: 999,
      flexDirection: "row",
      gap: 4,
      padding: 4,
    });
    expect(screen.getByTestId("tabs")).toHaveProp("accessibilityRole", "tablist");
  });

  it("fills the selected 44 pt segment in Rosa profundo and leaves the other bare", async () => {
    const screen = await render(
      <SegmentedTabs onSelect={jest.fn()} options={options} selected="upcoming" />,
    );

    const selected = screen.getByRole("tab", { name: "Próximas" });
    expect(selected).toHaveProp("accessibilityState", { selected: true });
    expect(selected).toHaveStyle({
      backgroundColor: "#93615D",
      borderRadius: 999,
      flex: 1,
      minHeight: 44,
    });
    const other = screen.getByRole("tab", { name: "Historial" });
    expect(other).toHaveProp("accessibilityState", { selected: false });
    expect(StyleSheet.flatten(other.props.style)).not.toHaveProperty("backgroundColor");
    // Follow-up 285, rule 4: boton-chico in the same weight, chosen or not.
    expect(screen.getByText("Próximas")).toHaveStyle({
      ...textVariants["boton-chico"],
      color: "#FFFDFA",
    });
    expect(screen.getByText("Historial")).toHaveStyle({
      ...textVariants["boton-chico"],
      color: "#4A4A4A",
    });
  });

  it("reports the segment pressed", async () => {
    const onSelect = jest.fn();
    const screen = await render(
      <SegmentedTabs onSelect={onSelect} options={options} selected="upcoming" />,
    );

    await fireEvent.press(screen.getByRole("tab", { name: "Historial" }));
    expect(onSelect).toHaveBeenCalledWith("history");
  });

  // S10 (FIX-028): once one way of paying is sent, the other cannot be chosen.
  it("keeps a disabled segment from being chosen and says so", async () => {
    const onSelect = jest.fn();
    const screen = await render(
      <SegmentedTabs
        onSelect={onSelect}
        options={[options[0], { ...options[1], disabled: true }]}
        selected="upcoming"
      />,
    );

    const off = screen.getByRole("tab", { name: "Historial" });
    expect(off).toHaveProp("accessibilityState", { disabled: true, selected: false });
    await fireEvent.press(off);
    expect(onSelect).not.toHaveBeenCalled();
    expect(screen.getByText("Historial")).toHaveStyle({ color: "#4A4A4A" });
  });

  // UI audit, STB-031: «Resueltos · 64» filled its third of a narrow phone.
  it("gives each segment the width its words ask, with air beside them", async () => {
    const screen = await render(
      <SegmentedTabs
        fit
        onSelect={jest.fn()}
        options={[
          { key: "new", label: "Nuevos" },
          { key: "done", label: "Resueltos · 64" },
        ]}
        selected="done"
      />,
    );

    const widest = screen.getByRole("tab", { name: "Resueltos · 64" });
    expect(widest).toHaveStyle({ flexGrow: 1, flexShrink: 1, paddingHorizontal: 4 });
    // Beside `flex` on a phone every segment came out as wide as the next.
    expect(StyleSheet.flatten(widest.props.style)).not.toHaveProperty("flex");
    // «Revisado / s»: the name stays on its one line with large letters.
    expect(screen.getByText("Resueltos · 64")).toHaveProp("numberOfLines", 1);
    expect(screen.getByText("Resueltos · 64")).toHaveProp("adjustsFontSizeToFit", true);
  });
});
