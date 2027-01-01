import { act, fireEvent, render, waitFor } from "@testing-library/react-native";
import { AccessibilityInfo, DeviceEventEmitter, ScrollView, TextInput, View } from "react-native";

import { bolivia } from "../account/phone-number";
import { MarkedFieldBlock } from "./first-error";
import { FormField } from "./form-field";
import { FormScrollView } from "./form-scroll-view";
import { PhoneField } from "./phone-field";

const none = () => undefined;

/** Where each block stands in the content, by its testID or its label. */
let places: Record<string, { height: number; y: number }>;
let focused: string[];
let scrollTo: jest.SpyInstance;
let announce: jest.SpyInstance;

function nameOf(view: View): string {
  const { children, testID } = view.props as { children?: unknown; testID?: string };
  if (testID !== undefined) return testID;
  const label = (children as { props: { children: unknown } }[])[0]?.props.children;
  return String(Array.isArray(label) ? label[0] : label);
}

beforeEach(() => {
  focused = [];
  scrollTo = jest
    .spyOn(ScrollView.prototype as unknown as { scrollTo: () => void }, "scrollTo")
    .mockImplementation(none);
  announce = jest
    .spyOn(AccessibilityInfo, "announceForAccessibilityWithOptions")
    .mockImplementation(none);
  jest
    .spyOn(ScrollView.prototype, "getNativeScrollRef")
    .mockReturnValue({} as ReturnType<ScrollView["getNativeScrollRef"]>);
  jest.spyOn(globalThis, "requestAnimationFrame").mockImplementation((step) => {
    step(0);
    return 0;
  });
  jest.spyOn(View.prototype, "measureLayout").mockImplementation(function (
    this: View,
    _frame,
    onSuccess,
    onFail,
  ) {
    const place = places[nameOf(this)];
    if (place === undefined) onFail?.();
    else onSuccess(0, place.y, 358, place.height);
  });
  const field = TextInput.prototype as unknown as {
    focus: () => void;
    isFocused: () => boolean;
    props: { accessibilityLabel: string };
  };
  jest.spyOn(field, "focus").mockImplementation(function (this: typeof field) {
    focused.push(this.props.accessibilityLabel);
  });
  jest.spyOn(field, "isFocused").mockImplementation(function (this: typeof field) {
    return focused.at(-1) === this.props.accessibilityLabel;
  });
});

afterEach(() => {
  jest.clearAllMocks();
  jest.restoreAllMocks();
});

type Errors = { days?: string; name?: string; phone?: string };

function Form({
  attempt,
  errors,
  last = false,
}: {
  attempt: number;
  errors: Errors;
  last?: boolean;
}) {
  return (
    <FormScrollView revealEndWithKeyboard={last} revealErrorOn={attempt} testID="form">
      <MarkedFieldBlock error={errors.days} testID="days" />
      <FormField error={errors.name} label="Nombre" />
      <PhoneField error={errors.phone} onChange={none} value={{ country: bolivia, digits: "" }} />
    </FormScrollView>
  );
}

const layout = (height: number) => ({
  nativeEvent: { layout: { height, width: 390, x: 0, y: 0 } },
  persist: none,
});
const scrolled = (y: number) => ({
  nativeEvent: {
    contentOffset: { x: 0, y },
    contentSize: { height: 1200, width: 390 },
    layoutMeasurement: { height: 600, width: 390 },
  },
});

/** A form 600 pt high, scrolled down to its button, and a save with `errors`. */
async function save(errors: Errors, from = 500) {
  const screen = await render(<Form attempt={0} errors={{}} />);
  const form = screen.getByTestId("form-scroll");
  await fireEvent(form, "layout", layout(600));
  await fireEvent.scroll(form, scrolled(from));
  await screen.rerender(<Form attempt={1} errors={errors} />);
  await waitFor(() => expect(announce).toHaveBeenCalled());
  return { form, screen };
}

