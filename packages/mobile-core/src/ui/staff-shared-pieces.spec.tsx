import { render, screen as rendered } from "@testing-library/react-native";

import { NextClassHero } from "../booking/class-card";
import { OtherDateSheet } from "../booking/other-date-sheet";
import { ConfirmationSheet } from "./confirmation-sheet";
import { OutlinedButton } from "./outlined-button";
import { PrimaryButton } from "./primary-button";

const nothing = () => undefined;
const dates = ["2027-01-04", "2027-01-05", "2027-01-06", "2027-01-07", "2027-01-08"];

// Audit 1.7.0: the shared pieces the staff boards ask for.
describe("shared pieces for the staff boards", () => {
  // 2-95.
  it("lets a button say whom it writes to", async () => {
    await render(
      <>
        <PrimaryButton accessibilityLabel="WhatsApp a Carla Mendoza" label="WhatsApp" />
        <OutlinedButton accessibilityLabel="Llamar a Carla" label="Llamar" onPress={nothing} />
      </>,
    );
    expect(rendered.getByRole("button", { name: "WhatsApp a Carla Mendoza" })).toBeOnTheScreen();
    expect(rendered.getByRole("button", { name: "Llamar a Carla" })).toBeOnTheScreen();
  });

  // 2-154.
  it("draws the medium outlined button 48 high with radius 16", async () => {
    await render(<OutlinedButton label="Guardar en fotos" onPress={nothing} size="medium" />);
    expect(rendered.getByRole("button")).toHaveStyle({ borderRadius: 16, minHeight: 48 });
  });

  // 2-149.
  it("keeps the action's words and says under it why it waits", async () => {
    await render(
      <ConfirmationSheet
        confirmBlockedNote="Escribe un monto mayor a cero."
        confirmLabel="Usar este monto"
        onConfirm={nothing}
        onDismiss={nothing}
        title="Monto"
        visible
      />,
    );
    expect(rendered.getByRole("button", { name: "Usar este monto" })).toBeDisabled();
    expect(rendered.getByText("Usar este monto")).toBeOnTheScreen();
    expect(rendered.getByText("Escribe un monto mayor a cero.")).toHaveStyle({
      color: "#A04640",
      fontSize: 14,
    });
  });

  // 2-134.
  it("writes the places once, at the hero's foot, with the way in", async () => {
    await render(
      <NextClassHero
        eyebrow="Próxima"
        onPress={nothing}
        places="Quedan 3 lugares"
        placesAtFoot
        title="18:00 · Mat Pilates"
      />,
    );
    expect(rendered.getAllByText("Quedan 3 lugares")).toHaveLength(1);
    expect(rendered.getByTestId("next-class-hero-foot")).toHaveStyle({ marginTop: 10 });
    expect(
      rendered.getByTestId("hero-places-chevron", { includeHiddenElements: true }),
    ).toBeTruthy();
  });

  // 2-135.
  it.each([
    [undefined, [5]],
    [4 as const, [4, 1]],
  ])("lays the later days out in %p columns", async (columns, perRow) => {
    await render(
      <OtherDateSheet
        columns={columns}
        dates={dates}
        onClose={nothing}
        onSelect={nothing}
        selected=""
        testIDPrefix="day"
        visible
      />,
    );
    const rows = new Map<unknown, number>();
    for (const date of dates) {
      const row = rendered.getByTestId(`day-${date}`).parent;
      rows.set(row, (rows.get(row) ?? 0) + 1);
    }
    expect([...rows.values()]).toEqual(perRow);
  });
});
