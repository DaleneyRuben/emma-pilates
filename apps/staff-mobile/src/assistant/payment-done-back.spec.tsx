import { act, render, within } from "@testing-library/react-native";
import { BackHandler } from "react-native";

import { PaymentDone } from "./payment-done";

type BackListener = Parameters<typeof BackHandler.addEventListener>[1];
// The listeners ignore the event; any value of its type will do.
const backPress = {} as Parameters<BackListener>[0];

// Seen on the emulator (MOB-074): back from «¡Pago registrado!» reopened
// «Elige un plan» for a Client whose plan was already active. The result's
// only way on is «Volver a Clientas», so the Android back button takes it too.
describe("PaymentDone and the Android back button", () => {
  afterEach(() => jest.restoreAllMocks());

  it.each(["cash", "transfer"] as const)("returns to Clientas after a %s payment", async (kind) => {
    const listeners: BackListener[] = [];
    jest.spyOn(BackHandler, "addEventListener").mockImplementation((_event, listener) => {
      listeners.push(listener);
      return { remove: () => listeners.splice(listeners.indexOf(listener), 1) };
    });
    const onBack = jest.fn();
    await render(
      <PaymentDone
        amount="Bs 476"
        classes="8 clases"
        firstName="Mariana"
        kind={kind}
        onBack={onBack}
        scheduled={false}
      />,
    );

    let handled = false;
    await act(async () => {
      handled = [...listeners].reverse().some((listener) => listener(backPress) === true);
    });

    expect(handled).toBe(true);
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

// E-P06, E-P07: the band's back link names Clientas, where it returns, not «Elige un plan».
describe("PaymentDone's back link", () => {
  it("reads «Clientas»", async () => {
    const screen = await render(
      <PaymentDone
        amount="Bs 476"
        classes="8 clases"
        firstName="Mariana"
        kind="cash"
        onBack={() => undefined}
        scheduled={false}
      />,
    );

    expect(within(screen.getByTestId("back-bar-block")).getByText("Clientas")).toBeOnTheScreen();
  });
});
