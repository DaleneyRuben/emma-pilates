import { act, cleanup, fireEvent, render } from "@testing-library/react-native";
import { DeviceEventEmitter, ScrollView, TextInput, View } from "react-native";

import { LoginScreen } from "./login-screen";

type Box = { height: number; y: number };

/** Where the button and the focused field stand in the form's content, whatever its scroll. */
function placeForm(boxes: { button: Box; field?: Box }) {
  jest.spyOn(View.prototype, "measureLayout").mockImplementation(function (
    this: View,
    _content,
    onSuccess,
  ) {
    if (this.props.testID !== "login-submit-row") return;
    onSuccess(0, boxes.button.y, 300, boxes.button.height);
  });
  const { field } = boxes;
  jest.spyOn(TextInput.State, "currentlyFocusedInput").mockReturnValue(
    (field === undefined
      ? null
      : {
          measureLayout: (_content: unknown, onSuccess: (...box: number[]) => void) =>
            onSuccess(0, field.y, 300, field.height),
        }) as ReturnType<typeof TextInput.State.currentlyFocusedInput>,
  );
}

const keyboard = (event: "keyboardDidHide" | "keyboardDidShow") =>
  act(async () => {
    DeviceEventEmitter.emit(event, {
      endCoordinates: { height: 336, screenX: 0, screenY: 538, width: 402 },
    });
  });

async function openLogin(teamAccess = false) {
  const scrollTo = jest
    .spyOn(ScrollView.prototype as { scrollTo: () => void }, "scrollTo")
    .mockImplementation(() => undefined);
  jest
    .spyOn(ScrollView.prototype, "getNativeScrollRef")
    .mockReturnValue({} as ReturnType<ScrollView["getNativeScrollRef"]>);
  scrollTo.mockClear();
  const screen = await render(
    <LoginScreen
      onSubmit={jest.fn().mockResolvedValue({ status: "rejected" })}
      teamAccess={teamAccess}
    />,
  );
  const form = screen.getByTestId("login-form-scroll");
  return {
    contentGrows: () => fireEvent(form, "contentSizeChange", 402, 900),
    /** The room the keyboard leaves to the form. */
    frame: (height: number) =>
      fireEvent(form, "layout", {
        nativeEvent: { layout: { height, width: 402, x: 0, y: 0 } },
        persist: () => undefined,
      }),
    screen,
    scrolled: (y: number) =>
      fireEvent(form, "scroll", { nativeEvent: { contentOffset: { x: 0, y } } }),
    scrollTo,
  };
}

// Owner, 2026-12-22 (option A): the keyboard stays open after a wrong password
// and «Iniciar sesión» shows whole above it. On a landscape Android tablet the
// keyboard covered the button with no error at all.
describe.each([
  ["the clients' app", false],
  ["the team's app", true],
])("«Iniciar sesión» over the keyboard in %s", (_app, teamAccess) => {
  let frames: FrameRequestCallback[] = [];
  beforeEach(() => {
    jest.spyOn(globalThis, "requestAnimationFrame").mockImplementation((step) => {
      step(0);
      return 0;
    });
  });
  afterEach(async () => {
    frames = [];
    await cleanup();
    jest.restoreAllMocks();
  });

  it("scrolls up when the refusal pushes the button behind the keyboard", async () => {
    const { contentGrows, frame, screen, scrollTo } = await openLogin(teamAccess);
    placeForm({ button: { height: 52, y: 440 }, field: { height: 52, y: 350 } });
    await frame(538);
    await keyboard("keyboardDidShow");
    expect(scrollTo).not.toHaveBeenCalled();

    await fireEvent.changeText(screen.getByLabelText("Correo electrónico"), "ana@example.com");
    await fireEvent.changeText(screen.getByLabelText("Contraseña"), "not the password");
    await fireEvent.press(screen.getByRole("button", { name: "Iniciar sesión" }));
    expect(screen.getByRole("alert")).toBeOnTheScreen();
    placeForm({ button: { height: 52, y: 505 }, field: { height: 52, y: 415 } });
    await contentGrows();

    // 505 + 52 + 12 of room − the 538 pt the keyboard leaves.
    expect(scrollTo).toHaveBeenLastCalledWith({ animated: true, y: 31 });
  });

  it("scrolls when the keyboard leaves no room for the button, with no refusal", async () => {
    const { frame, scrollTo } = await openLogin(teamAccess);
    placeForm({ button: { height: 52, y: 560 }, field: { height: 52, y: 470 } });
    await frame(750);
    await keyboard("keyboardDidShow");
    expect(scrollTo).not.toHaveBeenCalled();

    // Android gives the form its shorter frame after the keyboard is up.
    await frame(350);

    expect(scrollTo).toHaveBeenLastCalledWith({ animated: true, y: 274 });
  });

  it("leaves the form alone when the button already shows, however far it scrolled", async () => {
    const { contentGrows, frame, scrolled, scrollTo } = await openLogin(teamAccess);
    placeForm({ button: { height: 52, y: 560 }, field: { height: 52, y: 470 } });
    await scrolled(280);
    await frame(350);

    await keyboard("keyboardDidShow");
    await contentGrows();

    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("never scrolls the field she types in out of view", async () => {
    const { frame, scrollTo } = await openLogin(teamAccess);
    placeForm({ button: { height: 80, y: 700 }, field: { height: 80, y: 300 } });
    await frame(350);

    await keyboard("keyboardDidShow");

    // The field's top less its label's room, not the 442 that shows the button.
    expect(scrollTo).toHaveBeenLastCalledWith({ animated: true, y: 268 });
  });

  it("shows the button when she moves to the password with the keyboard already up", async () => {
    const { frame, screen, scrollTo } = await openLogin(teamAccess);
    placeForm({ button: { height: 52, y: 560 }, field: { height: 52, y: 200 } });
    await frame(350);
    await keyboard("keyboardDidShow");
    expect(scrollTo).toHaveBeenLastCalledWith({ animated: true, y: 168 });

    placeForm({ button: { height: 52, y: 560 }, field: { height: 52, y: 470 } });
    await fireEvent(screen.getByTestId("login-form-scroll"), "focus");

    expect(scrollTo).toHaveBeenLastCalledWith({ animated: true, y: 274 });
  });

  // Android scrolls to the focused field when the form shrinks: ours goes last.
  it("waits for the frame that resizes the form before it scrolls", async () => {
    const { frame, scrollTo } = await openLogin(teamAccess);
    placeForm({ button: { height: 52, y: 560 }, field: { height: 52, y: 470 } });
    await keyboard("keyboardDidShow");
    jest.spyOn(globalThis, "requestAnimationFrame").mockImplementation((step) => {
      frames.push(step);
      return frames.length;
    });

    await frame(350);
    expect(scrollTo).not.toHaveBeenCalled();
    frames.forEach((step) => step(0));

    expect(scrollTo).toHaveBeenLastCalledWith({ animated: true, y: 274 });
  });

  it("does not scroll with the keyboard closed", async () => {
    const { contentGrows, frame, scrollTo } = await openLogin(teamAccess);
    placeForm({ button: { height: 52, y: 560 } });
    await frame(350);
    await contentGrows();
    await keyboard("keyboardDidShow");
    await keyboard("keyboardDidHide");
    scrollTo.mockClear();

    await contentGrows();

    expect(scrollTo).not.toHaveBeenCalled();
  });
});
