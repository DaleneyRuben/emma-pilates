import { fireEvent, render } from "@testing-library/react-native";
import { View } from "react-native";

import { ListDetail } from "./list-detail";
import { Screen } from "./screen";
import { ScreenHeader } from "./screen-header";

const layout = { nativeEvent: { layout: { height: 40, width: 300, x: 0, y: 0 } } };

/** Where each title's row stands, measured from the split or the screen. */
function placeTitles(tops: Record<string, number>, left = 0) {
  jest.spyOn(View.prototype, "measureLayout").mockImplementation(function (
    this: View,
    _from,
    onSuccess,
  ) {
    onSuccess(left, tops[String(this.props.testID)] ?? 0, 300, 40);
  });
}

async function open() {
  const screen = await render(
    <Screen testID="page">
      <ListDetail
        detail={<ScreenHeader testID="detail" title="Revisar pausa" />}
        list={<ScreenHeader backLabel="Inicio" onBack={jest.fn()} testID="list" title="Pausas" />}
      />
    </Screen>,
  );
  await fireEvent(screen.getByTestId("list-title-row"), "layout", layout);
  await fireEvent(screen.getByTestId("detail-title-row"), "layout", layout);
  return screen;
}

// UI audit, STB-005: «Revisar pausa» stood higher than «Pausas» beside it.
describe("The titles of a list and its detail", () => {
  afterEach(() => jest.restoreAllMocks());

  it("brings the detail's title down to the list's", async () => {
    placeTitles({ "detail-title-row": 32, "list-title-row": 52 });
    const screen = await open();

    expect(screen.getByTestId("detail-title-row")).toHaveStyle({ marginTop: 20 });
    expect(screen.getByTestId("list-title-row")).not.toHaveStyle({ marginTop: 20 });
  });

  it("leaves a detail that starts lower than a list without a way back", async () => {
    placeTitles({ "detail-title-row": 52, "list-title-row": 0 });
    const screen = await open();

    expect(screen.getByTestId("detail-title-row").props.style).not.toContainEqual(
      expect.objectContaining({ marginTop: expect.any(Number) }),
    );
  });
});

// UI audit, STB-029: a turned tablet moved a centred column and its title left the screen.
describe("A header on a turned screen", () => {
  afterEach(() => jest.restoreAllMocks());

  it("measures itself again when the screen changes its width", async () => {
    const screen = await render(
      <Screen testID="page">
        <ScreenHeader testID="band" title="Revisar pausa" />
      </Screen>,
    );
    const turnTo = (width: number) =>
      fireEvent(screen.getByTestId("page"), "layout", {
        nativeEvent: { layout: { height: 800, width, x: 0, y: 0 } },
      });
    await turnTo(1194);
    placeTitles({}, 121);
    await turnTo(834);

    const { marginHorizontal } = screen
      .getByTestId("band")
      .props.style.find((part: object | false) => part && "marginHorizontal" in part);
    expect(marginHorizontal).toBeLessThan(-100);
  });
});
