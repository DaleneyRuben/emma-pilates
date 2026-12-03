import { NavigationContext, useNavigation } from "@react-navigation/native";
import { act, fireEvent, render, renderHook } from "@testing-library/react-native";
import { Pressable } from "react-native";

import { DetailPanel, ListDetail, listColumnWidth, useListDetail } from "./list-detail";
import { Screen } from "./screen";
import { ScreenHeader } from "./screen-header";
import { Text } from "./text";

function Detail() {
  const navigation = useNavigation();
  return (
    <>
      <ScreenHeader
        backLabel="Pagos pendientes"
        onBack={() => navigation.goBack()}
        title="Revisar pago"
      />
      <Pressable accessibilityRole="button" onPress={() => navigation.goBack()}>
        <Text variant="cuerpo">Confirmar</Text>
      </Pressable>
    </>
  );
}

// Audit E1 (decision 7, kit `lista-y-detalle`): one list + detail for every
// staff tablet screen.
describe("ListDetail", () => {
  it("puts the list in a 377 pt column ruled on its right, the detail beside it", async () => {
    const screen = await render(
      <Screen>
        <ListDetail
          detail={<Text variant="cuerpo">Detalle</Text>}
          list={<Text variant="cuerpo">Lista</Text>}
        />
      </Screen>,
    );

    expect(screen.getByTestId("list-detail")).toHaveStyle({
      flexDirection: "row",
      marginHorizontal: -16,
    });
    expect(screen.getByTestId("list-detail-list")).toHaveStyle({
      borderRightColor: "#E7CCBF",
      borderRightWidth: 1,
      paddingHorizontal: 16,
      width: listColumnWidth,
    });
    expect(screen.getByTestId("list-detail-detail")).toHaveStyle({ flex: 1 });
  });
});

describe("DetailPanel", () => {
  const parent = { goBack: jest.fn(), navigate: jest.fn() };

  it("draws the screen's header without a way back, and closes on its goBack", async () => {
    const onClose = jest.fn();
    const screen = await render(
      <NavigationContext.Provider value={parent as never}>
        <DetailPanel onClose={onClose}>
          <Detail />
        </DetailPanel>
      </NavigationContext.Provider>,
    );

    expect(screen.queryByRole("button", { name: /^Volver/ })).toBeNull();
    expect(screen.getByText("Revisar pago")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Confirmar" }));
    expect(onClose).toHaveBeenCalled();
    expect(parent.goBack).not.toHaveBeenCalled();
  });
});

describe("useListDetail", () => {
  it("shows the first item until one is chosen, and falls back when it leaves", async () => {
    const { rerender, result } = await renderHook(
      ({ ids }: { ids: string[] }) => useListDetail(ids),
      {
        initialProps: { ids: ["a", "b", "c"] },
      },
    );

    expect(result.current.chosenId).toBe("a");
    await act(() => result.current.choose("b"));
    expect(result.current.chosenId).toBe("b");
    await rerender({ ids: ["a", "c"] });
    expect(result.current.chosenId).toBe("a");
    await rerender({ ids: [] });
    expect(result.current.chosenId).toBeNull();
  });
});
