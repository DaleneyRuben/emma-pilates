import { classesIncluded } from "./plan-includes-copy";

// E9 (redesign-coverage, «Clase suelta»): one class is singular.
describe("classesIncluded", () => {
  it("says one class in the singular", () => {
    expect(classesIncluded(1, 1)).toBe("1 clase presencial");
    expect(classesIncluded(1, 3)).toBe("1 clase presencial en cualquier sucursal");
  });

  it("says several classes in the plural, naming the branches when there are several", () => {
    expect(classesIncluded(8, 1)).toBe("8 clases presenciales");
    expect(classesIncluded(36, 2)).toBe("36 clases presenciales en cualquier sucursal");
    expect(classesIncluded(8, undefined)).toBe("8 clases presenciales");
  });
});
