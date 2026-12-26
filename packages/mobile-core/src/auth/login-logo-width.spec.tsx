import { render } from "@testing-library/react-native";
import { Dimensions } from "react-native";

import { LoginScreen } from "./login-screen";

function windowWidth(width: number) {
  jest.spyOn(Dimensions, "get").mockReturnValue({ fontScale: 1, height: 1194, scale: 2, width });
}

afterEach(() => jest.restoreAllMocks());

const logo = (screen: Awaited<ReturnType<typeof render>>) =>
  screen.getByRole("image", { name: "Emma Pilates Studio" });

// C01, E-A01, E-A14: the sign-in's logo is 250 pt on a phone; the team's
// tablet sign-in (E-A14T, E-A15T) is 340 pt and the client's (01T) keeps 380.
describe("the sign-in logo", () => {
  it.each([false, true])("is 250 pt on a phone (team access %s)", async (teamAccess) => {
    windowWidth(402);
    const screen = await render(<LoginScreen onSubmit={jest.fn()} teamAccess={teamAccess} />);

    expect(logo(screen)).toHaveStyle({ width: 250 });
  });

  it("is 340 pt on the team's tablet sign-in", async () => {
    windowWidth(834);
    const screen = await render(<LoginScreen onSubmit={jest.fn()} teamAccess />);

    expect(logo(screen)).toHaveStyle({ width: 340 });
  });

  it("draws 340 pt on the client's tablet sign-in too (01T)", async () => {
    windowWidth(834);
    const screen = await render(<LoginScreen onSubmit={jest.fn()} />);

    expect(logo(screen)).toHaveStyle({ width: 340 });
  });
});
