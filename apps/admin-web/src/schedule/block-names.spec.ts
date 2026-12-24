import { namesFor, typeColour } from "./block-names";

describe("the names in the week's classes (4A)", () => {
  const everyone = [
    "Lorena Choque",
    "María Fernanda Quisbert",
    "Daniela Ortiz",
    "Daniela Ortiz",
  ];

  it("writes the whole name where there is room", () => {
    expect(namesFor("whole", everyone)("María Fernanda Quisbert")).toBe(
      "María Fernanda Quisbert",
    );
  });

  it("writes the name and an initial on a tablet on its side", () => {
    const name = namesFor("initial", everyone);
    expect(name("María Fernanda Quisbert")).toBe("María F.");
    expect(name("Lorena Choque")).toBe("Lorena C.");
    expect(name("Emma")).toBe("Emma");
  });

  it("writes only the first name beside an open class", () => {
    const name = namesFor("first", everyone);
    expect(name("Daniela Ortiz")).toBe("Daniela");
    expect(name("María Fernanda Quisbert")).toBe("María");
  });

  it("adds the initial when two people share the first name", () => {
    const name = namesFor("first", [...everyone, "Daniela Rojas"]);
    expect(name("Daniela Ortiz")).toBe("Daniela O.");
    expect(name("Daniela Rojas")).toBe("Daniela R.");
    expect(name("Lorena Choque")).toBe("Lorena");
  });
});

describe("the colour of a class type (4A)", () => {
  it("goes by its short name, and a new type is white", () => {
    expect(typeColour("Reformer Pilates")).toBe("bg-clase-reformer");
    expect(typeColour("Mat Pilates")).toBe("bg-clase-mat");
    expect(typeColour("Barre")).toBe("bg-clase-barre");
    expect(typeColour("Yoga")).toBe("bg-superficie");
  });
});
