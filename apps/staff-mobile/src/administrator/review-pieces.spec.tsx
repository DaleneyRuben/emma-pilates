import { cleanup, render } from "@testing-library/react-native";
import { DetailPanel, ListDetail } from "@pilates/mobile-core";
import { NavigationContainer } from "@react-navigation/native";
import { Dimensions, View } from "react-native";

import { ReviewColumn } from "./review-pieces";

// Audit 2-66, 2-120 (E-D05T, E-D06T, E-D27T): a payment and its invoice stand in it.
describe("ReviewColumn", () => {
  beforeEach(() => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1194, height: 834, scale: 2, fontScale: 1 });
  });
  afterEach(async () => {
    await cleanup();
    jest.restoreAllMocks();
  });

  it("keeps the board's 560 column on a tablet", async () => {
    const screen = await render(
      <ReviewColumn>
        <View />
      </ReviewColumn>,
    );
    expect(screen.getByTestId("review-column")).toHaveStyle({ alignSelf: "center", maxWidth: 560 });
  });

  it("fills the panel beside its list", async () => {
    const screen = await render(
      <NavigationContainer>
        <ListDetail
          detail={
            <DetailPanel onClose={() => undefined}>
              <ReviewColumn>
                <View />
              </ReviewColumn>
            </DetailPanel>
          }
          list={<View />}
        />
      </NavigationContainer>,
    );
    expect(screen.getByTestId("review-column")).not.toHaveStyle({ maxWidth: 560 });
  });
});
