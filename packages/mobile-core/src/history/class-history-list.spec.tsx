import { fireEvent, render, within } from "@testing-library/react-native";
import { Dimensions, StyleSheet } from "react-native";

import { illustrations } from "../ui/illustrations";
import { WideScreens } from "../ui/tablet-layout";

import { ClassHistoryList } from "./class-history-list";

const entry = (
  bookingId: string,
  startsAt: string,
  classTypeName = "Reformer Pilates",
  trainerName = "Emma Vargas",
  branchName = "Centro",
) => ({
  bookingId,
  sessionId: `session-${bookingId}`,
  classTypeName,
  trainerName,
  trainerPhoto: null,
  branchName,
  startsAt,
  endsAt: startsAt,
  outcome: "attended" as "attended" | "absent",
});

const history = [
  entry("3", "2026-09-05T13:00:00.000Z", "Mat Pilates", "Daniela Ortiz", "Urubó"),
  entry("2", "2026-08-26T11:00:00.000Z"),
  entry("1", "2026-08-19T11:00:00.000Z"),
];

const flat = (element: { props: { style?: unknown } } | null | undefined) =>
  StyleSheet.flatten(element?.props.style) as Record<string, unknown>;

// Rosa Emma (C05d): the summary is the 600 hero and each month a white card
// under its title, with the classes divided by hairlines.
describe("ClassHistoryList", () => {
  // Audit CD-04 (C05d, E-R10): the hero carries the white cobra on the right,
  // the lead in `compacto` and the count in `titulo-seccion`.
  it("opens with the lead and the count since the oldest month on the hero", async () => {
    const screen = await render(<ClassHistoryList entries={history} lead="Has asistido a" />);

    expect(screen.getByText("Has asistido a")).toHaveStyle({ color: "#6A4643", fontSize: 14 });
    expect(screen.getByText("3 clases desde agosto")).toHaveStyle({
      color: "#6A4643",
      fontFamily: "FiraSans_600SemiBold",
      fontSize: 20,
      // 1-77: it wraps before the drawing.
      maxWidth: 210,
    });
    expect(screen.getByTestId("class-history-summary")).toHaveStyle({
      backgroundColor: "#DABDB8",
      borderRadius: 24,
      minHeight: 92,
      paddingBottom: 20,
      paddingHorizontal: 20,
      paddingTop: 18,
    });
  });

  // Rule R06: the white cobra whole beside the words, once both are measured.
  it("draws the cobra beside the words where it fits", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ fontScale: 1, height: 844, scale: 2, width: 390 });
    const screen = await render(<ClassHistoryList entries={history} lead="Has asistido a" />);
    const layout = (height: number, width: number, x: number, y: number) => ({
      nativeEvent: { layout: { height, width, x, y } },
    });
    await fireEvent(screen.getByTestId("class-history-summary"), "layout", layout(110, 342, 0, 0));
    await fireEvent(screen.getByTestId("class-history-words"), "layout", layout(50, 302, 20, 18));
    await fireEvent(screen.getByText("Has asistido a"), "textLayout", {
      nativeEvent: { lines: [{ text: "Has asistido a", width: 150 }] },
    });

    const figure = screen.getByTestId("class-history-figure", { includeHiddenElements: true });
    expect(figure).toHaveStyle({ position: "absolute" });
    expect(figure.children[0]).toHaveProp("source", illustrations.cobraWhite);
    jest.restoreAllMocks();
  });

  it("draws the tablet hero wider (07T)", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ fontScale: 1, height: 1194, scale: 2, width: 834 });
    const screen = await render(
      <WideScreens>
        <ClassHistoryList entries={history} lead="Has asistido a" />
      </WideScreens>,
    );

    expect(screen.getByTestId("class-history-summary")).toHaveStyle({ paddingHorizontal: 24 });
    jest.restoreAllMocks();
  });

  // Audit 2-140 (E-R10T): the staff app's tablet stretches the phone's list.
  it("draws the phone's joined months on a tablet without month cards", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ fontScale: 1, height: 1194, scale: 2, width: 834 });
    const screen = await render(
      <WideScreens>
        <ClassHistoryList entries={history} lead="Asistió a" monthCards={false} />
      </WideScreens>,
    );

    expect(screen.queryByTestId("class-history-grid")).toBeNull();
    expect(screen.getAllByTestId("class-history-card").length).toBeGreaterThan(0);
    expect(screen.getByText("Agosto 2026")).toHaveStyle({ fontSize: 20 });
    jest.restoreAllMocks();
  });

  // Audit CD-21 (07T): the tablet's month strip is a crema card.
  it("draws the tablet's month strip as a crema card", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ fontScale: 1, height: 1194, scale: 2, width: 834 });
    const screen = await render(
      <WideScreens>
        <ClassHistoryList entries={history} lead="Has asistido a" />
      </WideScreens>,
    );

    const heading = screen.getByText("Agosto 2026");
    expect(heading).toHaveStyle({ fontFamily: "FiraSans_600SemiBold", fontSize: 20 });
    expect(heading.parent).toHaveStyle({
      backgroundColor: "#FAF7F2",
      paddingVertical: 14,
    });
    expect(screen.getByText("2 clases")).toHaveStyle({
      fontFamily: "FiraSans_600SemiBold",
      fontSize: 12,
    });
    jest.restoreAllMocks();
  });

  // Audit CD-03 (C05d, E-R10): on the phone each month is a serif title on
  // the ground, its count on the right, above the white card of its classes.
  it("titles each month above its white card with its class count", async () => {
    const screen = await render(<ClassHistoryList entries={history} lead="Has asistido a" />);

    const heading = screen.getByRole("header", { name: "Agosto 2026" });
    expect(heading).toHaveStyle({ fontFamily: "FiraSans_600SemiBold", fontSize: 20 });
    expect(heading.parent).not.toHaveStyle({ backgroundColor: "#FEF6F2" });
    expect(screen.getByText("2 clases")).toHaveStyle({
      fontFamily: "FiraSans_500Medium",
      fontSize: 14,
    });
    expect(screen.getByText("1 clase")).toBeOnTheScreen();
    const cards = screen.getAllByTestId("class-history-card");
    expect(cards).toHaveLength(2);
    expect(cards[1]).toHaveStyle({ backgroundColor: "transparent", borderRadius: 0 });
    expect(within(cards[1]).queryByText("Agosto 2026")).toBeNull();
    expect(within(cards[1]).getAllByTestId("class-history-row")).toHaveLength(2);
  });

  // Audit CD-02 (C05d, 07T, E-R10): the standard class row, the class's
  // drawing in its disc, «día mes · hora» in serif, the class and the place.
  it("draws each class as a row with its drawing and date line, divided by hairlines", async () => {
    const screen = await render(<ClassHistoryList entries={history} lead="Has asistido a" />);

    const rows = screen.getAllByTestId("class-history-row");
    expect(rows).toHaveLength(3);
    for (const row of rows) {
      expect(flat(row)).not.toHaveProperty("backgroundColor");
      expect(flat(row)).toMatchObject({ gap: 10, paddingVertical: 10 });
      // 344u: it starts and ends with the lines.
      expect(flat(row)).not.toHaveProperty("paddingHorizontal");
    }
    // The last row of a group has no rule under it.
    expect(flat(rows[2])).not.toHaveProperty("borderBottomWidth");

    expect(screen.getAllByTestId("class-thumb")).toHaveLength(3);
    expect(screen.getByText("sáb 5 sept · 09:00")).toHaveStyle({
      fontFamily: "FiraSans_600SemiBold",
      fontSize: 20,
    });
    expect(screen.queryByText("05")).toBeNull();
    expect(screen.getByText("Mat Pilates")).toHaveStyle({
      fontFamily: "FiraSans_500Medium",
      fontSize: 14,
    });
    expect(screen.getByText("Daniela Ortiz · Urubó")).toHaveStyle({
      color: "#4A4A4A",
      fontSize: 14,
    });
  });

  it("reads each row to a screen reader with its full date and hour", async () => {
    const screen = await render(<ClassHistoryList entries={history} lead="Has asistido a" />);

    expect(
      screen.getByLabelText("Sábado 5 de septiembre, 09:00, Mat Pilates, Daniela Ortiz · Urubó"),
    ).toBeOnTheScreen();
  });

  // The owner's pick C: the row names the Trainer without a face.
  it("names each Trainer without a face", async () => {
    const screen = await render(<ClassHistoryList entries={history} lead="Has asistido a" />);

    expect(screen.getByText("Daniela Ortiz · Urubó")).toBeOnTheScreen();
    expect(screen.queryByLabelText("Foto de Daniela Ortiz")).toBeNull();
  });

  // Item 11 (owner, option A, board A-etiqueta): a no-show in its place, its disc muted,
  // «No asististe» on the right, and the note under the hero.
  describe("with a no-show", () => {
    const withAbsence = [
      entry("3", "2026-11-25T13:00:00.000Z", "Mat Pilates"),
      { ...entry("2", "2026-11-20T22:30:00.000Z"), outcome: "absent" as const },
      entry("1", "2026-10-30T13:00:00.000Z"),
    ];

    it("marks the row, counts it apart and explains it once", async () => {
      const screen = await render(<ClassHistoryList entries={withAbsence} lead="Has asistido a" />);

      expect(screen.getByText("2 clases desde octubre")).toBeOnTheScreen();
      expect(screen.getByText("Las faltas también descuentan una clase de tu plan.")).toHaveStyle({
        fontSize: 14,
        textAlign: "center",
      });
      expect(screen.getByText("1 clase · 1 falta")).toBeOnTheScreen();
      const rows = screen.getAllByTestId("class-history-row");
      expect(rows).toHaveLength(3);
      const missed = within(rows[1]);
      expect(missed.getByText("No asististe")).toHaveStyle({
        color: "#4A4A4A",
        fontFamily: "FiraSans_600SemiBold",
        fontSize: 12,
      });
      expect(missed.getByTestId("class-history-absent")).toHaveStyle({
        borderColor: "#C8A09D",
        borderRadius: 999,
        borderWidth: 1.5,
      });
      expect(missed.getByTestId("class-thumb")).toHaveStyle({ opacity: 0.45 });
      expect(rows[1].props.accessibilityLabel).toMatch(/, no asististe$/);
      expect(within(rows[0]).queryByText("No asististe")).toBeNull();
      expect(within(rows[0]).getByTestId("class-thumb")).not.toHaveStyle({ opacity: 0.45 });
    });

    it("says nothing about no-shows when there are none", async () => {
      const screen = await render(<ClassHistoryList entries={history} lead="Has asistido a" />);

      expect(screen.queryByText("Las faltas también descuentan una clase de tu plan.")).toBeNull();
      expect(screen.queryByText("No asististe")).toBeNull();
    });

    it("marks the no-show on a tablet's class card too (07T)", async () => {
      jest
        .spyOn(Dimensions, "get")
        .mockReturnValue({ fontScale: 1, height: 1194, scale: 2, width: 834 });
      const screen = await render(
        <WideScreens>
          <ClassHistoryList entries={withAbsence} lead="Has asistido a" />
        </WideScreens>,
      );

      expect(screen.getByText("No asististe")).toBeOnTheScreen();
      expect(
        screen.getByText("Las faltas también descuentan una clase de tu plan."),
      ).toBeOnTheScreen();
      jest.restoreAllMocks();
    });
  });

  // UI audit, STA-039: the team read the history as if it were the Client's.
  it("speaks of the Client to the team", async () => {
    const missed = { ...history[1]!, outcome: "absent" as const };
    const screen = await render(
      <ClassHistoryList entries={[history[0]!, missed]} lead="Asistió a" toStaff />,
    );

    expect(
      screen.getByText("Las faltas también descuentan una clase de su plan."),
    ).toBeOnTheScreen();
    expect(screen.getByText("No asistió")).toBeOnTheScreen();
    expect(screen.queryByText("No asististe")).toBeNull();
  });
});
