import { fireEvent, render, within } from "@testing-library/react-native";

import { NoticeRow } from "./notice-row";

const hidden = { includeHiddenElements: true };

// Redesign (rule 18, kit `note`): an informative line is an icon and words on
// a white strip, never the shape or shadow of a button.
describe("NoticeRow", () => {
  it("draws the alert glyph alone and one compacto line on a white strip", async () => {
    const screen = await render(
      <NoticeRow
        message="Esto no se puede deshacer. La clase no tiene reservas."
        testID="notice"
      />,
    );

    expect(screen.getByTestId("notice")).toHaveStyle({
      alignItems: "flex-start",
      backgroundColor: "#FFFDFA",
      borderRadius: 14,
      flexDirection: "row",
      gap: 8,
      paddingHorizontal: 12,
      paddingVertical: 10,
    });
    expect(screen.queryByTestId("notice-row-disc", hidden)).toBeNull();
    const glyph = screen.getByTestId("glyph-alert", hidden);
    expect(glyph).toHaveProp("stroke", "#A04640");
    expect(glyph).toHaveProp("strokeWidth", 1.7);
    expect(glyph).toHaveProp("width", 18);
    expect(screen.getByText("Esto no se puede deshacer. La clase no tiene reservas.")).toHaveStyle({
      color: "#4A4A4A",
      flex: 1,
      fontSize: 14,
    });
  });

  it("draws the board's info glyph when asked (C12i rules line)", async () => {
    const screen = await render(<NoticeRow icon="info" message="Elige el primer día." />);
    expect(screen.getByTestId("glyph-info", hidden)).toHaveProp("stroke", "#4A4A4A");

    expect(screen.getByTestId("glyph-info", hidden)).toHaveProp("width", 18);
    expect(screen.queryByTestId("glyph-alert", hidden)).toBeNull();
  });

  // C01c4 and E-K06a: only these strips draw the glyph by the first line.
  it.each([{ soft: true }, { top: true }])(
    "draws a ruled strip's glyph on top with %p",
    async (props) => {
      const screen = await render(
        <NoticeRow bordered message="Dos líneas." testID="notice" {...props} />,
      );
      expect(screen.getByTestId("notice")).toHaveStyle({ alignItems: "flex-start" });
    },
  );

  it("draws the ruled kit aviso with a Destructivo alert and cuerpo ink words (E-D05, E-D14)", async () => {
    const screen = await render(
      <NoticeRow bordered message="Esto no se puede deshacer." testID="notice" />,
    );

    expect(screen.getByTestId("notice")).toHaveStyle({
      alignItems: "center",
      borderColor: "#DABDB8",
      borderWidth: 1,
      gap: 10,
      paddingHorizontal: 14,
      paddingVertical: 12,
    });
    const glyph = screen.getByTestId("glyph-alert", hidden);
    expect(glyph).toHaveProp("stroke", "#A04640");
    expect(glyph).toHaveProp("width", 20);
    expect(screen.getByText("Esto no se puede deshacer.")).toHaveStyle({
      color: "#4A4A4A",
      fontSize: 16,
    });
  });

  it("holds a link under the words inside the strip, in Destructivo on a refusal (E-F01c)", async () => {
    const onPress = jest.fn();
    const screen = await render(
      <NoticeRow
        action={{ label: "Reintentar", onPress }}
        danger
        message="No pudimos subir tu foto."
        testID="notice"
      />,
    );

    const link = within(screen.getByTestId("notice")).getByRole("button", { name: "Reintentar" });
    expect(within(link).getByText("Reintentar")).toHaveStyle({ color: "#A04640", fontSize: 14 });
    await fireEvent.press(link);
    expect(onPress).toHaveBeenCalled();
  });

  it("sets a bold one-line aviso in compacto-600 when strong (C13 `oferta`)", async () => {
    const screen = await render(<NoticeRow icon="tag" message="Tu primera es gratis." strong />);

    expect(screen.getByText("Tu primera es gratis.")).toHaveStyle({
      fontFamily: "FiraSans_500Medium",
      fontSize: 14,
    });
    expect(screen.getByTestId("glyph-tag", hidden)).toBeTruthy();
  });

  // UI audit, CLI-075: a share of the column's height left the sentence none.
  it("gives the sentence its own height under a title", async () => {
    const screen = await render(<NoticeRow message="Actívalas en Ajustes." title="Apagadas" />);

    expect(screen.getByText("Actívalas en Ajustes.")).not.toHaveStyle({ flex: 1 });
  });

  it("fills rosa 50 on a white card when soft (C10q3)", async () => {
    const screen = await render(<NoticeRow icon="check" message="Listo." soft testID="notice" />);

    expect(screen.getByTestId("notice")).toHaveStyle({ backgroundColor: "#FAF7F2" });
  });
});

// Follow-up 360 (C02f4, C02m2): the notice that takes a button's place.
describe("NoticeRow centred", () => {
  it("is as high as the button, with its words in the middle", async () => {
    const screen = await render(
      <NoticeRow
        centred
        icon="info"
        message="Te avisaremos cuando puedas reservar."
        testID="notice"
      />,
    );

    expect(screen.getByTestId("notice")).toHaveStyle({
      alignItems: "center",
      justifyContent: "center",
      minHeight: 54,
    });
    expect(screen.getByText("Te avisaremos cuando puedas reservar.")).toHaveStyle({
      flexShrink: 1,
    });
  });

  // Rule R07, option C (owner, 2027-01-01): no box, whatever else is asked for.
  it.each([
    {},
    { bordered: true },
    { bordered: true, compact: true, soft: true },
    { strong: true },
  ])("draws a failure with no box, on a rose disc and in red (%p)", async (asked) => {
    const screen = await render(
      <NoticeRow {...asked} danger message="La clase ya no tiene lugares." testID="failure" />,
    );

    expect(screen.getByTestId("failure")).toHaveStyle({
      backgroundColor: "transparent",
      paddingHorizontal: 0,
    });
    expect(screen.getByRole("alert")).toHaveStyle({ color: "#A04640", fontSize: 16 });
    expect(screen.getByTestId("glyph-alert", { includeHiddenElements: true }).parent).toHaveStyle({
      backgroundColor: "#EFE1DD",
      width: 36,
    });
  });
});
