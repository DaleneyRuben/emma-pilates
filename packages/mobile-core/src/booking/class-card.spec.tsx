import { fireEvent, render } from "@testing-library/react-native";

import {
  CancelledFold,
  ClassList,
  ClassRow,
  NextClassHero,
  placesLabel,
  fewPlacesNote,
} from "../index";
import { Text } from "../ui/text";

// FIX-089 (ClaseE, owner 2026-11-19): one class card for every list of classes.
describe("NextClassHero", () => {
  it("draws the next class on Palo de rosa with large Crema Lora", async () => {
    const onPress = jest.fn();
    const screen = await render(
      <NextClassHero
        detail="Achumani · Lucía y Elena"
        eyebrow="Próxima · en 40 min"
        onPress={onPress}
        places="2 de 8"
        title="08:00 · Mat Pilates"
      />,
    );

    expect(screen.getByTestId("next-class-hero")).toHaveStyle({ backgroundColor: "#DABDB8" });
    expect(screen.getByText("08:00 · Mat Pilates")).toHaveStyle({
      color: "#6A4643",
      fontFamily: "CrimsonPro_600SemiBold",
      fontSize: 24,
    });
    // The eyebrow is upper case by its variant, never by `.toUpperCase()`.
    expect(screen.getByText("Próxima · en 40 min")).toHaveStyle({
      fontFamily: "FiraSans_600SemiBold",
      textTransform: "uppercase",
    });
    expect(screen.getByText("2 de 8")).toBeOnTheScreen();
    expect(screen.getByText("Achumani · Lucía y Elena")).toHaveStyle({ color: "#6A4643" });
    await fireEvent.press(screen.getByRole("button"));
    expect(onPress).toHaveBeenCalled();
  });

  // E-I05: «Quién viene»'s hero has no eyebrow, and no empty line takes its place.
  it("leaves the eyebrow line out when there is none", async () => {
    const screen = await render(
      <NextClassHero detail="vie 27 nov · Achumani" title="08:00 · Mat Pilates" />,
    );

    expect(screen.queryAllByText("")).toHaveLength(0);
    expect(screen.queryByTestId("next-class-hero-top")).toBeNull();
  });
});

// «Propuestas actualizadas» (owner 2026-11-19): under the hero, who is coming
// as circles of initials, «+N» past five; 1.7.0: cacao on #EFE1DD.
describe("NextClassHero attendees", () => {
  it("draws each attendee as a Crema initials circle", async () => {
    const screen = await render(
      <NextClassHero attendees={["LM", "SP"]} eyebrow="Próxima" title="08:00 · Mat Pilates" />,
    );

    const circles = screen.getAllByTestId("hero-attendee");
    expect(circles).toHaveLength(2);
    expect(circles[0]).toHaveStyle({ backgroundColor: "#EFE1DD" });
    expect(screen.getByText("LM")).toHaveStyle({ color: "#6A4643" });
    expect(screen.getByTestId("next-class-hero").props.accessibilityLabel).toMatch(/Vienen 2 más$/);
  });

  it("keeps five circles and counts the rest as «+N»", async () => {
    const screen = await render(
      <NextClassHero
        attendees={["A", "B", "C", "D", "E", "F", "G"]}
        eyebrow="Próxima"
        title="08:00 · Mat Pilates"
      />,
    );

    expect(screen.getAllByTestId("hero-attendee")).toHaveLength(6);
    expect(screen.getByText("+2")).toBeOnTheScreen();
  });

  it("leaves the row out when nobody else is coming", async () => {
    const screen = await render(
      <NextClassHero attendees={[]} eyebrow="Próxima" title="08:00 · Mat Pilates" />,
    );

    expect(screen.queryByTestId("hero-attendees")).toBeNull();
  });
});

describe("ClassRow in a ClassList", () => {
  // Audit E30 (kit `row` with its type): the thumbnail, the hour in
  // titulo-lista, the class, the quiet line and the places at the end.
  it("draws a tile as a closed outlined card (344q)", async () => {
    const screen = await render(<ClassRow testID="tile" tile time="18:00" title="Mat Pilates" />);

    expect(screen.getByTestId("tile")).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderColor: "#DABDB8",
      borderRadius: 20,
      borderWidth: 1,
    });
  });

  it("puts the class's thumbnail, the hour, the class and branch, and the places at the end", async () => {
    const screen = await render(
      <ClassList>
        <ClassRow detail="Achumani" places="1 de 8" time="16:00" title="Reformer" />
        <ClassRow detail="Achumani" places="0 de 10" time="17:00" title="Mat Pilates" />
      </ClassList>,
    );

    expect(screen.getByTestId("class-list")).toHaveStyle({
      backgroundColor: "transparent",
      borderRadius: 0,
    });
    expect(screen.getAllByTestId("class-thumb")).toHaveLength(2);
    expect(screen.queryByTestId("type-bar")).toBeNull();
    expect(screen.getByText("16:00")).toHaveStyle({
      fontFamily: "CrimsonPro_600SemiBold",
      fontSize: 22,
    });
    expect(screen.getByText("Reformer")).toHaveStyle({ fontFamily: "FiraSans_500Medium" });
    expect(screen.getByText("1 de 8")).toHaveStyle({ fontFamily: "FiraSans_500Medium" });
    expect(screen.getAllByTestId("class-list-divider")).toHaveLength(1);
  });

  // Audit E11 (rule 32): the chosen row is filled rosa profundo, its words white.
  it("fills the chosen row in 600 with white words", async () => {
    const screen = await render(
      <ClassRow
        onPress={jest.fn()}
        places="1 de 8"
        selected
        testID="row"
        time="16:00"
        title="Reformer"
      />,
    );

    // 03T, E-H01T2: a closed block, radius 16.
    expect(screen.getByTestId("row")).toHaveStyle({
      backgroundColor: "#93615D",
      borderRadius: 16,
    });
    expect(screen.getByText("Reformer")).toHaveStyle({ color: "#FFFDFA" });
    expect(screen.getByText("1 de 8")).toHaveStyle({ color: "#FFFDFA" });
    // Its panel already shows it: no chevron (H01T).
    expect(screen.queryByTestId("chevron", { includeHiddenElements: true })).toBeNull();
  });

  it("is one button for a screen reader when it opens something", async () => {
    const onPress = jest.fn();
    const screen = await render(
      <ClassRow
        detail="Achumani"
        onPress={onPress}
        places="1 de 8"
        time="16:00"
        title="Reformer"
      />,
    );

    await fireEvent.press(
      screen.getByRole("button", { name: "16:00, Reformer, Achumani, 1 de 8" }),
    );
    expect(onPress).toHaveBeenCalled();
  });
});

