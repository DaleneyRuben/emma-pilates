import type { UnreachedClientDto } from "@pilates/api-contracts";

import { cancelledClassMessage, cancelledNote } from "./unreached-clients-copy";

const client = (name: string, more: Partial<UnreachedClientDto> = {}): UnreachedClientDto => ({
  clientId: name,
  guest: false,
  name,
  phone: "+591 70077007",
  photo: null,
  ...more,
});
const clients = (...names: string[]) => names.map((name) => client(name));

// Board E7: the note under «Clase cancelada».
describe("cancelledNote", () => {
  it.each([
    [clients("Carla Mendoza"), "Carla no recibe avisos en el teléfono. Escríbele."],
    [
      clients("Carla Mendoza", "Rosa Quiroga"),
      "Carla y Rosa no reciben avisos en el teléfono. Escríbeles.",
    ],
    [clients("Carla", "Inés"), "Carla e Inés no reciben avisos en el teléfono. Escríbeles."],
    [
      clients("Carla", "Rosa", "Julia"),
      "Carla, Rosa y Julia no reciben avisos en el teléfono. Escríbeles.",
    ],
    [
      clients("Carla", "Rosa", "Julia", "Ana"),
      "4 clientas no reciben avisos en el teléfono. Escríbeles.",
    ],
  ])("names up to three, then counts them", (list, note) => {
    expect(cancelledNote(6, list)).toBe(note);
  });

  it("says each class came back when every phone receives the notice", () => {
    expect(cancelledNote(6, [])).toBe("Cada clienta recuperó su clase.");
  });

  it("claims nothing about the phones on a server that does not say", () => {
    expect(cancelledNote(6, undefined)).toBe("Cada clienta recuperó su clase.");
  });

  it("stays silent for a class without bookings", () => {
    expect(cancelledNote(0, [])).toBeUndefined();
  });
});

// Board TX7: the message written for her in WhatsApp.
describe("cancelledClassMessage", () => {
  const startsAt = "2026-11-27T22:00:00.000Z"; // vie 27 nov, 18:00 in Bolivia

  it("says her class of today is back in her plan", () => {
    expect(
      cancelledClassMessage(client("Carla Mendoza"), startsAt, new Date("2026-11-27T13:00:00Z")),
    ).toBe(
      "Hola, Carla. Te escribimos de Emma Pilates Studio. Cancelamos la clase de hoy, vie 27 nov, a las 18:00 y ya está de vuelta en tu plan.",
    );
  });

  it("names another day without «hoy»", () => {
    expect(
      cancelledClassMessage(
        client("Carla Mendoza"),
        "2026-12-02T22:30:00.000Z",
        new Date("2026-11-27T13:00:00Z"),
      ),
    ).toBe(
      "Hola, Carla. Te escribimos de Emma Pilates Studio. Cancelamos la clase del mié 2 dic a las 18:30 y ya está de vuelta en tu plan.",
    );
  });

  it("keeps Bolivia's day late at night", () => {
    expect(
      cancelledClassMessage(client("Carla"), startsAt, new Date("2026-11-28T03:30:00Z")),
    ).toContain("la clase de hoy, vie 27 nov,");
  });

  it("tells a guest her guest class is still hers", () => {
    expect(
      cancelledClassMessage(
        client("Carla Mendoza", { guest: true }),
        startsAt,
        new Date("2026-11-27T13:00:00Z"),
      ),
    ).toBe(
      "Hola, Carla. Te escribimos de Emma Pilates Studio. Cancelamos la clase de hoy, vie 27 nov, a las 18:00. Tu clase de invitada sigue disponible.",
    );
  });
});
