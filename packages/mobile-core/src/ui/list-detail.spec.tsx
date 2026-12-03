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
  const parent = { goBack: jest.fn(), navigate: jest.fn(), popTo: jest.fn() };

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

  // Review of #437: a decision that returns to its list with a notice closes
  // the panel and leaves the list where it is.
  it("closes the panel when the screen pops back to its list", async () => {
    const onClose = jest.fn();
    function Decide() {
      const navigation = useNavigation<{ popTo: (...args: unknown[]) => void }>();
      return (
        <Pressable
          accessibilityRole="button"
          onPress={() => navigation.popTo("Faults", { notice: "Listo" }, { merge: true })}
        >
          <Text variant="cuerpo">Marcar reparada</Text>
        </Pressable>
      );
    }
    const screen = await render(
      <NavigationContext.Provider value={parent as never}>
        <DetailPanel onClose={onClose}>
          <Decide />
        </DetailPanel>
      </NavigationContext.Provider>,
    );

    await fireEvent.press(screen.getByRole("button", { name: "Marcar reparada" }));
    expect(onClose).toHaveBeenCalled();
    expect(parent.popTo).toHaveBeenCalledWith("Faults", { notice: "Listo" }, { merge: true });
  });
});

describe("useListDetail", () => {
  const hook = (ids: string[], scope = "") =>
    renderHook(
      ({ ids: list, scope: key }: { ids: string[]; scope: string }) => useListDetail(list, key),
      {
        initialProps: { ids, scope },
      },
    );

  it("shows the first item until one is chosen", async () => {
    const { result } = await hook(["a", "b", "c"]);

    expect(result.current.chosenId).toBe("a");
    await act(() => result.current.choose("b"));
    expect(result.current.chosenId).toBe("b");
  });

  // Review of #437: a decision refetches the list before its confirmation
  // shows; the panel must not swap in the next item under the admin's finger.
  it("keeps a decided item that leaves the list until the panel closes", async () => {
    const { rerender, result } = await hook(["a", "b", "c"]);

    await rerender({ ids: ["b", "c"], scope: "" });
    expect(result.current.chosenId).toBe("a");
    await act(() => result.current.close());
    expect(result.current.chosenId).toBe("b");
    await rerender({ ids: [], scope: "" });
    expect(result.current.chosenId).toBe("b");
    await act(() => result.current.close());
    expect(result.current.chosenId).toBeNull();
  });

  it("falls back to the first item when the list's scope changes", async () => {
    const { rerender, result } = await hook(["a", "b"], "new");
    await act(() => result.current.choose("b"));

    await rerender({ ids: ["c", "d"], scope: "reviewed" });
    expect(result.current.chosenId).toBe("c");
  });

  it("keeps the same functions between renders", async () => {
    const { rerender, result } = await hook(["a"]);
    const { choose, close } = result.current;

    await rerender({ ids: ["a"], scope: "" });
    expect(result.current.close).toBe(close);
    expect(result.current.choose).toBe(choose);
  });
});
