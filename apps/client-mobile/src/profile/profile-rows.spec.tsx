import { render } from "@testing-library/react-native";
import { Dimensions } from "react-native";

import { ProfileRow } from "./profile-rows";

// UI audit, CLI-065: on the narrowest phone with large type «Notificaciones» broke beside its value.
describe("a Perfil row with a value", () => {
  afterEach(() => jest.restoreAllMocks());

  it.each([
    ["beside the label", 1, "center" as const],
    ["under the label", 1.3, "flex-start" as const],
  ])("draws it %s", async (_where, fontScale, alignSelf) => {
    jest.spyOn(Dimensions, "get").mockReturnValue({ fontScale, height: 640, scale: 2, width: 320 });
    const screen = await render(
      <ProfileRow icon="bell" label="Notificaciones" onPress={jest.fn()} pill value="3 sin leer" />,
    );

    expect(screen.getByText("3 sin leer")).toBeOnTheScreen();
    expect(screen.getByTestId("profile-row-pill")).toHaveStyle({ alignSelf });
  });
});