describe("CancelledFold", () => {
  it("folds cancelled classes into one line that opens them", async () => {
    const screen = await render(
      <CancelledFold count={3}>
        <Text variant="cuerpo">Reformer 19:00</Text>
      </CancelledFold>,
    );

    expect(screen.getByText("3 canceladas por mínimo")).toBeOnTheScreen();
    expect(screen.queryByText("Reformer 19:00")).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "3 canceladas por mínimo, Ver" }));
    expect(screen.getByText("Reformer 19:00")).toBeOnTheScreen();
  });

  it("speaks in the singular and draws nothing without cancellations", async () => {
    const one = await render(
      <CancelledFold count={1}>
        <Text variant="cuerpo">x</Text>
      </CancelledFold>,
    );
    expect(one.getByText("1 cancelada por mínimo")).toBeOnTheScreen();
    const none = await render(
      <CancelledFold count={0}>
        <Text variant="cuerpo">x</Text>
      </CancelledFold>,
    );
    expect(none.toJSON()).toBeNull();
  });
});

// Tester Android A1: «jue 10 dic · Equipetrol · 2/14 reservas» lost its end.
// A shrink-only line in a row is measured one line tall on Android and the
// hero clips the rest; a line that fills the row's width wraps in full.
describe("NextClassHero detail", () => {
  it("lets a long detail take the row's width and wrap", async () => {
    const screen = await render(
      <NextClassHero
        detail="jue 10 dic · Equipetrol · 2/14 reservas"
        eyebrow="Próxima · en 40 min"
        title="16:03 · Mat Pilates"
      />,
    );

    expect(screen.getByText("jue 10 dic · Equipetrol · 2/14 reservas")).toHaveStyle({
      flex: 1,
      minWidth: 0,
    });
    expect(screen.getByText("jue 10 dic · Equipetrol · 2/14 reservas")).not.toHaveProp(
      "numberOfLines",
    );
  });
});

describe("ClassRow detail", () => {
  it("keeps a long detail on one line when asked", async () => {
    const screen = await render(
      <ClassRow detail="Achumani · Daniela Ortiz" detailLines={1} time="16:00" title="Reformer" />,
    );

    expect(screen.getByText("Achumani · Daniela Ortiz")).toHaveProp("numberOfLines", 1);
  });
});

describe("CancelledFold without a single reason", () => {
  it("says the count alone when the causes differ", async () => {
    const screen = await render(
      <CancelledFold count={2} reason="">
        <Text variant="cuerpo">x</Text>
      </CancelledFold>,
    );

    expect(screen.getByRole("button", { name: "2 canceladas, Ver" })).toBeOnTheScreen();
  });
});

describe("placesLabel", () => {
  it("says the places as «N de M»", () => {
    expect(placesLabel(2, 8)).toBe("2 de 8");
  });
});

// Owner, 2026-11-28: the Client and Staff rows warn from 3 places left; the
// test session (item 4): on its own line, so the class keeps its one line.
describe("fewPlacesNote", () => {
  it("says how few places are left from 3 down to 1", () => {
    expect(fewPlacesNote({ availableSeats: 3 })).toBe("Quedan 3 lugares");
    expect(fewPlacesNote({ availableSeats: 1 })).toBe("Queda 1 lugar");
  });

  it("says nothing from 4 left, or when full", () => {
    expect(fewPlacesNote({ availableSeats: 4 })).toBeUndefined();
    expect(fewPlacesNote({ availableSeats: 0 })).toBeUndefined();
  });
});

describe("ClassRow's note", () => {
  it("goes on its own line under the class, the places staying at the end", async () => {
    const screen = await render(
      <ClassRow
        detail="Emma Vargas · 50 min"
        note="Quedan 3 lugares"
        places="9 de 12"
        time="10:00"
        title="Reformer Pilates"
      />,
    );

    expect(screen.getByTestId("class-row-note")).toHaveTextContent("Quedan 3 lugares");
    expect(screen.getByText("9 de 12")).toBeOnTheScreen();
    expect(
      screen.getByLabelText(
        "10:00, Reformer Pilates, Emma Vargas · 50 min, 9 de 12, Quedan 3 lugares",
      ),
    ).toBeOnTheScreen();
  });
});
