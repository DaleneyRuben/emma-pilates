import { render } from "@testing-library/react-native";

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
});
