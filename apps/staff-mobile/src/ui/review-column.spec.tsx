import { NavigationContainer } from "@react-navigation/native";
import { DetailPanel, ListDetail } from "@pilates/mobile-core";
import { render } from "@testing-library/react-native";
import { Dimensions, View } from "react-native";

import { BackBar } from "./back-bar";
import { ReviewColumn } from "./review-column";

const page = (
  <>
    <BackBar back="Horario" column onBack={jest.fn()} title="Clase" />
    <ReviewColumn>
      <View />
    </ReviewColumn>
  </>
);

const open = (width: number) => {
  jest.spyOn(Dimensions, "get").mockReturnValue({ width, height: 1180, scale: 2, fontScale: 1 });
};

// Rules R01 and R02 (owner, 2027-01-01).
describe("an inner screen's column", () => {
  afterEach(() => jest.restoreAllMocks());

  it("starts the title where the centred column starts on a tablet", async () => {
    open(1024);
    const screen = await render(<NavigationContainer>{page}</NavigationContainer>);

    expect(screen.getByTestId("back-bar-block-content")).toHaveStyle({
      alignSelf: "center",
      maxWidth: 560,
    });
    expect(screen.getByTestId("review-column")).toHaveStyle({ alignSelf: "center", maxWidth: 560 });
  });

  it("fills a phone", async () => {
    open(390);
    const screen = await render(<NavigationContainer>{page}</NavigationContainer>);

    expect(screen.queryByTestId("back-bar-block-content")).toBeNull();
    expect(screen.getByTestId("review-column")).not.toHaveStyle({ maxWidth: 560 });
  });

  it("fills the panel beside a list", async () => {
    open(1180);
    const screen = await render(
      <NavigationContainer>
        <ListDetail
          detail={<DetailPanel onClose={() => undefined}>{page}</DetailPanel>}
          list={<View />}
        />
      </NavigationContainer>,
    );

    expect(screen.queryByTestId("back-bar-block-content")).toBeNull();
    expect(screen.getByTestId("review-column")).not.toHaveStyle({ maxWidth: 560 });
  });
});