describe("The first field in red", () => {
  beforeEach(() => {
    places = {
      Celular: { height: 104, y: 900 },
      Nombre: { height: 104, y: 400 },
      days: { height: 300, y: 40 },
    };
  });

  it("scrolls up to it, focuses it and says its sentence", async () => {
    await save({ name: "Escribe tu nombre.", phone: "Escribe tu celular." });

    // 32 of room over its label.
    expect(scrollTo).toHaveBeenLastCalledWith({ animated: true, y: 368 });
    expect(focused).toEqual(["Nombre"]);
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith("Escribe tu nombre.", { queue: true });
  });

  it("scrolls down just enough to one below the fold", async () => {
    await save({ phone: "Escribe tu celular." }, 0);

    // 900 + 104 + 16 of room − the 600 pt in view.
    expect(scrollTo).toHaveBeenLastCalledWith({ animated: true, y: 420 });
    expect(focused).toEqual(["Celular"]);
  });

  it("goes to a field that is not typed in, and opens no keyboard", async () => {
    await save({ days: "Toca el primer día.", name: "Escribe tu nombre." });

    expect(scrollTo).toHaveBeenLastCalledWith({ animated: true, y: 8 });
    expect(focused).toEqual([]);
    expect(announce).toHaveBeenCalledWith("Toca el primer día.", { queue: true });
  });

  it("does not move a form that already shows it whole", async () => {
    await save({ name: "Escribe tu nombre." }, 300);

    expect(scrollTo).not.toHaveBeenCalled();
    expect(focused).toEqual(["Nombre"]);
  });

  it("looks again once the keyboard leaves less room", async () => {
    const { form } = await save({ name: "Escribe tu nombre." }, 0);
    expect(scrollTo).not.toHaveBeenCalled();

    await fireEvent(form, "layout", layout(300));
    await act(async () => {
      DeviceEventEmitter.emit("keyboardDidShow", { endCoordinates: { height: 300 } });
    });

    // 400 + 104 + 16 − the 300 pt the keyboard leaves.
    expect(scrollTo).toHaveBeenLastCalledWith({ animated: true, y: 220 });
  });

  // Device round, iPhone: the form's foot was still moving with the keyboard.
  it("scrolls again once all is still when the first scroll was lost", async () => {
    const { form } = await save({ name: "Escribe tu nombre." }, 0);
    jest.useFakeTimers();
    await fireEvent(form, "layout", layout(300));
    await act(async () => {
      DeviceEventEmitter.emit("keyboardDidShow", { endCoordinates: { height: 300 } });
    });
    scrollTo.mockClear();

    await act(async () => jest.advanceTimersByTime(500));
    expect(scrollTo).toHaveBeenLastCalledWith({ animated: true, y: 220 });

    // In view now: nothing more to do.
    await fireEvent.scroll(form, scrolled(220));
    scrollTo.mockClear();
    await fireEvent(form, "layout", layout(300));
    await act(async () => jest.advanceTimersByTime(500));
    expect(scrollTo).not.toHaveBeenCalled();
    jest.useRealTimers();
  });

  it("goes back to it on each save, and stays put while she fixes it", async () => {
    const { screen } = await save({ name: "Escribe tu nombre." });
    scrollTo.mockClear();

    await screen.rerender(<Form attempt={1} errors={{ phone: "Escribe tu celular." }} />);
    expect(scrollTo).not.toHaveBeenCalled();

    await screen.rerender(<Form attempt={2} errors={{ phone: "Escribe tu celular." }} />);
    await waitFor(() => expect(focused).toEqual(["Nombre", "Celular"]));
  });

  it("takes the highest on the screen, not the first one marked", async () => {
    const { screen } = await save({ phone: "Escribe tu celular." });

    await screen.rerender(
      <Form attempt={2} errors={{ name: "Escribe tu nombre.", phone: "Escribe tu celular." }} />,
    );
    await waitFor(() => expect(focused).toEqual(["Celular", "Nombre"]));
  });

  // «Crea tu cuenta» with the friend's code still focused (C01b3).
  it("is not pulled back to the end by the field she was typing in", async () => {
    const screen = await render(<Form attempt={0} errors={{}} last />);
    const form = screen.getByTestId("form-scroll");
    await fireEvent(form, "layout", layout(300));
    await act(async () => {
      DeviceEventEmitter.emit("keyboardDidShow", { endCoordinates: { height: 300 } });
    });
    await fireEvent(form, "contentSizeChange", 390, 1100);
    await fireEvent.scroll(form, scrolled(800));
    const toEnd = jest.spyOn(
      ScrollView.prototype as unknown as { scrollToEnd: () => void },
      "scrollToEnd",
    );
    toEnd.mockClear();

    await screen.rerender(<Form attempt={1} errors={{ name: "Escribe tu nombre." }} last />);
    await waitFor(() => expect(focused).toEqual(["Nombre"]));
    await fireEvent(form, "contentSizeChange", 390, 1200);

    expect(toEnd).not.toHaveBeenCalled();
    expect(scrollTo).toHaveBeenLastCalledWith({ animated: true, y: 368 });
  });

  it("does nothing when a save has no field in red", async () => {
    const screen = await render(<Form attempt={0} errors={{}} />);
    await screen.rerender(<Form attempt={1} errors={{}} />);
    await act(async () => undefined);

    expect(scrollTo).not.toHaveBeenCalled();
    expect(announce).not.toHaveBeenCalled();
  });
});
