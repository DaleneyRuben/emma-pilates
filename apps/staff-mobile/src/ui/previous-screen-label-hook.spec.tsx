import { createNavigationContainerRef, NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { act, cleanup, render, screen } from "@testing-library/react-native";
import { useSyncExternalStore } from "react";
import { View } from "react-native";

import { usePreviousScreenLabel } from "./previous-screen-label";

const seen: Record<string, (string | undefined)[]> = {};

// Something unrelated (a query settling) re-renders every mounted screen.
let tick = 0;
const listeners = new Set<() => void>();
const rerenderAll = () => {
  tick += 1;
  for (const listener of listeners) listener();
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

function Probe({ name }: { name: string }) {
  useSyncExternalStore(subscribe, () => tick);
  const label = usePreviousScreenLabel();
  (seen[name] ??= []).push(label);
  return <View accessibilityLabel={label ?? "none"} testID={`label-${name}`} />;
}

const ref = createNavigationContainerRef<Record<string, undefined>>();
const screenFor = (name: string) =>
  function Screen() {
    return <Probe name={name} />;
  };

const Stack = createNativeStackNavigator();
const Today = screenFor("Today");
const Invoices = screenFor("Invoices");
const Invoice = screenFor("Invoice");

function renderStack() {
  return render(
    <NavigationContainer ref={ref}>
      <Stack.Navigator>
        <Stack.Screen component={Today} name="Today" />
        <Stack.Screen component={Invoices} name="Invoices" />
        <Stack.Screen component={Invoice} name="Invoice" />
      </Stack.Navigator>
    </NavigationContainer>,
  );
}

const label = (name: string) =>
  screen.getByTestId(`label-${name}`, { includeHiddenElements: true }).props.accessibilityLabel;

// Tester A4: a back label names the screen under this one, right from the
// first render and whatever screen sits on top of the stack.
describe("usePreviousScreenLabel", () => {
  afterEach(async () => {
    await cleanup();
    for (const key of Object.keys(seen)) delete seen[key];
  });

  it("names the screen under it on the first render", async () => {
    await renderStack();
    await act(async () => {
      ref.navigate("Invoices");
    });
    expect(seen.Invoices?.[0]).toBe("Hoy");
    expect(label("Invoices")).toBe("Hoy");
  });

  it("keeps its own label while another screen covers it and after coming back", async () => {
    await renderStack();
    await act(async () => {
      ref.navigate("Invoices");
    });
    await act(async () => {
      ref.navigate("Invoice");
    });
    await act(async () => {
      rerenderAll();
    });
    expect(label("Invoice")).toBe("Facturas");
    expect(label("Invoices")).toBe("Hoy");
    await act(async () => {
      ref.goBack();
    });
    expect(label("Invoices")).toBe("Hoy");
    expect(seen.Invoices?.every((value) => value === "Hoy")).toBe(true);
  });
});
