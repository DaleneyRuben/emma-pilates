import {
  capacityLine,
  fullLabel,
  isFull,
  placesLeftNote,
  reservationsLabel,
  sessionCapacity,
} from "./capacity-text";

describe("staff capacity text (owner Q13, redesign round 2)", () => {
  it("reads «N/M reservas»", () => {
    expect(reservationsLabel({ bookedCount: 3, capacity: 8 })).toBe("3/8 reservas");
    expect(reservationsLabel({ bookedCount: 0, capacity: 8 })).toBe("0/8 reservas");
  });

  it("is full when no place is left, by the seats when the class gives them", () => {
    expect(isFull({ bookedCount: 8, capacity: 8 })).toBe(true);
    expect(isFull({ bookedCount: 7, capacity: 8 })).toBe(false);
    expect(isFull({ availableSeats: 0, bookedCount: 7, capacity: 8 })).toBe(true);
    expect(fullLabel).toBe("Llena");
  });

  it("notes the places left only when three or fewer are", () => {
    expect(placesLeftNote({ bookedCount: 4, capacity: 8 })).toBeUndefined();
    expect(placesLeftNote({ bookedCount: 5, capacity: 8 })).toBe("quedan 3 lugares");
    expect(placesLeftNote({ bookedCount: 6, capacity: 8 })).toBe("quedan 2 lugares");
    expect(placesLeftNote({ bookedCount: 7, capacity: 8 })).toBe("queda 1 lugar");
    expect(placesLeftNote({ bookedCount: 8, capacity: 8 })).toBeUndefined();
    expect(placesLeftNote({ availableSeats: 2, bookedCount: 3, capacity: 8 })).toBe(
      "quedan 2 lugares",
    );
  });

  it("puts both on one line (D14)", () => {
    expect(capacityLine({ bookedCount: 5, capacity: 8 })).toBe("5/8 reservas · quedan 3 lugares");
    expect(capacityLine({ bookedCount: 0, capacity: 8 })).toBe("0/8 reservas");
    expect(capacityLine({ bookedCount: 8, capacity: 8 })).toBe("8/8 reservas");
  });

  it("gives a row its places, its «Llena» tag and its note", () => {
    expect(sessionCapacity({ bookedCount: 5, capacity: 8 })).toEqual({
      full: false,
      label: "5/8 reservas, quedan 3 lugares",
      note: "quedan 3 lugares",
      places: "5/8 reservas",
    });
    expect(sessionCapacity({ availableSeats: 0, bookedCount: 8, capacity: 8 })).toEqual({
      full: true,
      label: "Llena",
      note: undefined,
      places: "8/8 reservas",
    });
  });
});
