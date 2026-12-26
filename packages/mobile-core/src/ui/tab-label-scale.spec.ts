import { tabLabelScale } from "./tab-label-scale";

const coordinator = ["Inicio", "Clientas", "Horario", "Mis pagos", "Perfil"];
const nutritionist = ["Agenda", "Disponibilidad", "Mis pagos", "Perfil"];
const client = ["Inicio", "Reservar", "Mis reservas", "Perfil"];
/** What the capsule leaves to the names on a phone of this width. */
const room = (width: number, tabs: readonly string[]) => width - 32 - 2 - 8 - tabs.length * 4;

describe("tabLabelScale", () => {
  // Device round 5-10 and 5-21: 1.3 cut «Inici…», «Disponibilid…» and «Per…».
  it.each([
    ["the coordinator at 360", coordinator, 360, 1.28],
    ["the coordinator at 320", coordinator, 320, 1.1],
    ["the nutritionist at 360", nutritionist, 360, 1.26],
    ["the nutritionist at 320", nutritionist, 320, 1.09],
    ["the client at 320", client, 320, 1.27],
  ])("stops the names of %s before they are cut", (_who, tabs, width, cut) => {
    const scale = tabLabelScale(tabs, room(width, tabs));

    expect(scale).toBeLessThan(cut);
    expect(scale).toBeGreaterThan(cut - 0.08);
  });

  it.each([
    ["the client at 360", client, 360],
    ["the coordinator on an iPhone 16 Pro", coordinator, 402],
    ["the nutritionist on an iPhone 16 Pro", nutritionist, 402],
  ])("lets the names of %s grow like any text", (_who, tabs, width) => {
    expect(tabLabelScale(tabs, room(width, tabs))).toBe(1.3);
  });

  it("never sets them under the normal size", () => {
    expect(tabLabelScale(coordinator, 100)).toBe(1);
  });
});
