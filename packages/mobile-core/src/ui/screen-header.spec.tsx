import { fireEvent, render, within } from "@testing-library/react-native";
import { Dimensions, StyleSheet } from "react-native";

import { SafeAreaProvider } from "react-native-safe-area-context";

import { Screen, ScreenHeader, ScreenTopBar, WideScreens } from "../index";
import { DetailPanelContext } from "./detail-panel-context";
import { colors, spacing } from "./tokens";
import { textVariants } from "./type-scale";
import { Text } from "./text";

// Redesign (option 3, rule 1): one header for both apps — the serif title top
// left on the ground, and on a detail screen the back control with the
// previous screen's name on its own row above it.
const metrics = {
  frame: { height: 844, width: 390, x: 0, y: 0 },
  insets: { bottom: 34, left: 0, right: 0, top: 47 },
};
describe("ScreenHeader", () => {
  it("puts the back arrow on its own row above a titulo-pagina title", async () => {
    const onBack = jest.fn();
    const screen = await render(<ScreenHeader onBack={onBack} title="Mi plan" />);

    expect(screen.getByRole("header", { name: "Mi plan" })).toHaveStyle({
      ...textVariants["titulo-pagina"],
      color: "#4A4A4A",
    });
    const back = screen.getByRole("button", { name: "Volver" });
    expect(back).toHaveStyle({ minHeight: 44, minWidth: 44 });
    await fireEvent.press(back);
    expect(onBack).toHaveBeenCalled();
  });

  it("draws no rule under the title", async () => {
    const screen = await render(<ScreenHeader onBack={jest.fn()} title="Mi plan" />);

    expect(screen.getByTestId("screen-header")).not.toHaveStyle({ borderBottomWidth: 1 });
  });

  it("keeps the chevron inside the content edge, so a scroll view never clips it", async () => {
    const screen = await render(<ScreenHeader onBack={jest.fn()} title="Reformer" />);

    expect(screen.getByRole("button", { name: "Volver" })).not.toHaveStyle({ marginLeft: -10 });
  });

  it("draws only the title on a tab's root screen", async () => {
    const screen = await render(<ScreenHeader title="Mis reservas" />);

    expect(screen.queryByRole("button", { name: "Volver" })).toBeNull();
    expect(screen.getByRole("header", { name: "Mis reservas" })).toBeOnTheScreen();
  });

  it("puts an action at the end of the arrow's row and a quiet line under the title", async () => {
    const screen = await render(
      <ScreenHeader
        action={<Text variant="valor">Marcar leídas</Text>}
        onBack={jest.fn()}
        subtitle="3 sin leer"
        title="Notificaciones"
      />,
    );

    expect(screen.getByText("Marcar leídas")).toBeOnTheScreen();
    // E-F06 (audit SE-14): the action stands alone, with no capsule behind it.
    const holder = StyleSheet.flatten(screen.getByTestId("screen-header-action").props.style);
    expect(holder.backgroundColor).toBeUndefined();
    expect(holder.shadowOpacity).toBeUndefined();
    expect(holder.paddingHorizontal).toBeUndefined();
    expect(screen.getByText("3 sin leer")).toHaveStyle({
      ...textVariants.cuerpo,
      color: "#4A4A4A",
    });
  });

  it("draws no band: the title stands on the ground, 16 pt from the edge", async () => {
    const screen = await render(<ScreenHeader onBack={jest.fn()} title="Mi crédito" />);

    expect(screen.getByTestId("screen-header")).toHaveStyle({
      backgroundColor: "transparent",
      paddingHorizontal: 16,
    });
    expect(screen.getByTestId("screen-header")).not.toHaveStyle({ borderBottomLeftRadius: 28 });
  });

  it("draws the back control as a 36 pt white disc with the previous screen's name", async () => {
    const screen = await render(
      <ScreenHeader backLabel="Perfil" onBack={jest.fn()} title="Mi crédito" />,
    );

    expect(screen.getByTestId("back-disc")).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderRadius: 18,
      height: 36,
      width: 36,
    });
    expect(screen.getByText("Perfil")).toHaveStyle(textVariants["compacto-600"]);
    expect(screen.getByRole("button", { name: "Volver a Perfil" })).toHaveStyle({ minHeight: 44 });
  });

  it("reaches past a padded Screen's padding and top safe area to its edges", async () => {
    const screen = await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <Screen>
          <ScreenHeader onBack={jest.fn()} title="Mi plan" />
        </Screen>
      </SafeAreaProvider>,
    );

    expect(screen.getByTestId("screen-header")).toHaveStyle({
      marginHorizontal: -spacing.lg,
      marginTop: -(spacing.lg + 47),
      paddingTop: spacing.lg + 47,
    });
  });

  it("reaches through its parent screen's top padding when nested in a pane", async () => {
    const screen = await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <Screen>
          <Screen>
            <ScreenHeader onBack={jest.fn()} title="Lucía Fernández" />
          </Screen>
        </Screen>
      </SafeAreaProvider>,
    );

    expect(screen.getByTestId("screen-header")).toHaveStyle({
      marginTop: -(spacing.lg + spacing.lg + 47),
    });
  });

  // E-D04 and E-D04T: the queue's place is a small tag, never a second capsule.
  it("ends the back row with the eyebrow as a tag and lifts it over the title beside a list", async () => {
    const header = <ScreenHeader eyebrow="2 de 3" eyebrowTag onBack={jest.fn()} title="Pago" />;
    const screen = await render(header);

    const tag = screen.getByTestId("screen-header-eyebrow-tag");
    expect(tag).toHaveStyle({ backgroundColor: colors.secondaryTint, borderRadius: 8 });
    expect(tag.parent?.parent).toContainElement(screen.getByTestId("back-bar"));
    expect(screen.queryByTestId("screen-header-eyebrow-capsule")).toBeNull();

    await screen.rerender(
      <DetailPanelContext.Provider value={true}>{header}</DetailPanelContext.Provider>,
    );
    expect(screen.queryByTestId("back-bar")).toBeNull();
    expect(screen.getByTestId("screen-header-eyebrow-tag")).toBeOnTheScreen();
  });

  it("puts the eyebrow on a white capsule and an accessory at the end of the title", async () => {
    const screen = await render(
      <ScreenHeader
        eyebrow="Instructora · Jueves 19"
        title="Hola, Daniela"
        titleAccessory={<Text variant="valor">Campana</Text>}
      />,
    );

    expect(screen.getByText("Instructora · Jueves 19")).toHaveStyle(textVariants["etiqueta-chica"]);
    expect(screen.getByText("Instructora · Jueves 19").parent).toHaveStyle({
      backgroundColor: "#FFFDFA",
    });
    expect(screen.getByText("Campana")).toBeOnTheScreen();
  });
});

