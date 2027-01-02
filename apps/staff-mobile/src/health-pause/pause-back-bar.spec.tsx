import { render } from "@testing-library/react-native";
import { Dimensions } from "react-native";

import { BesideList, PauseBackBar, PauseStep } from "./pause-parts";

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual<object>("@react-navigation/native"),
  useNavigation: () => ({ goBack: jest.fn() }),
}));

const step = (
  <PauseStep>
    <PauseBackBar back="Andrea Rocha" onBack={jest.fn()} title="Pausa por salud" />
  </PauseStep>
);

// NP-boton (rule R01): a step alone on a tablet keeps a 560 pt column.
describe("the header of a health pause's step on a tablet", () => {
  beforeEach(() => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ fontScale: 1, height: 834, scale: 2, width: 1194 });
  });
  afterEach(() => jest.restoreAllMocks());

  it("starts where the step's column does when it is alone", async () => {
    const screen = await render(step);

    expect(screen.getByTestId("back-bar-block-content")).toHaveStyle({
      alignSelf: "center",
      maxWidth: 560,
    });
  });

  it("starts at the panel's edge beside the list", async () => {
    const screen = await render(<BesideList value>{step}</BesideList>);

    expect(screen.getByRole("header", { name: "Pausa por salud" })).toBeOnTheScreen();
    expect(screen.queryByTestId("back-bar-block-content")).toBeNull();
  });
});
