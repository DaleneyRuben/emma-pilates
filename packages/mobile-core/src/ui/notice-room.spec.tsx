import { fireEvent, render } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { FootScrollView } from "./foot-scroll";
import { Screen } from "./screen";
import { UndoToast } from "./undo-toast";

function Page({ notice }: { notice: boolean }) {
  return (
    <Screen>
      <FootScrollView testID="list">{null}</FootScrollView>
      {notice ? (
        <UndoToast onAction={jest.fn()} onExpire={jest.fn()} title="Factura quitada" />
      ) : null}
    </Screen>
  );
}

const endOf = (screen: Awaited<ReturnType<typeof render>>) =>
  StyleSheet.flatten(screen.getByTestId("list").props.contentContainerStyle).paddingBottom;

// UI audit, STA-036: a notice covered the last rows and buttons of a screen at its end.
describe("a notice over the foot", () => {
  it("leaves room for itself at the end of the scroll while it shows", async () => {
    const screen = await render(<Page notice />);
    const before = endOf(screen);
    await fireEvent(screen.getByTestId("undo-toast"), "layout", {
      nativeEvent: { layout: { height: 52, width: 358, x: 16, y: 700 } },
    });
    expect(endOf(screen)).toBe(before + 52 + 16);

    await screen.rerender(<Page notice={false} />);
    expect(endOf(screen)).toBe(before);
  });
});
