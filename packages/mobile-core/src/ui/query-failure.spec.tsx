import { fireEvent, render } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { QueryFailure } from "./query-failure";
import { textVariants } from "./type-scale";

// Redesign (kit `states.cjs` error): a load failure stands on the ground, the
// glyph on a white 64 pt disc, the sentence in cuerpo, centred, and
// «Reintentar» as the solid button every screen board draws (C02i2, E-F13a).
describe("QueryFailure", () => {
  it("says the failure on the ground and retries from the solid button", async () => {
    const onRetry = jest.fn();
    const screen = await render(
      <QueryFailure label="No pudimos cargar tu agenda." onRetry={onRetry} />,
    );

    const block = screen.getByTestId("query-failure");
    expect(StyleSheet.flatten(block.props.style)).not.toHaveProperty("backgroundColor");
    expect(screen.getByTestId("query-failure-disc")).toHaveStyle({
      backgroundColor: "#FFFDFA",
      height: 64,
      width: 64,
    });
    expect(screen.getByRole("alert")).toHaveStyle({ ...textVariants.cuerpo, textAlign: "center" });
    const retry = screen.getByRole("button", { name: "Reintentar" });
    expect(retry).toHaveStyle({ backgroundColor: "#93615D" });
    await fireEvent.press(retry);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

// C13a3 / C13k3: a section's failure is a block without lines, its button as
// wide as the section (344u), or, inside a card, bare; both draw the alert 26 pt on a soft 56 pt disc, rosa 50
// with a 1 pt rosa 200 rule and no shadow.
describe("QueryFailure in a card", () => {
  it("stands without lines, its button as wide as the section, with the soft disc", async () => {
    const screen = await render(
      <QueryFailure
        label="No pudimos cargar los horarios."
        onRetry={() => undefined}
        variant="card"
      />,
    );

    const card = StyleSheet.flatten(screen.getByTestId("query-failure").props.style);
    expect(card).toMatchObject({ backgroundColor: "transparent", gap: 12, paddingTop: 6 });
    expect(card).not.toHaveProperty("borderTopWidth");
    expect(card).not.toHaveProperty("paddingHorizontal");
    const disc = StyleSheet.flatten(screen.getByTestId("query-failure-disc").props.style);
    expect(disc).toMatchObject({
      backgroundColor: "#EFE1DD",
      borderColor: "#DABDB8",
      borderWidth: 1,
      height: 56,
      width: 56,
    });
    expect(disc).not.toHaveProperty("boxShadow");
    expect(screen.getByRole("button", { name: "Reintentar" })).toHaveStyle({
      backgroundColor: "#93615D",
    });
  });

  it("stands bare inside another card", async () => {
    const screen = await render(
      <QueryFailure
        label="No pudimos cargar los horarios."
        onRetry={() => undefined}
        variant="inCard"
      />,
    );

    const block = StyleSheet.flatten(screen.getByTestId("query-failure").props.style);
    expect(block).not.toHaveProperty("backgroundColor");
    expect(block).toMatchObject({ gap: 12, paddingBottom: 2, paddingTop: 6 });
    expect(screen.getByTestId("query-failure-disc")).toHaveStyle({ height: 56, width: 56 });
  });

  it("has no lines and no padding on the ground, so the button is as wide as a card (344s)", async () => {
    const screen = await render(
      <QueryFailure
        label="No pudimos cargar los horarios."
        onRetry={() => undefined}
        variant="flush"
      />,
    );

    const block = StyleSheet.flatten(screen.getByTestId("query-failure").props.style);
    expect(block).toEqual({ alignItems: "center", gap: 12 });
    expect(screen.getByTestId("query-failure-disc")).toHaveStyle({ height: 56, width: 56 });
  });
});

// Design principles §7b: the glyph and the sentence in Destructivo in every
// variant; the disc and the solid «Reintentar» stay (board `data-c="error"`).
describe("QueryFailure in red", () => {
  it.each(["screen", "card", "flush", "inCard"] as const)(
    "says the %s failure in Destructivo",
    async (variant) => {
      const screen = await render(
        <QueryFailure label="No pudimos cargar." onRetry={() => undefined} variant={variant} />,
      );

      expect(screen.getByRole("alert")).toHaveStyle({ color: "#A04640" });
      expect(screen.getByTestId("glyph-alert", { includeHiddenElements: true })).toHaveProp(
        "stroke",
        "#A04640",
      );
      expect(screen.getByRole("button", { name: "Reintentar" })).toHaveStyle({
        backgroundColor: "#93615D",
      });
    },
  );
});
