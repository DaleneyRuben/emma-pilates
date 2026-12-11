import { branchesIncluded } from "./plan-includes-copy";

// Round 2 (C09, C09s): the title already says the classes, so «Qué incluye»
// names only where they can be taken, and only with more than one Branch.
describe("branchesIncluded", () => {
  it("says any Branch when the studio has two or more", () => {
    expect(branchesIncluded(2)).toBe("En cualquier sucursal");
    expect(branchesIncluded(3)).toBe("En cualquier sucursal");
  });

  it("says nothing with one Branch or before the Branches load", () => {
    expect(branchesIncluded(1)).toBeNull();
    expect(branchesIncluded(undefined)).toBeNull();
  });
});
