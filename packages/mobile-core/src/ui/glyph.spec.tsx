import { render } from "@testing-library/react-native";

import { Glyph, glyphShapes } from "./glyph";

const hidden = { includeHiddenElements: true };

// MOB-042: the frames draw their small line icons on one 24-unit grid
// (02's shortcut tiles, the Trainer and Branch lines of 03, S02, S07, and
// S13, the picker pin), so one glyph primitive holds every shape.
describe("Glyph", () => {
  it("draws a named shape in Palo de rosa at stroke 1.3 by default", async () => {
    const screen = await render(<Glyph name="calendar" size={22} />);

    const icon = screen.getByTestId("glyph-calendar", hidden);
    expect(icon).toHaveProp("stroke", "#93615D");
    expect(icon).toHaveProp("strokeWidth", 1.3);
    expect(icon).toHaveProp("width", 22);
    expect(icon).toHaveProp("height", 22);
    expect(icon).toHaveProp("accessibilityElementsHidden", true);
  });

  it("takes another colour and stroke for the disabled tile and the empty states", async () => {
    const screen = await render(
      <Glyph color="#93615D" name="calendar" size={22} strokeWidth={1.1} testID="tile" />,
    );

    const icon = screen.getByTestId("tile", hidden);
    expect(icon).toHaveProp("stroke", "#93615D");
    expect(icon).toHaveProp("strokeWidth", 1.1);
  });

  it("knows the pin, person, trend, and lock shapes the rows use", async () => {
    const screen = await render(
      <>
        <Glyph name="pin" size={17} />
        <Glyph name="person" size={17} />
        <Glyph name="trend" size={22} />
        <Glyph name="lock" size={19} />
      </>,
    );

    for (const name of ["pin", "person", "trend", "lock"]) {
      expect(screen.getByTestId(`glyph-${name}`, hidden)).toBeOnTheScreen();
    }
  });

  // Follow-up 346: a freeze is a «Pausa», two bars in the clock's circle.
  it("knows the pause in a circle and no longer the snowflake", () => {
    const [circle, bars] = glyphShapes.circlePause.props.children;
    expect(circle.props).toMatchObject({ cx: 12, cy: 12, r: 8.5 });
    expect(bars.props.d).toBe("M10 9v6M14 9v6");
    expect(glyphShapes).not.toHaveProperty("snowflake");
  });

  it("knows the shapes the client v2 boards add", async () => {
    const names = [
      "camera",
      "copy",
      "document",
      "faceId",
      "fingerprint",
      "flame",
      "health",
      "image",
      "logout",
      "mail",
      "personAdd",
      "phone",
      "receipt",
      "refresh",
      "share",
      "shield",
      "sun",
      "tag",
      "undo",
      "upload",
      // Follow-up 332.
      "store",
      "sock",
      "walk",
      "chat",
      "list",
      // E-C14, E-C20, E-K02: calling and writing to a Client.
      "handset",
      "whatsapp",
    ] as const;
    const screen = await render(
      <>
        {names.map((name) => (
          <Glyph key={name} name={name} size={18} />
        ))}
      </>,
    );

    for (const name of names) {
      expect(glyphShapes).toHaveProperty(name);
      expect(screen.getByTestId(`glyph-${name}`, hidden)).toBeOnTheScreen();
    }
  });

  // Audit row 29: «deshacer», «sol» and «salir» draw the kit's own paths;
  // «salir» leaves to the left of its door.
  it("draws undo and logout as the kit does", () => {
    expect(glyphShapes.undo.props.d).toBe("M8.5 5L4.5 9l4 4M4.5 9h9.5a5 5 0 0 1 0 10H11");
    expect(glyphShapes.logout.props.d).toBe(
      "M14 4.5h3.5a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H14M10 8l-4 4 4 4M6 12h9",
    );
  });

  // CE-9: the kit's upload, an arrow over a flat line (C10, C10u2).
  it("draws upload as the kit's arrow over a flat line", () => {
    expect(glyphShapes.upload.props.d).toBe("M12 16V5M8 9l4-4 4 4M5 19h14");
  });

  // Follow-up 331: a Plan on hold is two upright bars.
  // E-D01: «Asistencia por revisar», a clipboard with a check.
  it("draws the clipboard with a check as the board does", () => {
    expect(glyphShapes.clipboardCheck).toBeDefined();
  });

  it("draws pause as two bars", () => {
    expect(glyphShapes.pause.props.d).toBe("M9 6v12M15 6v12");
  });

  // CE-10: the kit's hourglass is curved, with no sand line (C11, C24b).
  it("draws the hourglass as the kit's curved one", () => {
    expect(glyphShapes.hourglass.props.d).toBe(
      "M7 4h10M7 20h10M8 4c0 4 4 5 4 8s-4 4-4 8M16 4c0 4-4 5-4 8s4 4 4 8",
    );
  });
});
