import { withoutNoticesLine } from "./booking-announcement-copy";

describe("who does not get the notice of the opening", () => {
  it("joins the names, with «e» before the same sound (3-A11-04)", () => {
    expect(withoutNoticesLine(["Carla Mendoza"])).toBe(
      "Carla no recibe avisos en el teléfono. Escríbele.",
    );
    expect(withoutNoticesLine(["Carla Mendoza", "Inés Rojas"])).toBe(
      "Carla e Inés no reciben avisos en el teléfono. Escríbeles.",
    );
    expect(withoutNoticesLine(["Carla M", "Rosa S", "Lucía F", "Inés R"])).toBe(
      "Carla, Rosa y 2 más no reciben avisos en el teléfono. Escríbeles.",
    );
  });
});
