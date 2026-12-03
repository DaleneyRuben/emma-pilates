import { render } from "@testing-library/react-native";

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
    expect(screen.queryByTestId("glyph-check", hidden)).toBeNull();
    expect(screen.getByText("Notificación borrada")).toHaveStyle(textVariants["compacto-600"]);
    expect(screen.getByText("Deshacer")).toHaveStyle(textVariants.enlace);
  });
});
