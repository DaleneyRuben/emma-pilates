import { fireEvent, render } from "@testing-library/react-native";
import { Dimensions } from "react-native";

import { textVariants } from "../ui/type-scale";
import { ProfileFooter } from "./profile-footer";

// Follow-up 293 (C18s, E-F24): Perfil ends in two quiet lines straight on
// Fondo, the version and the links. Audit row 30 (C18, 18T): the version in
// secundario, the links in enlace-secundario (700).
describe("ProfileFooter", () => {
  const links = [
    { label: "Política de privacidad", onPress: jest.fn(), testID: "profile-privacy" },
    { label: "Cerrar mi cuenta", onPress: jest.fn(), testID: "profile-close-account" },
  ];

  const window = (size: { fontScale: number; width: number }) =>
    jest.spyOn(Dimensions, "get").mockReturnValue({ height: 844, scale: 2, ...size });
  afterEach(() => jest.restoreAllMocks());

  it("names the studio and the version on the first line, in secundario", async () => {
    const screen = await render(<ProfileFooter links={links} version="1.3.0" />);

    expect(screen.getByText("Emma Pilates Studio · versión 1.3.0")).toHaveStyle({
      ...textVariants.secundario,
      textAlign: "center",
    });
  });

  it("sits on the page with no card, 16 pt under the card before it", async () => {
    const screen = await render(<ProfileFooter links={links} screenGap={10} version="1.3.0" />);

    const footer = screen.getByTestId("profile-footer");
    expect(footer).toHaveStyle({ alignItems: "center", gap: 2, marginTop: 6, paddingVertical: 4 });
    expect(footer).not.toHaveStyle({ backgroundColor: "#FFFDFA" });
  });

  it("draws the links on one line, underlined in bold, split by a dot", async () => {
    window({ fontScale: 1, width: 390 });
    const screen = await render(<ProfileFooter links={links} version="1.3.0" />);

    // The taller links overlap the 2 pt gap, so the lines still sit 2 pt apart.
    expect(screen.getByTestId("profile-footer-links")).toHaveStyle({
      flexDirection: "row",
      flexWrap: "wrap",
      marginTop: -(44 - textVariants["enlace-secundario"].lineHeight) / 2,
    });
    for (const label of ["Política de privacidad", "Cerrar mi cuenta"]) {
      expect(screen.getByText(label)).toHaveStyle(textVariants["enlace-secundario"]);
    }
    expect(screen.getByText(" · ")).toHaveStyle(textVariants.secundario);
  });

  // UI audit, CLI-011: with large type the links wrap, and the dot ended the first line.
  it.each([
    ["on a tablet (18T)", { fontScale: 1, width: 1024 }],
    ["with large type", { fontScale: 1.3, width: 390 }],
  ])("sets the links apart with no dot %s", async (_where, size) => {
    window(size);
    const screen = await render(<ProfileFooter links={links} version="1.3.0" />);

    expect(screen.queryByText(" · ")).toBeNull();
    expect(screen.getByTestId("profile-footer-links")).toHaveStyle({ columnGap: 14 });
  });

  it("draws a single link with no dot", async () => {
    const screen = await render(<ProfileFooter links={links.slice(0, 1)} version="1.3.0" />);

    expect(screen.getByText("Política de privacidad")).toBeOnTheScreen();
    expect(screen.queryByText(" · ")).toBeNull();
  });

  it("gives each link a 44 pt touch area and opens it when pressed", async () => {
    const screen = await render(<ProfileFooter links={links} version="1.3.0" />);

    for (const link of links) {
      const button = screen.getByRole("link", { name: link.label });
      expect(button).toBe(screen.getByTestId(link.testID));
      // The link's own box is 44 pt tall: hit slop past an 18 pt parent row
      // would be clipped by that row's bounds.
      expect(button).toHaveStyle({ minHeight: 44, justifyContent: "center" });
      await fireEvent.press(button);
      expect(link.onPress).toHaveBeenCalledTimes(1);
    }
  });
});
