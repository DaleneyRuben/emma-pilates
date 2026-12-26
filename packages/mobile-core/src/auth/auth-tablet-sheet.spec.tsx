import { fireEvent, render, within } from "@testing-library/react-native";
import { Dimensions } from "react-native";

import { AuthenticationScreen } from "./auth-layout";
import type { AuthenticationApi } from "./authentication-api";
import { AuthenticationFlow } from "./authentication-flow";

const api = {
  requestPasswordRecovery: jest.fn().mockResolvedValue({ status: "accepted" }),
} as unknown as AuthenticationApi;

function windowWidth(width: number) {
  jest.spyOn(Dimensions, "get").mockReturnValue({ fontScale: 1, height: 1194, scale: 2, width });
}

afterEach(() => jest.restoreAllMocks());

async function openRecovery() {
  const screen = await render(<AuthenticationFlow allowClientRegistration api={api} />);
  await fireEvent.press(screen.getByRole("button", { name: "¿Olvidaste tu contraseña?" }));
  return screen;
}

// Follow-up 289 (`20T`, `21T`): on a tablet the pre-session pages are
// Login A's 560 pt sheet under the logo; the phone draws them on the ground.
describe("pre-session pages on a tablet", () => {
  it("draws Recuperar contraseña as the 560 pt sheet under the logo", async () => {
    windowWidth(834);
    const screen = await openRecovery();

    expect(screen.getByTestId("tablet-auth-hero")).toBeOnTheScreen();
    expect(screen.getByLabelText("Emma Pilates Studio")).toHaveStyle({ width: 300 });
    expect(screen.getByTestId("authentication-panel")).toHaveStyle({ maxWidth: 560 });
    expect(screen.getByRole("header", { name: "Recuperar contraseña" })).toBeOnTheScreen();
    // Audit (rule 1): on a tablet too the back control says «Iniciar sesión».
    expect(screen.getByRole("button", { name: "Volver a Iniciar sesión" })).toBeOnTheScreen();
    expect(screen.getByText("Iniciar sesión")).toBeOnTheScreen();
    // 01Tb, 20T: a 36 pt white disc lifted by the button shadow, its chevron 18 pt.
    const disc = screen.getByTestId("back-disc");
    expect(disc).toHaveStyle({
      borderRadius: 18,
      height: 36,
      width: 36,
    });
    expect(within(disc).getByTestId("back-chevron", { includeHiddenElements: true })).toHaveStyle({
      width: 18,
    });
  });

  it("keeps the phone layout on a phone", async () => {
    windowWidth(390);
    const screen = await openRecovery();

    expect(screen.queryByTestId("tablet-auth-hero")).toBeNull();
    expect(screen.getByTestId("screen-header")).toBeOnTheScreen();
  });
});

// Follow-ups 317 and 318 (rule A): a tablet page draws the branch exactly where
// its phone twin does (21T «Crea tu contraseña» draws none; 01Tc, 21Tb, 26T draw it).
describe("the branch on a tablet pre-session page", () => {
  it.each([
    ["a form", { form: true }],
    [
      "a page with a way back",
      { topBar: { onBack: () => undefined, title: "Recuperar contraseña" } },
    ],
  ])("leaves it out of %s, as the phone does", async (_kind, props) => {
    windowWidth(834);
    const screen = await render(<AuthenticationScreen title="Crea tu contraseña" {...props} />);

    expect(screen.getByTestId("tablet-auth-hero")).toBeOnTheScreen();
    expect(screen.queryByTestId("ground-decoration-rama")).toBeNull();
  });

  it("draws it on a page with no way back and no form", async () => {
    windowWidth(834);
    const screen = await render(<AuthenticationScreen title="Comprobando enlace" />);

    expect(screen.getByTestId("ground-decoration-rama")).toBeOnTheScreen();
  });
});
