import { act, fireEvent, render } from "@testing-library/react-native";

import { textVariants } from "./type-scale";
import { UndoToast } from "./undo-toast";

const hidden = { includeHiddenElements: true };

// C19d, E-F15a (`aviso-breve`): «Notificación borrada» at 14/600 beside the
// trash, «Deshacer» as a 14/700 link, padding 12/14 and a 10 pt gap.
describe("UndoToast", () => {
  it("draws the brief notice with the caller's glyph, a compacto-600 title and an enlace action", async () => {
    const screen = await render(
      <UndoToast
        icon="trash"
        onAction={jest.fn()}
        onExpire={jest.fn()}
        title="Notificación borrada"
      />,
    );

    expect(screen.getByTestId("undo-toast")).toHaveStyle({
      borderRadius: 18,
      gap: 10,
      paddingHorizontal: 14,
      paddingVertical: 12,
    });
    expect(screen.getByTestId("glyph-trash", hidden)).toHaveProp("width", 18);
    // C19d: the icon is white like the words beside it.
    expect(screen.getByTestId("glyph-trash", hidden)).toHaveProp("stroke", "#FFFDFA");
    expect(screen.queryByTestId("glyph-check", hidden)).toBeNull();
    expect(screen.getByText("Notificación borrada")).toHaveStyle(textVariants["compacto-600"]);
    expect(screen.getByText("Deshacer")).toHaveStyle(textVariants.enlace);
  });
});

// E-K04 «Contacto anotado · Va a renovar» + «Deshacer», E-K08 «¿Anotar el
// contacto con Carla?» + «Anotar»: the board's aviso-breve with an action, a
// 16/600 title, its «Cerrar aviso» X, gone by itself after 8 s.
describe("UndoToast with an action", () => {
  afterEach(() => jest.useRealTimers());

  it("draws a pill action, the X, and leaves after 8 s", async () => {
    jest.useFakeTimers();
    const onAction = jest.fn();
    const onExpire = jest.fn();
    const screen = await render(
      <UndoToast
        actionLabel="Anotar"
        actionLook="pill"
        icon="phone"
        onAction={onAction}
        onExpire={onExpire}
        title="¿Anotar el contacto con Carla?"
        variant="action"
      />,
    );

    expect(screen.getByText("¿Anotar el contacto con Carla?")).toHaveStyle(
      textVariants["titulo-fila"],
    );
    expect(screen.getByTestId("glyph-phone", hidden)).toHaveProp("width", 20);
    expect(screen.getByRole("button", { name: "Anotar" })).toHaveStyle({
      backgroundColor: "#FFFDFA",
      minHeight: 44,
    });
    expect(screen.getByText("Anotar")).toHaveStyle({ color: "#4A4A4A" });
    await fireEvent.press(screen.getByRole("button", { name: "Anotar" }));
    expect(onAction).toHaveBeenCalledTimes(1);

    await act(async () => {
      jest.advanceTimersByTime(7999);
    });
    expect(onExpire).not.toHaveBeenCalled();
    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  // STA-036 (device round, 320 pt): a basis alone let the title shrink to 104.
  it("keeps the title wide enough for the action to take its own line", async () => {
    const screen = await render(
      <UndoToast
        onAction={jest.fn()}
        onExpire={jest.fn()}
        title="Contacto anotado · Va a renovar"
        variant="action"
      />,
    );

    expect(screen.getByText(/^Contacto anotado/)).toHaveStyle({ minWidth: 140 });
  });

  it("keeps «Deshacer» a link and closes from its X", async () => {
    const onExpire = jest.fn();
    const screen = await render(
      <UndoToast
        onAction={jest.fn()}
        onExpire={onExpire}
        title="Contacto anotado · Va a renovar"
        variant="action"
      />,
    );

    expect(screen.getByText("Deshacer")).toHaveStyle(textVariants.enlace);
    await fireEvent.press(screen.getByRole("button", { name: "Cerrar aviso" }));
    expect(onExpire).toHaveBeenCalledTimes(1);
  });
});
