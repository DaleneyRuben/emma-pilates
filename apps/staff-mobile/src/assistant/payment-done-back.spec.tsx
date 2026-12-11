import { act, render, within } from "@testing-library/react-native";
import { BackHandler } from "react-native";

import { SaleResultFrame } from "./sale-result-frame";

type BackListener = Parameters<typeof BackHandler.addEventListener>[1];
// The listeners ignore the event; any value of its type will do.
const backPress = {} as Parameters<BackListener>[0];

const frame = (onBack: () => void) => (
  <SaleResultFrame
    actions={null}
    note="El plan de Mariana ya está activo."
    onBack={onBack}
    rows={[]}
    title="¡Pago registrado!"
  />
);

// Seen on the emulator (MOB-074): back from «¡Pago registrado!» reopened
// «Elige un plan» for a Client whose plan was already active. The result
// leaves for the tab's root, so the Android back button does too.
describe("the sale result and the Android back button", () => {
  afterEach(() => jest.restoreAllMocks());

  it("returns to the tab's root", async () => {
    const listeners: BackListener[] = [];
    jest.spyOn(BackHandler, "addEventListener").mockImplementation((_event, listener) => {
      listeners.push(listener);
      return { remove: () => listeners.splice(listeners.indexOf(listener), 1) };
    });
    const onBack = jest.fn();
    await render(frame(onBack));

    let handled = false;
    await act(async () => {
      handled = [...listeners].reverse().some((listener) => listener(backPress) === true);
    });

    expect(handled).toBe(true);
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

// E-P06, E-P07: the band's back link names Clientas, where it returns, not «Elige un plan».
describe("the sale result's back link", () => {
  it("reads «Clientas»", async () => {
    const screen = await render(frame(() => undefined));

    expect(within(screen.getByTestId("back-bar-block")).getByText("Clientas")).toBeOnTheScreen();
  });
});
