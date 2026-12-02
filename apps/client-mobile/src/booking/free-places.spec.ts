import { freePlacesLabel, rowPlaces } from "./free-places";

describe("freePlacesLabel", () => {
  it("says the free places out of the capacity", () => {
    expect(freePlacesLabel(5, 8)).toBe("5 de 8 libres");
  });

  it("names the last place and a full class", () => {
    expect(freePlacesLabel(1, 8)).toBe("Último lugar");
    expect(freePlacesLabel(0, 8)).toBe("Clase llena");
    expect(freePlacesLabel(-1, 8)).toBe("Clase llena");
  });
});

// Owner decision 3 (2026-12-01): Reservar's rows say the free places in
// words, with a label for the last one and for a full class.
describe("rowPlaces", () => {
  it("says the free places in words", () => {
    expect(rowPlaces(7)).toEqual({ text: "7 lugares" });
  });

  it("labels the last place and a full class", () => {
    expect(rowPlaces(1)).toEqual({ label: "1 lugar", tone: "solid" });
    expect(rowPlaces(0)).toEqual({ label: "Llena", tone: "outline" });
    expect(rowPlaces(-2)).toEqual({ label: "Llena", tone: "outline" });
  });
});
