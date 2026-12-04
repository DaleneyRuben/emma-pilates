import { render, within } from "@testing-library/react-native";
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

    expect(screen.getByText("Has asistido a")).toHaveStyle({ color: "#FFFBFB", fontSize: 14 });
    expect(screen.getByText("3 clases desde agosto")).toHaveStyle({
      color: "#FFFBFB",
      fontFamily: "Lora_500Medium",
      fontSize: 24,
    });
    expect(screen.getByTestId("class-history-summary")).toHaveStyle({
      backgroundColor: "#93615D",
      borderRadius: 24,
      gap: 4,
      minHeight: 92,
      paddingBottom: 20,
      paddingHorizontal: 20,
      paddingTop: 18,
    });
    const figure = screen.getByTestId("class-history-figure", { includeHiddenElements: true });
    expect(figure).toHaveProp("source", illustrations.cobraWhite);
    expect(figure).toHaveStyle({
      opacity: 0.9,
      position: "absolute",
      right: -34,
      top: 2,
      width: 150,
    });
  });

  it("draws the tablet hero wider, with a larger cobra (07T)", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ fontScale: 1, height: 1194, scale: 2, width: 834 });
    const screen = await render(
      <WideScreens>
        <ClassHistoryList entries={history} lead="Has asistido a" />
      </WideScreens>,
    );

    expect(screen.getByTestId("class-history-summary")).toHaveStyle({ paddingHorizontal: 24 });
    expect(screen.getByTestId("class-history-figure", { includeHiddenElements: true })).toHaveStyle(
      { right: -10, top: -4, width: 170 },
    );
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
    expect(heading).toHaveStyle({ fontFamily: "WorkSans_700Bold", fontSize: 12 });
    expect(heading.parent).toHaveStyle({
      backgroundColor: "#F9F4F2",
      borderColor: "#F9E7DF",
      paddingHorizontal: 18,
      paddingVertical: 14,
    });
    expect(screen.getByText("2 clases")).toHaveStyle({
      fontFamily: "WorkSans_700Bold",
      fontSize: 12,
    });
    jest.restoreAllMocks();
  });

  // Audit CD-03 (C05d, E-R10): on the phone each month is a serif title on
  // the ground, its count on the right, above the white card of its classes.
  it("titles each month above its white card with its class count", async () => {
    const screen = await render(<ClassHistoryList entries={history} lead="Has asistido a" />);

    const heading = screen.getByRole("header", { name: "Agosto 2026" });
    expect(heading).toHaveStyle({ fontFamily: "Lora_500Medium", fontSize: 18 });
    expect(heading.parent).not.toHaveStyle({ backgroundColor: "#FEF6F2" });
    expect(screen.getByText("2 clases")).toHaveStyle({
      fontFamily: "WorkSans_600SemiBold",
      fontSize: 14,
    });
    expect(screen.getByText("1 clase")).toBeOnTheScreen();
    const cards = screen.getAllByTestId("class-history-card");
    expect(cards).toHaveLength(2);
    expect(cards[1]).toHaveStyle({ backgroundColor: "#FFFBFB", borderRadius: 20 });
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
      expect(flat(row)).toMatchObject({ gap: 10, paddingHorizontal: 12, paddingVertical: 10 });
    }
    // The last row of a group has no rule under it.
    expect(flat(rows[1])).toMatchObject({ borderBottomColor: "#F9E7DF", borderBottomWidth: 1 });
    expect(flat(rows[2])).not.toHaveProperty("borderBottomWidth");

    expect(screen.getAllByTestId("class-thumb")).toHaveLength(3);
    expect(screen.getByText("sáb 5 sept · 09:00")).toHaveStyle({
      fontFamily: "Lora_500Medium",
      fontSize: 18,
    });
    expect(screen.queryByText("05")).toBeNull();
    expect(screen.getByText("Mat Pilates")).toHaveStyle({
      fontFamily: "WorkSans_600SemiBold",
      fontSize: 14,
    });
    expect(screen.getByText("Daniela Ortiz · Urubó")).toHaveStyle({
      color: "#93615D",
      fontSize: 13,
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
});
