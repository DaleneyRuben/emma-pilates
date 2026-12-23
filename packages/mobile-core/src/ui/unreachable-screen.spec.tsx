import { fireEvent, render } from "@testing-library/react-native";
import { Dimensions } from "react-native";

import { textVariants } from "./type-scale";
import { UnreachableScreen } from "./unreachable-screen";

const hidden = { includeHiddenElements: true };
const size = (width: number, height: number) =>
  Dimensions.set({
    screen: { fontScale: 1, height, scale: 2, width },
    window: { fontScale: 1, height, scale: 2, width },
  });

// Owner, 2026-12-22: opening an app with no server follows «Algo salió mal» (C02z).
describe("UnreachableScreen", () => {
  afterEach(() => size(750, 1334));

  it("stands in the middle with the alert, a title and the sentence in Destructivo", async () => {
    const screen = await render(<UnreachableScreen onRetry={() => undefined} />);

    expect(screen.getByTestId("unreachable-screen")).toHaveStyle({
      flex: 1,
      justifyContent: "center",
    });
    expect(screen.getByRole("header", { name: "No pudimos conectarnos" })).toHaveStyle({
      ...textVariants["titulo-bloque"],
      color: "#A04640",
    });
    expect(screen.getByText("Revisa tu conexión e inténtalo de nuevo.")).toHaveStyle({
      color: "#A04640",
    });
    const icon = screen.getByTestId("unreachable-screen-icon-alert", hidden);
    expect(icon).toHaveProp("width", 30);
    expect(icon).toHaveProp("stroke", "#A04640");
  });

  it("retries from the solid button", async () => {
    const onRetry = jest.fn();
    const screen = await render(<UnreachableScreen onRetry={onRetry} />);

    await fireEvent.press(screen.getByRole("button", { name: "Reintentar" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it.each([
    [390, 844],
    [834, 1210],
    [1210, 834],
  ])("keeps the button at a normal width at %i × %i", async (width, height) => {
    size(width, height);
    const screen = await render(<UnreachableScreen onRetry={() => undefined} />);

    expect(screen.getByTestId("unreachable-column")).toHaveStyle({
      alignSelf: "center",
      maxWidth: 400,
      width: "100%",
    });
  });
});
