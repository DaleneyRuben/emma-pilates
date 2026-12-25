import { fireEvent, render } from "@testing-library/react-native";

import { Chip } from "./chip";
import { FormField } from "./form-field";
import { PrimaryButton } from "./primary-button";
import { Bone, BoneMainCard } from "./skeleton";

// Follow-up 344j, pieces the 1.7.0 look had not reached (audit 1-03, 1-05).
describe("The 1.7.0 look of the shared pieces", () => {
  it("draws the loading blocks in #EFE1DD, over Rosa empolvado for the main card", async () => {
    const screen = await render(
      <>
        <Bone height={12} testID="bone" width={40} />
        <BoneMainCard />
      </>,
    );
    const hidden = { includeHiddenElements: true };

    expect(screen.getByTestId("bone", hidden)).toHaveStyle({ backgroundColor: "#EFE1DD" });
    expect(screen.getByTestId("skeleton-main-card", hidden)).toHaveStyle({
      backgroundColor: "#DABDB8",
    });
  });

  it("keeps Bold 19 for the solid button and SemiBold 16 for an ending action", async () => {
    const screen = await render(
      <>
        <PrimaryButton label="Reservar" onPress={jest.fn()} />
        <PrimaryButton label="Cancelar reserva" onPress={jest.fn()} tone="error" />
      </>,
    );

    expect(screen.getByText("Reservar")).toHaveStyle({ fontSize: 19 });
    expect(screen.getByText("Cancelar reserva")).toHaveStyle({
      fontFamily: "FiraSans_600SemiBold",
      fontSize: 16,
    });
  });

  // 1-35 (C01b3, C01b4)
  it("marks the field being written with a 2 pt Plomo border", async () => {
    const screen = await render(<FormField label="Correo" testID="mail" />);
    const field = screen.getByTestId("mail");

    expect(field).toHaveStyle({ borderWidth: 1 });
    await fireEvent(field, "focus");
    expect(field).toHaveStyle({ borderColor: "#4A4A4A", borderWidth: 2 });
    await fireEvent(field, "blur");
    expect(field).toHaveStyle({ borderWidth: 1 });
  });

  // 1-30 (C01b5, follow-up 349)
  it("dashes the answers a valid code locked, not the one it chose", async () => {
    const screen = await render(
      <>
        <Chip disabled label="Instagram" onPress={jest.fn()} selected={false} />
        <Chip disabled label="Una amiga" onPress={jest.fn()} selected />
      </>,
    );

    expect(screen.getByRole("button", { name: "Instagram" })).toHaveStyle({
      borderStyle: "dashed",
    });
    expect(screen.getByRole("button", { name: "Una amiga" })).not.toHaveStyle({
      borderStyle: "dashed",
    });
  });
});