// Follow-up 289 (02T): a tablet page can keep the band's content in its column.
describe("ScreenHeader's tablet width", () => {
  afterEach(() => jest.restoreAllMocks());

  const header = <ScreenHeader eyebrow="Jueves 19" tabletWidth={720} title="Hola, Carla" />;

  it("centres the band's content at that width on a tablet page", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ fontScale: 1, height: 1194, scale: 2, width: 834 });
    const screen = await render(header, { wrapper: WideScreens });

    expect(screen.getByTestId("screen-header-content")).toHaveStyle({
      alignSelf: "center",
      gap: spacing.sm,
      maxWidth: 720,
    });
  });

  it("adds nothing on a phone, and centres it on the staff app's tablets too (10A)", async () => {
    const phone = await render(header, { wrapper: WideScreens });
    expect(phone.queryByTestId("screen-header-content")).toBeNull();

    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ fontScale: 1, height: 1194, scale: 2, width: 834 });
    const staff = await render(header);
    expect(staff.getByTestId("screen-header-content")).toHaveStyle({ maxWidth: 720 });
  });
});

// 19T (audit CH-21): on a tablet Notificaciones keeps «Marcar leídas» at the
// end of the title's line, bottom-aligned, under the back link.
describe("ScreenHeader's action beside the title", () => {
  afterEach(() => jest.restoreAllMocks());

  const header = (
    <ScreenHeader
      action={<Text variant="valor">Marcar leídas</Text>}
      actionBesideTitle
      backLabel="Inicio"
      onBack={jest.fn()}
      title="Notificaciones"
    />
  );

  it("moves the action to the title's line on a tablet page", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ fontScale: 1, height: 1194, scale: 2, width: 834 });
    const screen = await render(header, { wrapper: WideScreens });

    const titleRow = screen.getByTestId("screen-header-title-row");
    expect(within(titleRow).getByText("Marcar leídas")).toBeOnTheScreen();
    expect(titleRow).toHaveStyle({ alignItems: "flex-end" });
    expect(screen.getByRole("button", { name: "Volver a Inicio" })).toBeOnTheScreen();
    expect(screen.queryByTestId("screen-header-action")).toBeNull();
  });

  it("keeps the action in the back row on a phone", async () => {
    const screen = await render(header, { wrapper: WideScreens });

    expect(
      within(screen.getByTestId("screen-header-action")).getByText("Marcar leídas"),
    ).toBeOnTheScreen();
  });
});

describe("ScreenTopBar", () => {
  it("pads the band 16 pt on each side (walkthrough n.º 8)", async () => {
    const bare = await render(<ScreenTopBar onBack={jest.fn()} title="Recuperar contraseña" />);
    expect(bare.getByTestId("screen-top-bar")).toHaveStyle({ paddingHorizontal: 16 });
  });

  it("is the shared header", async () => {
    const screen = await render(<ScreenTopBar onBack={jest.fn()} title="Mi crédito" />);

    expect(screen.getByRole("header", { name: "Mi crédito" })).toHaveStyle(
      textVariants["titulo-pagina"],
    );
  });
});

// Follow-up 360: Inicio's greeting over its big drawing.
describe("ScreenHeader titleVariant", () => {
  it("draws the title in it, and lets it grow only to 1.1", async () => {
    const screen = await render(
      <ScreenHeader title="Hola, Gilian" titleVariant="momento-tableta" />,
    );

    const title = screen.getByRole("header", { name: "Hola, Gilian" });
    expect(title).toHaveStyle(textVariants["momento-tableta"]);
    expect(title).toHaveProp("maxFontSizeMultiplier", 1.1);
  });
});
